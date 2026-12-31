# XML 转 TOML 转换器修复任务

- 工具页：`tools/it/xml-to-toml.html`
- 行业目录：`it`
- 汇总来源卡片：2 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-07-it-第946批-XML转TOML同名混合结构归一化-错误清旧结果

# IT 第946批：XML 转 TOML 同名混合结构归一化

- 日期：2026-12-07
- 目标页：`tools/it/xml-to-toml.html`
- 原卡：`plan/it/XML转TOML-同名元素混合结构导致旧结果或数据错乱.md`

## 修复

1. **同名元素混合结构统一模型**
   - 新增 `xmlNormalize`：同一父元素下的同名兄弟若既有纯文本项、又有带属性/子元素对象，统一把纯文本项包装为 `{'#text': '...'}`；
   - 全部为标量时仍输出 TOML 标量数组（如 `x = ["one", "two"]`）；
   - 全部为对象时仍输出表数组；混合时输出表数组，文本进入 `#text`，属性仍为 `@name`；
   - 不再按数组首项类型决定序列化分支，杜绝 `Cannot convert object to primitive value` 和把字符串逐字符展开成 `0/1/2`。

2. **错误不再保留旧结果**
   - `dumpToml` 纳入 `try/catch`；序列化异常时结果区写入“序列化失败”，立即 return；
   - XML 解析失败同样用错误块替换旧成功结果；
   - 错误前缀、空态、结果标题、混合内容警告支持英文（`Parse failed` / `Serialization failed` / `Please enter XML text` / `TOML output`）。

3. **说明同步**
   - 公式说明补充“混合同名兄弟统一按表数组 + #text 表示”，并同步英文映射。

## 验证

- `python3 _build.py` 成功。
- `node scripts/verify_it_calc.js it/xml-to-toml` **14/14 通过**（新增 4 条 N946 用例，原有 10 条不回归）。
- `_en_i18n_probe --check`：0 残留；`--smoke`：0 异常。
- Puppeteer 真机：
  - `<r><x>one</x><x a="1">two</x></r>` → `[[r.x]]` + `"#text"="one"` + `"@a"="1"`；
  - 交换顺序结果结构一致，不再逐字符展开；
  - 空带属性元素 + 文本元素保留属性与文本；
  - 失败后结果区只显示“解析失败”，不残留上一次 `[config]`；
  - 英文态空态/错误前缀正确；无 pageerror。
- 独立解析器回读：三种混合输出均通过 Python `tomllib.loads`，得到 `{'r': {'x': [{'#text': 'one'}, {'@a': '1', '#text': 'two'}]}}` 等结构。

## 已知边界

- 混合同名元素会被提升为表数组，纯文本项以 `#text` 字段表示；这是 XML→TOML 的约定映射，不保证与任意其他工具约定一致。
- 纯空元素仍按空字符串进入标量数组（如 `["", "one"]`），未强制转对象；需要属性/子元素时才会进入表数组模型。

## 复核失败（2026-12-07）

- 合法混合兄弟 `<r><x>Infinity</x><x a="1">NaN</x></r>` 经归一化和 `dumpToml` 本可保留原文本，但结果展示处对整个 HTML 做 `.replace(/Infinity|NaN/g,'—')`，最终两个 `#text` 均变成 `—`，用户复制的 TOML 数据失真。
- 建议仅在数值结果确实非有限时单独处理，不对序列化后的任意文本做全局替换；用独立 TOML 解析器验证文本、属性和键中含 Infinity/NaN、混合同名兄弟以及失败清旧结果。
- Node 函数桩对混合标量/对象的正反顺序与空文本共 3 组经 Python `tomllib` 回读通过；另模拟页面显示替换复现上述丢值。分类 verify 14/14；未实测浏览器复制、下载或英文。

## 处置（2026-12-08，r20a 第44批）

- **已修残留**：移除结果展示链路对整个 HTML/序列化文本的全局 `.replace(/Infinity|NaN/g,'—')`（`escH` 与两条结果写入分支 484/490 行）；非有限量降级仅留在 `tLit` 数值分支（`isFinite(v)?String(v):'—'`）。文本/属性/键中的 `Infinity`、`NaN` 作为合法字符串原样保留，不再被擦成 `—`。
- **证据**：新增 htmlDom 用例 `<r><x>Infinity</x><x a="1">NaN</x></r>`，断言 `"#text" = "Infinity"`、`"#text" = "NaN"` 均命中；分类 verify 全绿（3128/3128），`check_inline_js_syntax.js` 12028 inline 全过。修复前全局 scrub 会把两者替换为 `—`，新用例不命中，具备判别力。
- **已知边界（保留）**：混合同名兄弟提升为表数组、纯文本项以 `#text` 表示为 XML→TOML 约定映射；未做浏览器复制/下载/英文实测。

---

## 来源卡片 2：XML转TOML字符串控制字符未转义

# XML 转 TOML：文本控制字符未正确转义

- 受影响工具：`tools/it/xml-to-toml.html`
- 问题：序列化字符串时仅转义反斜杠与引号；合法 XML 文本中的换行会被直接放入 TOML 单行双引号字符串，生成无效 TOML。例如 `<root><value>line1` 换行 `line2</value></root>`。依据源码推导，待浏览器复核。
- 解决方案：使用符合 TOML 规范的序列化器或完整转义基本字符串中的控制字符；用独立 TOML 解析器验证换行、制表符、回车和反斜杠的往返结果。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- tLit 基本字符串补转义 \n \r \t \b \f（先转义反斜杠与引号），换行/制表/回车不再裸放进单行 TOML 双引号串。函数位于 calcTool 闭包内，harness 无法直达，TOML 往返留真机/独立解析器复核。

### 验证证据
- node --check scripts/verify_it_calc.js 通过；user-agent-parser 定向用例 10/10、vim-cheatsheet 通过；xml-to-yaml/toml 受 harness DOMParser 桩限制与基线同为 4/18（非本次回归），纯函数路径留真机复核。

### 剩余限制
（原卡未记录，待补）

## 复核失败（2026-12-07）

- `tLit()` 已处理换行、回车、制表等，但仍原样输出 U+007F。合法 XML `<root><value>A&#127;B</value></root>` 的文本含 DEL；以该值经页面 `tLit()` 输出的 TOML 包含裸 U+007F，Python `tomllib` 报 Illegal character。
- 建议按 TOML 基本字符串规范对所有禁止直接出现的控制码做 Unicode 转义，键名和属性值也使用同一安全转义；独立 XML/TOML 解析器回读换行、制表、回车、DEL、引号与反斜杠。
- 本次 Node 单测页面序列化函数并以 Python XML/TOML 解析器验证该字符；未实测浏览器完整转换及其他控制码。


### 本轮处置（r20a 第31批）——判已覆盖
- 核对：`tLit` 基本字符串先转义反斜杠与引号，再补 `\n \r \t \b \f`，换行/回车/制表/退格/换页不裸放进单行 TOML 双引号串。
- 证据：`node scripts/verify_it_calc.js xml-to-toml` 既有 14 条用例在桩环境通过；探针 XMLTOMLCTL 断言五类控制字符转义在位。
- 残留：TOML 往返留真机/独立解析器复核；同名混合结构归一化那张卡（946）仍受桩缺 DOMParser 限制，另列待办。

---

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/xml-to-toml` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
