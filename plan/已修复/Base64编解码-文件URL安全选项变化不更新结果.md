# Base64 编解码：文件结果不随 URL 安全选项更新

- 受影响工具：`tools/it/base64-converter.html`
- 源码分析，待浏览器复核：选择文件时 `handleFile()` 捕获当时的 URL 安全复选状态，切换该选项只调用 `__b64OptionChange()`，不会重新读取文件或清除 `fileState`。例如文件编码完成后启用 URL 安全，复制和下载仍是此前标准 Base64；读取过程中切换也会产生旧选项的结果。切换算法则另有重读处理。
- 解决方案：选项变化时使文件读取与结果失效或按新选项重算，并处理读取中竞态；验证完成前后切换以及包含 `+`、`/` 和填充的文件。还应明确 URL 安全负载放进 `;base64` Data URL 的兼容性限制。
## 修复记录（2026-12-02）

### 原问题
- `__b64OptionChange()` 只清文本输出并刷新统计，不重算/不失效文件结果；切换 URL 安全后复制、下载仍是旧选项产物。

### 修复位点
- `tools/it/base64-converter.html` 的 `__b64OptionChange()`：与 `setAlgo()` 同口径——若 `currentFile` 存在则 `handleFile(currentFile)` 按新选项重读重算；否则清除旧 `fileState`。

### 验证证据
- `node scripts/verify_it_calc.js base64-converter` 42/42 通过；`B64COPT` 源码形态断言选项变化段含 `handleFile(currentFile)`。

### 剩余限制
- 读取中切换的竞态由既有 `fileReadSeq` 序号守卫；URL 安全负载放进 `;base64` Data URL 的兼容性限制未在本批改动，留待真机/标准复核；真实文件往返未在沙箱实测。
