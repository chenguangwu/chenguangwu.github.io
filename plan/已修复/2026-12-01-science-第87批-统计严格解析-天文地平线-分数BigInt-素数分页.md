# science 第87批修复记录

日期：2026-12-01　范围：`plan/science` 按 `ls` 顺序取 5 张卡

## 1. 统计工具静默丢弃非法数据

`tools/science/statistics-calculator.html`

- `parseData` 改为返回 `{data, bad}`，逐项用严格十进制/科学计数正则校验；`2x`、`abc`、`Infinity` 等不再被静默跳过。
- 错误提示列出「第 N 项「原文」」，并停止计算；`calculate()`、`showFreqTable()`、`showHistogram()` 三处调用点全部适配，避免一侧报错另一侧仍出旧结果。
- 顺带修复分组数取值异常时 `new Array(NaN)` 抛 `Invalid array length`：非法组数回退 Sturges 自动组数。

## 2. 天文观测评分缺少月亮地平线和天气条件

`tools/science/astronomy-toolkit.html`

- 新增 `obsMoonAbove`（地平线上/已落下/不确定）、`obsCloud`（晴/少云/阴/不确定）、`obsTarget`（深空/行星亮星/广域）。
- 月亮已落下按无月光 40 分、未知按 20 分；云量修正晴 0、少云 −12、阴 −30；总分 clamp 0–100。
- 标题改「简化参考评分」；不确定时标「仅已知项」并警告不能据此得确定性结论；删除「适合所有类型」等绝对结论。
- 补目标差异说明：深空最怕月光/云量，行星亮星受月光影响小，广域流星雨依赖无月黑暗天空；明确不含实时天气、透明度、视宁度与目标高度。

## 3. 分数运算大整数精度与中间溢出

`tools/science/fraction-calculator.html`

- 四则运算、约分、符号归一全部改用 `BigInt`；超 `2^53` 的整数不再被浮点舍入。例：`9007199254740993/1 + 1/1` 精确得 `9007199254740994`。
- 输入只接受完整整数（拒绝小数、科学计数法、后缀）；单值最多 30 位，超限明确提示缩小数值或改用小数转换模式。
- 结果区分「精确分数 / 带分数 / 小数（近似）」；负分母统一归一，除数为 0、分母为 0 仍分别拒绝。

## 4. 综合统计频数表末组右端点标示错误

- 末组闭合符由 `)` 改为 `]`，其余组仍为 `[a, b)`。
- 表后新增「除末组外左闭右开，末组为闭区间 [a, b] 含最大值」说明，消除最大值落在标注区间外的歧义。

## 5. 素数工具分解步骤错误与大列表性能

`tools/science/prime-number.html`

- 分解步骤改用逐步当前被除数：12 显示 `12÷2=6`、`6÷2=3`、`3÷3=1`，不再每步都拿原始 12 作被除数。
- 区间与前 N 个素数列表统一走 `__primeRenderList()`：最多渲染 5000 个节点，明确「共 N 个、仅渲染前 5000」，并提供完整 CSV 下载，避免 10 万节点同步生成卡页。
- 新增动态文案中英双语（`__primeT`）；`?lang=en-US` 下前 10 万列表提示与按钮均为英文。
- 保留区间上限 1000 万、单值试除上限 1e12 的既有口径。

## 验证

- `node scripts/verify_science_calc.js` → **632/632**（新增 8 条，修正 1 条旧小数提示断言）
- 真机 `/tmp/check_batch87.js` → **15/15**（含统计非法项/闭区间、天文三态、分数 BigInt/30 位、素数分解/10 万列表/英文态）
- `python3 _test_static.py` → 4663 / 0 / 0
- `node scripts/check_inline_js_syntax.js` → 12020 段全部正确
- `python3 _audit_links.py --check` → 16831 文件 / 166822 内链，0 死链
- `python3 _audit_assets.py --check` → 0 死链 / 0 lang 缺失 / 0 重复 id
- `python3 scripts/audit_zh_data_restore.py` → PASS
- `node scripts/audit_inline_marker_placement.js` → 0 页异常
- `scripts/_en_i18n_probe.mjs --check` 四页 → 0 残留

## 踩坑

- `verify_science_calc.js` 末尾有多个 `];`，用 `rindex('];')` 追加用例会插进 `const fails = [`，导致新用例全不执行且 `fails` 非空、退出码恒 1。必须锚定 `CASES` 的收尾（`\n];\n\n// main`）。
- 统计 `<select id="bins">` 无 `2` 选项，直接赋值 `'2'` 得空串，`parseInt('')` 为 `NaN`，`new Array(NaN)` 抛 `Invalid array length`。已加兜底。
- 英文探针不只看运行时残留：新增 `<label>/<option>` 与公式长文本也要同步 `i18n/tools/en/science/astronomy-toolkit.json` 的 `map`，改完必须重跑 `_build.py`。
- 分数位数上限不能只比 `10^30` 大小：`10^30` 本身是 31 位且不 `>` 上限，必须按去掉符号后的字符长度判。

## 复核发现（固定快照 e8a036e0）

- `tools/science/prime-number.html:291-302,398,411` 大列表计算仍同步且不可中断；`tools/science/statistics-calculator.html:335-346,418-422` 全相同值时最大值落入首组，说明却称末组包含最大值。详见同目录原卡；本次为静态检查。

## 再次复核失败（静态源码）

天文地平线部分：`tools/science/astronomy-toolkit.html:1203-1214,1287-1288` 对满月且月亮已落下按无月光计 40/40，却仍无条件显示“月光最强，不适合天文观测和摄影”，同一结果矛盾。观测适用性仍需专业核验。

## 归档说明（2026-12-03，p16 复核回迁）

**状态：待专业裁断，未改源码（综合 bundle，子项结论见下）。**

### 子项核验
- 已修复（本轮回迁）：满月且月亮已落下时不再套用「月光最强」提示，按无月光口径分流。
- 待裁断：prime-number.html 大列表计算仍同步且不可中断；statistics-calculator.html 全相同值时最大值落入首组，说明却称末组包含最大值。
- 其余子项：沿用原记录修复，本轮静态复核未再发现新反例；未做浏览器真机/性能实测。

### 剩余限制
开放子项多属数值/统计口径、边界策略、历史与图表一致性或共享组件（`js/tool-kit.js`）改造；需专项核验与真机实测后再处理，本分片保持现状。

### 二次修复（2026-12-03）

**复核范围**：本卡原「待专业裁断」条目对照当前源码二次核验；原“待裁断”文本与结论保留。

**仍保留裁断**：其余条目属数值下溢/上溢与精度、统计模型与口径、标准/规格、真机读屏或共享组件改造，本批未改源码，继续待专业裁断；验证：`node scripts/verify_science_calc.js` 713/713，基线未下降。
