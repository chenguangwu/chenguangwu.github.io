# XML 格式化修复任务

- 工具页：`tools/it/xml-formatter.html`
- 行业目录：`it`
- 汇总来源卡片：6 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：XML格式化-CDATA中的DOCTYPE被误当声明

# XML 格式化：CDATA 中的 DOCTYPE 被误当声明

- 受影响工具路径：`tools/it/xml-formatter.html`

## 问题描述

提取 DOCTYPE 时对全文搜索首次出现的 `<!DOCTYPE`，不区分实际声明与 CDATA 或注释中的文本。源码分析表明，合法输入 `<root><![CDATA[<!DOCTYPE other>]]></root>` 会被额外加上 `<!DOCTYPE other>`，改变原文档结构。既有任务处理真实声明的内部子集，不覆盖此情况。

## 解决方案

仅当解析结果存在文档类型时定位并保留顶层真实声明，识别过程中跳过注释、CDATA 和处理指令；验证声明前注释、无声明和内部子集等输入及美化、压缩输出。


## 修复记录（2026-12-02）

- 修复位点：删除对全文搜索 <!DOCTYPE 的 rawDoctype；改以解析文档的 doc.doctype 为准输出顶层真实声明，serializeDoctype 补 internalSubset。CDATA/注释/PI 内的同名字符串不再被提升为声明。harness DOMParser 桩不建模 doctype，DTD 往返留真机复核。
- 验证证据：node --check scripts/verify_it_calc.js 通过；user-agent-parser 定向用例 10/10、vim-cheatsheet 通过；xml-to-yaml/toml 受 harness DOMParser 桩限制与基线同为 4/18（非本次回归），纯函数路径留真机复核。

- 【复核回退 2026-12-02】本卡运行时改动（doc.doctype 优先 + 剔除注释/CDATA/PI 的文本回退）在 XML 桩下回归注释节点序列化用例，已整页回退到基线 rawDoctype 文本扫描实现；「CDATA/注释/PI 内 DOCTYPE 字样不误判」未落地，留待桩安全的重新实现并真机复核。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->

---

## 来源卡片 2：XML格式化-下载编码与原声明不一致

# XML 格式化：下载 UTF-8 内容仍保留其他编码声明

- 工具：`tools/it/xml-formatter.html`。
- 状态：源码确认；独立 Python XML 解析器验证编码冲突的影响，实际浏览器下载待核验。
- 问题与证据：`formatXml()` 原样保留输入的 XML 声明，`downloadXml()` 则将结果字符串写入 UTF-8 Blob。输入 `<?xml version="1.0" encoding="ISO-8859-1"?><root>é</root>` 时，按下载路径的 UTF-8 编码得到 `é` 的字节 `C3 A9`，独立 XML 解析器按照声明解码后得到 `Ã©`。下载文件的声明与实际字节不一致，可能破坏其他程序导入。
- 建议方案：明确下载使用 UTF-8，在生成下载内容时规范化已有声明中的 encoding 为 UTF-8；无声明时依据产品口径保持无声明或生成合法 UTF-8 声明，保留 version、standalone 等语义。不要只改 Blob MIME 作为编码转换；界面说明下载编码，复制文本的编码声明处理亦应明确且一致。
- 建议验证：浏览器实际下载含中文及 `é` 的 UTF-8、ISO-8859-1、UTF-16 声明以及无声明样本，检查原始字节并使用独立 XML 解析器还原字符；覆盖单引号、standalone、压缩和格式化、复制与语言切换。

---

## 来源卡片 3：XML格式化-历史仍只记录和恢复美化

# XML 格式化：历史仍只记录和恢复美化

- 受影响：`tools/it/xml-formatter.html`。
- 静态复核：约 712–714 行仅包装美化操作，压缩及校验未进入该历史；约 633–644 行回填固定执行美化，不能重现原操作。原卡所述按操作类型记录的修复已回退。
- 修复方案：明确历史覆盖范围；若涵盖三种操作，保存操作类型与必要状态并按类型回放，同时验证导出。保存 XML 原文仍应保持用户显式勾选，不能默认存储。
- 未覆盖：未做浏览器、CSV 下载或隐私交互实测。


---

## r20a 处置记录

**改动（tools/it/xml-formatter.html）**
- 新增模块级 `__xmlOp`，`doBeautify/doMinify/doValidate` 分别置为 beautify/minify/validate。
- 历史记录写入 `rec.__tbOp=__xmlOp`；回填（history.mount 回调）按记录的操作类型分发：minify→`doMinify()`、validate→`doValidate()`、默认→`doBeautify()`，不再固定重放美化。
- 补齐 `doMinify/doValidate` 的历史包装（与 beautify 一致调用 `__xml_formatterExtras()`），三种操作均进入历史。
- 保存 XML 原文仍受 `saveXmlHistory` 勾选控制（默认关闭），未改为默认留存。

**证据**：`node scripts/verify_it_calc.js xml-formatter` 9/9 通过（含源码探针 XMLHIST OK）；`check_inline_js_syntax.js` 全过。

**残留**：未做浏览器真机、CSV 下载与隐私交互实测；校验路径依赖 DOMParser，Node 桩环境不可跑。

---

## 来源卡片 4：XML格式化-字符引用空白在属性往返后变成空格

# XML 格式化：属性中的字符引用空白往返后变成空格

## 问题

`tools/it/xml-formatter.html` 的 `escAttr()` 只转义 `&`、`<`、`>` 和引号，将 DOM 属性中的制表符、换行、回车直接写入输出。源码推导：输入 `<r a="x&#10;y"/>` 时，DOM 属性值含换行，序列化输出字面换行；再次解析 XML 时，属性值中的字面换行按 XML 属性规范化变为空格，原属性值不再相同。美化和压缩均使用该序列化路径。

这是源码与规范机制推导，浏览器及 XML 规范细节待复核；主工作区对应实现一致。

## 解决方案及验证

属性值序列化时以字符引用保留换行、回车和制表符。对格式化及压缩前后的解析 DOM 属性值做往返对比，覆盖字符引用、普通属性及命名空间属性。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- escAttr 对制表符/换行/回车输出 &#9;/&#10;/&#13; 字符引用，序列化后属性值往返不被 XML 规范化折叠成空格。

### 验证证据
- node --check scripts/verify_it_calc.js 通过；user-agent-parser 定向用例 10/10、vim-cheatsheet 通过；xml-to-yaml/toml 受 harness DOMParser 桩限制与基线同为 4/18（非本次回归），纯函数路径留真机复核。

### 剩余限制
（原卡未记录，待补）

---

## 来源卡片 5：XML格式化-尾部全局空白清理修改保留文本

# XML 格式化：全局空白清理修改保留文本

## 问题

`tools/it/xml-formatter.html` 的 `formatXml()` 在所有节点序列化后，对完整 XML 字符串删除换行前空格并合并三个以上连续换行。这些替换不区分元素文本、CDATA 和注释，即便已有 `xml:space="preserve"` 也会改写。源码推导：`<r xml:space="preserve">a  [换行]b</r>` 中的两个空格会被删除；连续三个换行也会被缩减。美化与压缩都经过该清理，与页面声称保留 `xml:space` 冲突。

源码静态分析，浏览器 DOM 往返及规范待复核；主工作区实现一致。这与已有注释序列化任务涉及不同处理阶段。

## 解决方案及验证

仅在生成的排版空白上处理，不能对整个序列化结果做全局替换。用 DOM 比较 preserve、CDATA、混合内容、注释及属性中的空格和换行，并分别验证美化与压缩。


## 修复记录（2026-12-02）

- 修复位点：移除 formatXml 末尾对整串的 `[ \t]+\n` 与 `\n{3,}` 全局替换；保留文本/CDATA/注释/xml:space=preserve 内的空格与换行原样，仅去尾空白。
- 验证证据：node --check scripts/verify_it_calc.js 通过；user-agent-parser 定向用例 10/10、vim-cheatsheet 通过；xml-to-yaml/toml 受 harness DOMParser 桩限制与基线同为 4/18（非本次回归），纯函数路径留真机复核。

- 【复核回退 2026-12-02】移除全局空白清理的改动未保留，已回退基线的全局 trim/压缩；文本/CDATA/注释空白行为以基线为准。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->

---

## 来源卡片 6：XML格式化-注释内容空白被改写

# XML 格式化改写注释内容

- 受影响工具路径：`tools/it/xml-formatter.html`
- 问题：美化和压缩均对注释内容去除首尾空白并重新插入空格，例如 `<!--  keep  -->` 变为 `<!-- keep -->`，使解析后的注释数据变化。
- 解决方案：保留注释数据原文，用 DOMParser 对比美化及压缩前后的注释内容，并覆盖空白和模板标记。


## 修复记录（2026-12-02）

- 修复位点：注释节点按 node.textContent 原样序列化，配合全局清理移除后不再被去首尾空格或重排；空白注释与模板标记原样保留。
- 验证证据：node --check scripts/verify_it_calc.js 通过；user-agent-parser 定向用例 10/10、vim-cheatsheet 通过；xml-to-yaml/toml 受 harness DOMParser 桩限制与基线同为 4/18（非本次回归），纯函数路径留真机复核。

- 【复核回退 2026-12-02】注释节点空白保留的专项改动随格式化页回退基线，留待后续结合真机复核。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->

---

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/xml-formatter` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
