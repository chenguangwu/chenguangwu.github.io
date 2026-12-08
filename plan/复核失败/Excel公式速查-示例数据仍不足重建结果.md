# Excel 公式速查：示例数据仍不足重建结果

- 工具：`tools/office/excel-formula-reference.html`。
- 证据：当前 `SUMIF` 示例只列 A2:A5 地区，未列 C2:C5 销售额却给出 700；`FILTER` 只列 C2:C5，结果中出现未提供的 A、B 列。修复记录声称已补齐，但当前 `DATA` 中依然缺失对应数据，中英文相同。
- 方案：每条引用单元格的示例提供完整、可复制的区域和起始位置；逐条按数据验证预期结果及两种语言，区别语法模板和示例公式。
- 验证：源码检查，`node scripts/verify_office_calc.js` 19/19；未在表格软件逐条运行。
