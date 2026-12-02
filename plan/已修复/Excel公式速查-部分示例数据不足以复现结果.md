# Excel 公式速查：部分示例数据不足以复现结果

## 问题描述

示例标为“可直接粘贴”，但部分示例没有给出完整的单元格数据。例如 SUMIF 示例引用 A2:A5 和 C2:C5，只列出 A 列的地区，却给出结果 700；FILTER 示例列出 C 列数字，却在预期结果中给出未列明的 A、B 列内容。用户无法只凭当前条目重建数据并验证结果。源码静态分析，需逐条复核。

## 解决方案

为引用单元格的每个示例提供完整、可复制的样例表及对应公式，明确粘贴起始位置；确保预期结果由该表独立算出。逐条验证中英文样例、区域引用和对应结果，并区分复制语法模板与复制可执行示例。

## 受影响工具路径

- `tools/office/excel-formula-reference.html`

## 修复记录（2026-12-03）

### 原问题
部分示例标为「可直接粘贴」却未给出完整单元格数据：SUMIF 引用 A2:A5、C2:C5 只列 A 列地区却给结果 700；FILTER 只列 C 列数字，预期结果却给出未列明的 A、B 列内容，用户无法仅凭条目重建数据并验证结果。

### 修复位点
`tools/office/excel-formula-reference.html`：统一样例表（A 地区 East/West/East/North，B 月份 Jan/Feb/Feb/Jan，C 销售额 300/200/400/500），补齐 SUMIF、SUMIFS、COUNTIFS、FILTER 的中英文示例数据；查找类（VLOOKUP/XLOOKUP/INDEX/MATCH）补齐 A001–A004 与姓名/销售额对照表，使预期结果可由所列数据独立算出。

### 验证证据
- 内联脚本 `new Function` 语法检查通过；`node scripts/verify_office_calc.js` 19/19 无回归（27 条数据、XLOOKUP/COUNTIF/FILTER 检索用例仍命中）。

### 剩余限制
- 样例为简化二维表，未覆盖合并单元格、文本型数字、错误值等真实工作簿情形；分隔符逗号/分号差异沿用条目既有说明。
