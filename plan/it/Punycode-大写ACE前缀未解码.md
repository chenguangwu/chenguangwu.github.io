# Punycode 解码未识别大写 ACE 前缀

- 路径：`tools/it/punycode.html`。
- **源码确认**：`dec()` 用大小写敏感的 `label.startsWith('xn--')` 识别标签；输入 `XN--FIQS8S.COM` 会原样输出，而同一编码的小写 `xn--fiqs8s.com` 可解码为 `中国.com`。浏览器交互尚未实测。
- **依据**：[RFC 5890 第 2.3.2.4 节](https://www.rfc-editor.org/rfc/rfc5890.html#section-2.3.2.4) 规定 A-label 按 ASCII 大小写不敏感比较。此处仅针对域名标签识别，不应将任意 Unicode 文本不加区分地折叠。
- 建议方案：识别 ACE 前缀时采用 ASCII 大小写不敏感判断，正确处理编码主体大小写；对无法解码或无效的标签报告明确错误，不改变普通非 ACE 标签。与 IDNA 校验和规范化功能分开说明。
- 建议验证：小写、大写及混合大小写的 ACE 前缀和主体，多个标签、普通 ASCII 标签及非法编码；对照独立 IDNA 实现并检查简体、繁体、英文提示。
