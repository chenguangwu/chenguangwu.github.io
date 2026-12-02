# CSV 转 HTML：历史恢复尝试写入文件控件

## 修复记录（2026-12-02）

- **问题**：历史快照遍历所有输入控件，文件控件 `csvFile` 的非空值会进入记录；回放时按记录给文件输入框赋值，浏览器禁止脚本设置非空文件路径，抛异常被整体 `catch` 吞掉，后续 CSV 文本、HTML 输出与重算可能不执行；历史也不应保存本地文件路径。
- **修复位点**：`tools/it/csv-to-html-table.html`
  - `__csv_to_html_tableSnap()` 跳过 `type=file` 控件；
  - 历史回填循环同样 `continue` 文件控件，只恢复分隔符、表头勾选与 CSV 文本后 `calcTool()`。
- **验证证据**：`scripts/verify_it_calc.js` 源码形态用例 `HTMLFIX` 断言快照与回填均排除 file 控件；csv-to-html-table 套件 9/9 通过。
- **剩余限制**：上传文件后生成历史、手动输入记录回放的真机链路待浏览器复核；历史与导出不含文件路径为源码口径。
