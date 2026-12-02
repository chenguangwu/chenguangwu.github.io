# SHA 文件名被误判为数值错误

- 受影响工具路径：`tools/it/sha.html`
- 问题：文件信息 HTML 对整段检查 `NaN` 和 `Infinity`，合法文件名 `NaN.txt` 或 `Infinity.txt` 会在读取前触发错误并退出，旧结果也可能留在页面。
- 解决方案：文件名仅做安全转义，单独校验实际数值，失败时同步清除或标记旧结果；验证上述文件名与普通文件。

## 复核记录（2026-12-02）

- **复核结论：当前源码未复现该缺陷（待裁断）。**
- 通读 `tools/it/sha.html`：文件信息（`calcFile` 的 `info.innerHTML`）中文件名经 `ToolBox.escHtml(file.name)` 转义后插入；全文件不存在对整段 HTML 扫描 `NaN`/`Infinity`/`isFinite` 的文本级数值守卫（`grep NaN|Infinity|isFinite|无效值` 仅命中无关代码）。文件大小是唯一真实参与计算的数值，走 `formatSize(file.size)`。
- 已确认现状：新文件读取时 `__shaFileModel=null`、`fileResults` 清空；读取失败路径同样先清空模型，不会把旧文件摘要残留为当前结果。
- **待裁断**：审计卡片可能误标路径；同家族守卫（`__hN=...isFinite.../Infinity//NaN/` 整段扫描）出现在 `tools/it/hash.html`、`tools/it/base64-converter.html` 的历史/结果渲染里，但其嵌入的是用户输入文本而非文件名。需维护者确认真实目标页面后再决定是否清理该家族守卫。
- **未做源码改动**：避免在无缺陷的 sha.html 上引入臆测逻辑。

<!-- 格式待核：纯问题/复核卡，无修复记录，处置状态待核定，未拆四节 -->

### 二次修复（2026-12-03）

> 遗留卡深挖 · 待裁断变体（第三批）。按现源码逐子项复核：**已核**。原裁断结论保留。

- **复核分类**：已核
- **说明**：现源码 `tools/it/sha.html` 未见原卡所述缺陷：文件名经 escHtml 转义、无整段 NaN/Infinity 数值守卫，新文件读取先清空模型，旧摘要不残留；verify_it 基线保持（2884/2922，38 条 jsdom 既有红不修）。
