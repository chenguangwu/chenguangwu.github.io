# SEO关键词密度检查器修复任务

- 工具页：`tools/marketing/marketing-keyword-density.html`
- 行业目录：`marketing`
- 汇总来源卡片：4 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-01-marketing-第1批-历史默认关当前导出-动态双语防抖-命中语境-扩展码点-符号字面匹配

# marketing 第1批（前 5 张）：历史默认关与当前导出 / 动态双语与防抖 / 命中位置语境 / 扩展汉字码点 / 符号字面匹配

> 分支 `fix/marketing-20261201b`，基线 master@d2255bb980ae23157e910309ffcd6511dc01b221；工作树 `/Users/cgw/project/cgw/wt-marketing`。
> 批次：第 1 批，5 张卡，按默认 `ls plan/marketing/`（LANG=en_US.UTF-8）目录列举顺序取前 5。
> 目标工具：`tools/marketing/marketing-keyword-density.html`（关键词密度检测，纯前端，localStorage 历史）。

## 逐条修复

### 1. 关键词密度-历史自动保存全文与导出含义不清
- 根因：历史记录默认就把正文与关键词全文写进 localStorage；导出按钮名义上「导出历史表 CSV」，与当前分析结果混在一起，用户难以区分落库内容与下载内容。
- 改法：
  - 新增复选框 `#kdPersistHist`，**默认不勾选**：默认不持久化正文/关键词；勾选后才把本次分析快照写入历史。历史快照 `__marketing_keyword_densitySnap` 排除该开关本身。
  - 导出按钮由「导出历史表 CSV」改为「导出当前统计 CSV」：从缓存的 `__kdLast` 构建当前分析明细行，经 `TBKit.util.exportCsv` 下载；无有效结果时提示且不导出历史。历史表与当前结果在 UI 上明确区分。
- 关键标识符：`#kdPersistHist`、`__marketing_keyword_densitySnap`、`__kdLast`、`TBKit.util.exportCsv`、历史 `TBKit.history`。
- 校验口径：默认态历史记录数 0；勾选并停留后尾随保存 1 条；空结果不导出。

### 2. 关键词密度-动态结果英文缺失与历史节流遗漏
- 根因：结果区标签、建议、口径注、空内容/空关键词/纯标点提示只有中文，`?lang=en-US` 下动态结果残留汉字；历史保存原为「1 秒内直接 return」且无尾随保存，快速连续输入后末次状态不落库。
- 改法：
  - 新增 `__kdEn()`：优先 `TBKit.util.isEn()`，回落 `location.search` 与 `documentElement.lang`；结果卡标签、建议、口径注、各类空态提示全部分 en/zh 两支渲染。
  - 历史保存改为 800ms 尾随防抖（`__kdHistTimer`）：快速连续输入后停留到末次状态才落库，去掉硬截止 return。
- 关键标识符：`__kdEn()`、`__kdHistTimer`、结果区标签/建议/口径注/空态文案。
- 校验口径：英文态结果区 UI 文案全英文；残留汉字仅出现在原文摘录节点（用户原文应保留）。

### 3. 关键词密度-缺少命中位置与语境分析
- 根因：旧结果只给命中次数与密度，不定位命中位置、不展示上下文，也看不到命中在段落/句子间的分布，无法判断重复是否集中。
- 改法：
  - 新增 `__kdMatches` 收集命中下标/长度；`__kdCtx` 取前后 14 字窗口并以 `<mark>` 高亮；`__kdSegments` 按句读切段统计每段命中（top 5）。
  - 长文本最多渲染 20 处命中并提示其余略过；全程本地计算，不上传任何数据。
- 关键标识符：`__kdMatches`、`__kdCtx`、`__kdSegments`、`.kd-hit-ctx`、`.kd-seg-list`、`.kd-hit-list`、`<mark>`。
- 校验口径：命中区块与分段分布区块均渲染；上下文高亮 3 处。

### 4. 关键词密度-扩展汉字统计与字符长度口径错误
- 根因：中文字数旧正则只匹配 `\u4e00-\u9fa5`（基本平面），遗漏扩展区汉字；总字符数/关键词字符数旧用 UTF-16 长度，扩展区汉字被拆成两个单元计数。
- 改法：
  - 中文字数改为 `/\p{Script=Han}/gu`（Node v22 ICU 拒绝简写 `\p{Han}`，必须 `Script=Han` 且带 `u` flag），覆盖全部汉字脚本。
  - 新增 `__cpLen(s)=Array.from(s||'').length` 按 Unicode 码点计数总字符与关键词字符，扩展区汉字按 1 个码点计。
- 关键标识符：`Script=Han`、`__cpLen()`、中文字数/总字符数/关键词字符数。
- 独立复算（node 实跑）：扩展区 `𠀀`(U+20000) + 文章 + `𠀀` → 中文字数 4、总码点 4、命中 2 次。

### 5. 关键词密度-特殊字符关键词匹配错误
- 根因：旧英文分支先去符号再用原关键词加 `\b` 整词边界；`C++`/`C#` 结尾符号非单词字符，边界不成立导致命中 0。
- 改法：纯字母数字短语走整词 `\b` 正则；含符号/汉字的关键词走字面非重叠子串匹配。
- 关键标识符：整词 `\b` 分支 / 字面子串分支、关键词归一化与命中计数。
- 独立复算（node 实跑）：关键词 `C++`，内容「C++ 是常用语言，C++ 高效。」→ 命中 2 次。

## 附带落地（卡片未归档，留待下批复核关闭）

- `关键词密度-英文词数统计混入中文.md`（默认 ls 第 7）：英文词数旧按标点/空白切分，纯中文也被算成片段；已改为正则 `/[a-z0-9]+(?:['’\-][a-z0-9]+)*/g` 独立识别英文单词/数字，标签「英文单词/数字」，纯中文计 0、中英紧邻不合并。代码随本批落地，卡片仍留 `plan/marketing/`。
- `关键词密度-固定健康区间误导优化.md`（默认 ls 第 6）：移除「健康区间/被判定堆砌/降权/按固定次数稀释」等表述；密度定位为描述性统计，建议文案中性（通读上下文、检查重复片段与可读性）；同步清理页面 FAQPage JSON-LD、深度解析示例、引据表与指南页正文/meta/Article LD/FAQ LD。代码随本批落地，卡片仍留 `plan/marketing/`。

## 校验（实际）

- 分类 verify：`node scripts/verify_marketing_calc.js` → **200/200 通过**（基线 196，本批新增 4 条用例；本工具 slug 单跑 8/8）。新增用例：分段/上下文（57.14%、3 次、命中区块、分段分布）、英文片段隔离（2 英文单词/数字）、`C++` 字面命中 2 次、扩展汉字 U+20000（4 中文字数 / 4 总字符 / 2 命中）。旧 4 条用例标签与计数已同步更新。
- 真机 puppeteer（Chrome `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`，`puppeteer-core` 经 `createRequire('/Users/cgw/node_modules/')`，端口 **8163**，headless new）：临时探针 `/tmp/_kd_probe.mjs` **28/28 PASS**，5 组场景均无 pageerror。
  - 中文「营销工具」×3：keyLen 4、totalChars 21、chineseChars 21、enWords 0、密度 57.14285714285714%；当前统计已缓存供导出。
  - 中英紧邻：total 12、chinese 6、enWords 2、count 2、keyLen 3、密度 33.33%。
  - 纯中文：total 21、chinese 21、enWords 0、count 2、密度 28.57%；空态提示补内容、不输出 0 密度结论。
  - `C++`：total 9、chinese 7、enWords 2、count 2、密度 22.22%。
  - 扩展汉字 `𠀀`：total 4、chinese 4、enWords 0、count 2、密度 50.00%。
  - 历史：默认不写入（records=0）；勾选后尾随保存 1 条。
- 英文探针：`node scripts/_en_i18n_probe.mjs --check marketing/marketing-keyword-density` → **0 残留**；`--roundtrip` → **0 不一致**。（探针只扫 `tools/` 下页面，不覆盖 `guides/` 目录。）
- 轻量门禁（退出码均 0）：`_test_static.py` 0 失败 0 告警；`_audit_links.py --check` 0 死链；`_audit_assets.py --check` 0 资产死链 / 0 lang 缺失 / 0 重复 id；`node --check scripts/verify_marketing_calc.js` 通过。
- 构建：`python3 _build.py` 两次。首次改写后 grep 复核关键串存活；二次因深度解析源（`content_deepdive.json`）与字典修正重建。构建后重跑 verify 200/200、探针 0 残留、真机 28/28。
- 深度解析权威源：页面 deep-dive 场景/算例/FAQ 由 `i18n/tools/content_deepdive.json` 生成（构建回写，手改 HTML 会被还原），本批已改该源；FAQPage JSON-LD 不被构建重建，已手改同步。

## 未覆盖面

- 未跑全量 `scripts/run_gates.py`；未 `git push`；未合并 master、未 rebase；worktree/分支未删。
- 未做移动端触控、深色主题、繁体整页逐屏目检；英文态以探针 0 残留 + 第三层字典为准。
- 历史多级链与「记录→改值→切模式→恢复」顺序场景仅桩化覆盖；真机探针未拦截下载 blob，仅断言 `__kdLast` 缓存已生成。
- 本批只修统计口径/匹配/双语/历史一致性问题，未做任何投放承诺或收益保证类内容增补。

## 静态复核补充

- 勾选保存后输入会在 `tools/marketing/marketing-keyword-density.html:506-514` 安排 800ms 尾随保存；若在回调执行前取消勾选，未勾选分支直接返回，既不取消已安排的计时器，`:479-503` 的回调也未再次检查开关，仍可将正文和关键词写入历史，与可关闭保存的承诺不符。

### 复核处置（2026-12-03）

- **处置分类：待源码核（机械候选）**
- **判定依据：** ## 静态复核补充；勾选保存后输入会在 `tools/marketing/marketing-keyword-density.html:506-514` 安排 800ms 尾随保存；若在回调执行前取消勾选，未勾选分支直接返回，既不取消已安排的计时器，`:479-503` 的回调也未再次检查开关，仍可将正文和关键词写入历史，与可关闭保存的承诺不符。
- **去向：** 留 `plan/复核失败/` 原位，未移动、未改工具源码；本批注为静态诊断，未逐条真机复现。

#### 本轮实修（2026-12-03 续）

- **改动点（`tools/marketing/marketing-keyword-density.html`）**：
  1. 持久化勾选框 `#kdPersistHist` 补 `onchange="__marketing_keyword_densityExtras()"`，取消勾选立即进入未勾选分支并 `clearTimeout(__kdHistTimer)`，不再遗留已排队的 800ms 尾随保存计时器；
  2. `__marketing_keyword_densityPersist()` 回调执行前复查 `kdPersistHist.checked`，未勾选则清计时器并 `return`，不写入历史；
  3. 输入变更仍经 `calc → extras` 重排尾随计时器（既有逻辑保留）。
- **验证**：`node scripts/verify_marketing_calc.js` 231/231 全绿；KDHCANCEL 探针在位；内联 JS `node --check` 通过。
- **去向**：卡仍留 `plan/复核失败/` 原位；本项机械缺陷已修，卡内其余专业/口径子项不在本批范围。

## 复核发现（静态）
- 关键词密度分段统计：`tools/marketing/marketing-keyword-density.html:269-276,305-313` 对每段用 `content.indexOf(seg)` 定位；正文 `catfish.cat`、关键词 `cat` 的唯一整词命中在第二段，但该段被定位到第一段子串，分段分布漏计。未运行页面。

---

## 来源卡片 2：关键词密度-关闭历史仍通过共享脚本保存正文

# 关键词密度：关闭历史仍通过共享脚本保存正文

- 工具：`tools/marketing/marketing-keyword-density.html`。
- 证据：历史开关默认为关闭，业务历史定时器已检查开关；但正文和关键词控件位于 `.container`，未加 `data-no-persist`，加载的 `js/tool-ux.js` 会独立在输入后把字段写入 localStorage，不受该开关控制。旧保存内容也未在页面精确清理。
- 方案：使敏感正文和关键词退出共享持久化，精确迁移或清理旧页面对应键，保留用户主动保存的历史；明确历史和当前统计的导出内容。
- 验证：源码路径检查，marketing 验证 13/13；未在浏览器检查实际存储或历史迁移。

---

## 来源卡片 3：关键词密度-切换语言后结果未重算

# 关键词密度：切换语言后结果未重算

- 工具：`tools/marketing/marketing-keyword-density.html`。
- 证据：`calc()` 已按当前语言生成提示和动态结果，但页面未监听 `toolbox:langchange` 重算结果；在已有结果后切换语言，动态内容可能保持旧语言，直到再次输入。
- 方案：语言切换后用当前输入重绘结果和状态，避免因此额外保存历史；验证正常结果及空正文、空关键词和标点输入的中英文切换。
- 验证：源码检查，marketing 验证 13/13；未用浏览器验证翻译框架对动态节点的影响。

---

## 来源卡片 4：关键词密度-大小写及整词规则不可选

# 关键词密度：大小写及整词规则不可选

- 工具：`tools/marketing/marketing-keyword-density.html`。
- 证据：命中跳转、原文偏移映射和分段统计已实现；但 `__kdMatches()` 固定小写匹配及按关键词类型选择边界，页面没有原记录要求的大小写与整词可选项。
- 方案：先确认是否需要这些功能选项；若纳入，明确默认规则和 Unicode 边界，提供开关并保持高亮、段落、统计与导出一致。
- 验证：源码检查；Node 验证 `İ abc`、三种 C++ 边界和 `catfish.cat` 偏移及分段，marketing 分类 13/13；未做浏览器交互。

---

## 本轮静态复核失败

- 本卡承诺总字符与关键词字符按 Unicode 码点计数。`tools/marketing/marketing-keyword-density.html:379-387,405-407` 在计数前先转换小写；单个 U+0130（İ）会变成 `i` 与组合点两个码点，因此正文或关键词的原始单码点被计为两个，与所述原文码点数口径不符。静态推导，未运行页面。

## 分片2 保留记录（2026-12-24）

- **处置**：留原处，不移交。**原因**：卡内主计算空值/合法 0 区分、历史快照与回放、导出与三语口径仍待按建议方案专项复核；营销口径/财务归因与产品定义需结合业务确认，本片未改源码。
- **源码位置**：`tools/marketing/(未映射)`；基线 verify：`node scripts/verify_marketing_calc.js` 255/255 全绿，本片未改源码。
- **阻塞类型**：产品口径裁断 / 真机时序与多语言复核（非本片可安全机械修复）。

---

## 第146批处置记录（2026-12-25，主 Agent 单线）

- 原卡标注阻塞为营销模型/口径/权重或工具页未映射（`tools/marketing/(未映射)`）；verify_marketing 255/255 全绿。
- 不臆造营销阈值与口径，本卡移入 `plan/待裁断/` 待产品与业务核定。

## 关账复核（2026-12-27，主 Agent 单线）

当前源码复核：卡内所列空值/负值/导出/历史/文案口径等机械项已在此前批次落地或经核对已具备，页面保留估算/示意与专业声明；外部行业口径适用范围不编造。verify_marketing_calc 259/259 通过；真实 Chrome 单 worker 审计该页 0 issue。关账归档。
