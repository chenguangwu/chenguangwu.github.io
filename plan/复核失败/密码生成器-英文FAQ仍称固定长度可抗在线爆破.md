# 密码生成器：英文 FAQ 仍称固定长度可抗在线爆破

- 路径：`i18n/tools/en/it/password-generator.json`，对应 `tools/it/password-generator.html`。
- 证据：中文可见 FAQ 和 FAQPage 已补充服务端限速、账号锁定、多因素认证及离线条件；但英文词典中对应新中文句的翻译仍为“A random password of 12+ characters drawn from all four classes resists online brute force; offline attacks call for more.”，没有这些条件，且保留原卡所指的绝对化暗示。
- 修复方案：将英文译文与中文条件完整对齐，避免固定长度保证在线安全；复核英文运行时、繁体及结构化 FAQ 的一致性。
- 验证：静态核对 FAQ、结构化数据及英文词典；未实测运行时翻译或复查标准原文。
