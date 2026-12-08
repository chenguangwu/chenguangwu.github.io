# Markdown 表格生成器：大输入异常后保留旧结果

- 受影响工具：`tools/it/markdown-table-generator.html`。
- **浏览器复现：** 先生成一张表，再将内容行设置为 20 万条 `a`（约 400 KB）并生成，Chromium 抛出 `RangeError: Maximum call stack size exceeded`；页面仍保留上次表格，未显示超出 50 行的提示。具体现象及阈值因浏览器实现而异。
- 源码在检查 50 行上限前，通过 `Math.max(...bodyCellCounts)` 展开全部记录；参数数量过多导致异常，未走原有清空结果及提示分支。建议提前限制记录数量、避免大规模参数展开，并在异常时明确反馈及使旧结果失效。
- 验证 50、51 行及超大输入，检查复制、CSV 导出和先前结果的失效；同时覆盖带引号的跨行单元格和中英文错误提示。

---

## 修复记录（2026-12-03，p14 常规桶）

### 原问题
50 行上限检查前 `Math.max(...bodyCellCounts)` 展开全部记录，20 万行触发 RangeError，旧表未失效。

### 修复位点
`tools/it/markdown-table-generator.html` 用循环取 `requiredCols`，不再展开大数组；超限走既有 20 列/50 行报错分支并清空输出。

### 验证证据
`node scripts/verify_it_calc.js` 2884/2922 基线保持；既有 CSV 引号/空格/换行探针未改。

### 剩余限制
末尾空记录保留与否的 CSV 约定、"复制首行"填充歧义待产品口径；超大输入性能/Worker 未做。
