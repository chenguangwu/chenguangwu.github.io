# it 第 7 批（2026-12-01）

- Worktree：`/Users/cgw/project/cgw/wt-it`
- 分支：`fix/it-20261201b`
- 基线：master@`347b967cbe`
- 本批处理 5 张卡，涉及 4 个页面（卡 2 与卡 5 同属 `time-format-converter.html`）；5 张卡逐条读源码复核，问题均仍存在，全部修复，无「不成立」条目。

## 逐条处置

### 1. 正则测试-结果上限说明和英文动态内容不准确（`tools/it/regex.html`）

**原问题（源码核实）**
- 摘要文案称「仅展示并高亮前 N 条，复制/导出同样只覆盖这 N 条」，但实际明细列表 `slice(0,100)`、高亮 `slice(0,500)`、引擎收集与复制上限 `1000`，三档口径在文案里被混为一档。
- 「导出明细 CSV」旧实现走 `exportTable('#regexTable')`，该表是历史摘要表，不是匹配项列表；导出内容与按钮承诺不符。
- 成功结果中的「共匹配 / 分组 / 命名分组 / 位置」、截断提示、错误与预设 toast 等动态 DOM 文案以中文硬拼接，`?lang=en-US` 下不随语言切换。
- 英文 intro 宣称 "group highlighting"，实际高亮对整个匹配插入同一个 `mark`，捕获组只在明细中列出，不能在原文中区分分组范围；描述与实现不符。

**根因**：页面只有历史表这一份导出数据源，未保留「当前匹配明细」快照；动态结果在主线程用中文模板串拼字符串，未走 `isEn()` 三元；intro 文案沿用了早期「分组高亮」设想。

**改法**
- 新增 `__rxLastMatches` / `__rxLastTruncated` 快照：成功匹配后把本次明细写入快照，错误 / 零匹配时清空；摘要文案分别写明明细 100、高亮 500、收集与复制 1000 三档上限。
- 新增 `__regexCsvCell`（CSV 双引号按 `""` 转义）；`__regexExport()` 优先从快照逐项生成匹配 CSV（列 `# / Match / Group n / Index`），无快照时回退历史摘要表；按钮文案改「导出匹配 CSV / Export matches CSV」，历史区说明同步为「优先导出当前匹配明细，无匹配时回退历史摘要表」。
- 错误、空结果、分组标签、位置、截断提示、预设 toast 全部加 `isEn()` 三元双语。
- intro 与 fb 改为 "capture groups are listed per match / 逐条列出捕获组"；`formula-eq` 补三档上限说明；第三层字典 `i18n/tools/en/it/regex.json` 同步公式长串与导出按钮键。

### 2. 时间格式转换-按位数推断单位误读历史时间戳（`tools/it/time-format-converter.html`）

**原问题（源码核实）**：纯数字只按字符位数分档（≤10 位秒 / 11–13 位毫秒 / 14–16 位微秒 / 17–19 位纳秒），无手动单位选择；同一个数字在不同单位下代表完全不同的日期，位数并不能唯一确定单位。毫秒时间戳 `1000`（= 1970-01-01 00:00:01 UTC）会被 10 位分档按秒解释成 `00:16:40`。

**根因**：`parseInput(v)` 只接收字符串，单位推断与数值解析耦合在同一函数内；输入区没有单位选择控件。

**改法**
- 输入行新增 `<select id="tsUnit">`（auto / sec / ms / us / ns）。
- `parseInput(v, unit)` 重构为返回 `{ date, unit }`：显式单位按所选换算，auto 保留原位数分档；`convertTime()` 读取选择并在结果行输出「采用单位：X」，auto 时附注「位数有歧义时请手动选择单位」。
- `formula-eq` 补手动单位选择与「JavaScript Date 只保存毫秒、亚毫秒截断」说明；错误提示文案同步更新；第三层字典 `i18n/tools/en/it/time-format-converter.json` 补单位选项、aria-label、公式与错误译文；`i18n/tools/it-body.json` 的 intro 与 `content_deepdive.json` 的 FAQ 答案改为手动单位口径。

### 3. 凯撒密码-全 ASCII 模式破解只遍历 25 种移位（`tools/it/caesar-cipher.html`）

**原问题（源码核实）**：关闭「仅字母」后运算按 95 个可打印 ASCII 字符取模（MOD 95），但 `bruteForce` 无论字符集都循环 `1..25`，ASCII 模式下移位 26–94 全部漏解；移位滑块 `max` 固定 25，也无法手动输入这部分移位。

**根因**：破解范围与滑块上限写死为字母表口径，未随字符集（MOD 26 / MOD 95）切换。

**改法**
- 新增 `currentMod()`（onlyAlpha ? 26 : 95）、`syncShiftLimit()`（滑块 `max = MOD - 1`，并钳位超范围当前值）。
- `bruteForce` 循环 `1..MOD-1`；`process()` 入口调 `syncShiftLimit()`，覆盖历史回填 / 预设等直接改 `checked` 的路径；`useShift()` 改调 `syncShiftLimit()`；checkbox `onchange` 改为 `syncShiftLimit(); process()`。
- 破解提示文案按模式动态显示 25 / 94 种（双语）。

### 4. 环境变量生成-Compose 列表值多出引号（`tools/it/env-generator.html`）

**原问题（源码核实）**：docker 分支复用 `.env` 的 `- KEY=envValue(v)` 列表序列化。YAML 中整项是普通标量，双引号位于标量内部，会成为变量值的一部分：`MESSAGE=hello world` 生成 `- MESSAGE="hello world"`，容器实际拿到 `"hello world"`；`#` 等字符可能改变 YAML 解析；也未处理 Compose 的 `$` 插值规则。

**根因**：Compose 输出与 `.env` 共用同一套值编码，没有为 YAML mapping 单独序列化；插值字符 `$` 未按 Compose 规则转写。

**改法**
- docker 分支改用 YAML mapping：`  KEY: dockerValue(v)`；高亮正则从列表项 `KEY=` 改为 mapping `KEY:`。
- 新增 `dockerQuote`（双引号转义 `\ " \r \n \t`，字面 `$` 按 Compose 规则写成 `$$`）与 `dockerValue`（boolean 裸 `true`/`false`、number 有限则裸数字、json 尝试 `JSON.stringify(JSON.parse())`、其余走 `dockerQuote`）。

### 5. 时间格式转换-早期 ISO 年份被错误拒绝（同 `tools/it/time-format-converter.html`）

**原问题（源码核实）**：带时间的 ISO 探测用 `new Date(Date.UTC(iy, ...))`，JavaScript 把 0–99 年映射到 1900–1999，合法的 `0001-01-01T00:00:00Z`、`0099-12-31T23:59:59Z` 被误拒；纯日期路径用 `setFullYear`，两条路径年份口径不一致。

**根因**：探测期间借用 `Date.UTC` 的年份归一化结果做有效性校验，0–99 年被 JS 世纪映射改写后再与原始年份比对，误判为非法。

**改法**
- 探测改为 `new Date(0); probe.setUTCFullYear(iy, imo-1, ida)` 后校验年月日，保留原始年份；纯日期路径口径对齐。
- `parseInput` 顶部加 `if (v == null) return null` 空值守卫；空态只出错误提示，不输出 0 / 时间值或结论性判断。

## 校验（实际）

### 分类 verify

`cd /Users/cgw/project/cgw/wt-it && node scripts/verify_it_calc.js` → **`==== 2632/2632 通过 ====`**；CASES 登记总数 **2634**。

- 本批新增 **9 条**判别性用例：time-format-converter 4 条、caesar-cipher 3 条、env-generator 1 条、regex 1 条。
  - TF：`1000` + ms → `1970-01-01T00:00:01.000Z`；`1000` + sec → `1970-01-01T00:16:40.000Z`（同一输入不同单位对照）；`0001-01-01T00:00:00Z` → `0001-01-01T00:00:00.000Z`；`0099-12-31T23:59:59Z` → `0099-12-31T23:59:59.000Z`。
  - Caesar：ASCII 破解枚举 1..94（`CABRF94 OK`）；字母模式 1..25（`CABRF25 OK`）；ASCII 移位 50 加密→解密往返（`CAR50 OK`）。
  - ENV：secret 型 b64(`s3cr3t`)=`czNjcjN0`，mapping 形态 `  DB_PASSWORD: "czNjcjN0"`，产出 **77 B**、1 个变量；另一条探针 `ENVDKR OK` 校验空格 / `#` 保留在引号串内、字面 `$` 写成 `$$`。
  - REGEX：`__regexCsvCell('a"b')` → `"a""b"`，快照与 CSV 生成逻辑存在性断言（`RXCSV OK`）；端到端快照由真机覆盖。
- 另修改既有 env docker 用例（78 B → 77 B，列表形态改 mapping）与 1 条 time-format 自动补强锚点（新增 select 后两元素不再相邻，锚点拆为两条独立子串）。
- 分 slug 用例数：regex 14、time-format-converter 13、caesar-cipher 13、env-generator 16。

### 真机（Puppeteer + Chrome，非桩）

- Chrome `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`；`puppeteer-core` 经 `createRequire('/Users/cgw/node_modules/')` 加载；静态服务 `python3 -m http.server 8141 --directory /Users/cgw/project/cgw/wt-it`；起服务后先 `curl` 确认服务的是 worktree 新代码（关键串命中）再跑探针。
- **time-format-converter**
  - `1000` + 毫秒 → ISO `1970-01-01T00:00:01.000Z`，结果行标注「采用单位：毫秒」。
  - `1000` + 秒 → ISO `1970-01-01T00:16:40.000Z`，标注「采用单位：秒」。
  - `0001-01-01T00:00:00Z` → `0001-01-01T00:00:00.000Z`；`0099-12-31T23:59:59Z` → `0099-12-31T23:59:59.000Z`（早期年份原样保留）。
  - 空输入：仅错误提示，无 0 / 时间值输出；`-86400` auto → `1969-12-31T00:00:00.000Z`。
- **caesar-cipher**：ASCII 破解 94 条、字母破解 25 条；滑块 max ASCII=94 / 字母=25；移位 50 ASCII 加密 `Hi! 2024` → `z<SRdbdf`，解密往返还原成功（`roundtrip: true`）。
- **env-generator** docker 实测 raw：
  ```
  # Docker Compose environment variables
  environment:
    MESSAGE: "hello world"
    PRICE: "price $$5"
    HASH: "a#b c"
    PORT: 5432
    DEBUG: true
  ```
  空格 / `#` 在引号串内；`$` 写成 `$$`；数字与布尔裸值输出。
- **regex**：模式 `(\d+)-(\d+)`、文本 `2024-01-15 and 12-34`，快照 2 条（`2024-01` g1=2024 g2=01 i=0；`12-34` g1=12 g2=34 i=15）；CSV 表头 `"#","Match","Group 1","Group 2","Index"`，两行数据转义正确。
- 控制台仅 SW offline 504 与 unload Permissions policy 噪音，无 pageerror。

### 英文探针

`node scripts/_en_i18n_probe.mjs --check it/<slug>`：regex / time-format-converter / caesar-cipher / env-generator 均「共 1 页，有残留 0 页」。

### 轻量门禁

- `python3 _build.py`：exit 0；构建后复查关键串存活（`优先导出当前匹配明细`、`tsUnit`、`currentMod`、`dockerValue`），重建后重跑 verify 仍 2632/2632。
- `python3 _test_static.py`：通过 **4663** / 失败 **0** / 警告 **0**。
- `python3 _audit_links.py --check`：16809 文件 / 166575 内链，**0 死链**。
- `python3 _audit_assets.py --check`：**0** 资产死链 / 0 lang 缺失 / 0 重复 id。

## 未覆盖面与遗留风险

- time-format 动态结果行（「本地时间：」「ISO8601：」「采用单位：」等标签）沿用该页既有模式，未做运行时双语；英文探针当前 0 残留，但这些动态标签在 `?lang=en-US` 下的完整英文化属既有盲区，非本批引入。
- 公元前 / 公元 1 世纪等极早年份的本地时区显示存在 JS Date 渲染怪相（真机 `0001` 本地时间行显示 `08:05:43`），ISO / UTC 行正确；未在本批处理。
- regex 100 / 500 / 1000 截断的大批量渲染路径未在真机注入 >100 条样本实测（harness Worker 不真实执行）；快照与 CSV 生成逻辑已由真机小样本 + 源码断言覆盖。
- caesar 全 ASCII 模式下 26 字母参考网格（`renderGrid`）仍按字母表渲染，未随字符集切换；不在本批卡片范围内。
- 真机探针脚本在 `/tmp`（`it_batch7_probe.cjs` / `caesar_slider.cjs` / `run_tf.js`），未入库；如需复跑路径见会话记录。
- 未跑全量 `scripts/run_gates.py`、未 `git push`、未合并 master（按既定偏好，等用户明确通知）；构建产物（`sitemap.xml` / `sitemap_lastmod.json` / `sw.js` / `json/*.json` / `zh-tw/` 等）留未暂存，由主 agent 合并后在 master 集中重建。

## 复核发现（固定快照 e8a036e0）

- `tools/it/env-generator.html:757-767,788-793` 的 JSON 型 Compose 值直接作为 YAML 映射输出且未转义 `$`；`tools/it/regex.html:435,529-549,976-993` 的预设提示固定中文且清空表达式后仍可能导出旧匹配。详见同目录原卡；本次未运行 Compose 或浏览器。

## 归档说明

**状态：待专业裁断，未改源码**

- 受影响页面：`tools/it/caesar-cipher.html`
- 待裁断事项：本卡涉及浮点下溢/上溢与大数精度、分布递推/大规模输入性能、编码转义与字符簇处理、正则/Worker 超时口径、算法选型与 SEO 声明、内置资料来源与更新时间，或需重构异步时序；源码内无可自证的权威标准/库依据，按规则不臆造标准值，未改页面代码与第三层字典。
- 处置：2026-12-03 p14 it 复核回迁归档，保留原问题描述备查；待前端/密码学/算法专业人员核定依据、适用边界与实现方案后再动源码。

### 二次修复（2026-12-03）
- **结论（二次复核 2026-12-03）**：本卡 it 子项经核现源码，剩余条目属专业阈值/算法递推口径、隐私快照重构、英文运行时残留、异步时序、词法/标准规范、文案与资料来源，不在可安全机械落地的范围；既有空态/失效守卫已确认，未改源码，原「待专业裁断」文本保留备查。

## 复核失败（2026-12-03）

- `tools/it/caesar-cipher.html:401-418` 虽按 ASCII 模式遍历 1–94 种移位，却对拼接后的候选文本整体匹配 `Infinity` 并视为无效数值。例如密文 `Jogjojuz` 在移位 1 时解出合法文本 `Infinity`，触发错误提示，整组破解结果无法展示，与完整列出破解范围的承诺不符。
- 以上为静态源码推导，未运行页面。
