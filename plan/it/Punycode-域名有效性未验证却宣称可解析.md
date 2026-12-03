# Punycode 页面未区分算法转码与有效域名验证

- 路径：`tools/it/punycode.html`。
- **源码确认**：编码按 ASCII 点分割标签，ASCII 标签原样返回，非 ASCII 标签直接调用 Punycode 算法；未见 IDNA 规范化、允许字符、标签长度或上下文规则校验。页面同时将结果描述为国际化域名并称非 ASCII 域名转写后即可解析，容易使原始 Punycode 输出被误认为可注册或可解析的 IDNA 域名。是否可解析还依赖 DNS 记录等外部条件，不能由纯前端转码保证。
- **依据**：[RFC 5891](https://www.rfc-editor.org/rfc/rfc5891.html) 将域名注册和查询的 IDNA 验证与编码区分；[RFC 5890](https://www.rfc-editor.org/rfc/rfc5890.html) 定义 A-label 与 U-label。具体映射及浏览器兼容口径应按所选标准核定。
- 建议方案：明确现有模式是原始 Punycode 转码，提示它不验证 IDNA 或域名存在；如增加纯前端域名模式，选定并标注 IDNA 版本和映射方案，用可靠实现校验标签及长度，明确返回错误，不能进行实时域名存在性判断。
- 建议验证：普通中文、大小写、组合字符、非法字符、空标签、过长标签、尾随点及带协议 URL，比较所声明标准的独立实现并核对三语言 SEO 和 FAQ。
