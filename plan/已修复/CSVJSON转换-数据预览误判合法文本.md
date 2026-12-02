# CSV/JSON 转换：预览误判合法文本

- 受影响工具：`tools/it/csv-to-json.html` 的数据预览。
## 修复记录（2026-12-02）

### 原问题
- `renderPreview()` 把表头/单元格拼成 HTML 后整段扫描 `/Infinity/` 与 `NaN`，命中即替换为「计算结果含无效值」；`Infinity`、`NaN` 作为合法文本（如 CSV `name\nInfinity`）会导致表格无法查看。

### 修复位点
- `renderPreview()` 移除空态与表格两处数值守卫；单元格仍经 `ToolBox.escHtml` 转义，真正的数值计算在本页不存在，无需单独数值检查。

### 验证证据
- `scripts/verify_it_calc.js` 用例 `PVINF`：转换含 `Infinity` 的 CSV 后渲染预览，断言表格 HTML 含 `Infinity` 且不含「计算结果含无效值」；套件 29/29 通过。

### 剩余限制
- 50 行以上截断提示、HTML 特殊字符转义的浏览器表现未逐条复核。
