# AES 空文件加密和下载仍被拒绝

- 路径：`tools/it/aes-encryptor.html` 的 `encrypt`、`downloadDecryptedFile`。
- 复核证据：零字节文件编码为零长度 Base64，`encrypt` 的 `!inputText` 提前返回，文件模式也要求 `currentFile.base64` 非空；下载对零长度 `__aesLastPlainBytes` 返回错误。
- 建议：区分未选择文件与已选空文件，成功解密状态使用独立标记，允许下载零字节 Blob；保留空文本和失败状态的明确提示。
- 验证：CBC 填充和流模式分别做空文件往返，核对下载字节长度及未选择、未解密路径；本次未实测文件或下载。

---

## 归档（2026-12-08 r20a 桶A）
- 处置：代码最小修复（未做顺手重构）。
- 改动：区分「未解密」与「成功解密零字节文件」，零字节 Blob 仍可下载；加密侧区分未选文件的空文本与已选空文件（空数组合法）。
- 证据：`node scripts/verify_it_calc.js` 全量通过；相关 slug 定向用例通过；inline JS 语法检查通过。
- 未覆盖：异步竞态/FileReader/下载/剪贴板路径未在 Node 桩内实测；英文运行态探针未逐页跑。
