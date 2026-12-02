# 环境变量生成器伪造第三方 API 密钥

## 问题
生成器为 OpenAI 和 Stripe 字段拼接随机字符串，格式看似真实密钥，但并非服务提供方签发，复制到配置后无法使用且易误导。应用自身的 JWT 和会话密钥与第三方凭证获取方式不同。

## 解决方案
第三方凭证使用清晰的占位值，提示用户从相应服务获取并保护密钥；保留应用自身密钥的安全随机生成，并说明用途。

## 受影响工具路径
- `tools/it/generator-16.html`
## 修复记录（2026-12-02）

### 原问题
- OpenAI、Stripe 字段把随机 hex 拼成 `sk-...` / `sk_test_...` 格式，看似真实密钥却并非服务方签发，复制进配置无法使用且易误导；应用自身 JWT/会话密钥与第三方凭证获取方式不同。

### 修复位点
- `tools/it/generator-16.html` `envValue()` 保留 JWT_SECRET/SESSION_SECRET 的 Web Crypto 随机 hex；OPENAI_API_KEY、STRIPE_SECRET_KEY 改为返回清晰占位符 `sk-xxxxxxxx...` / `sk_test_xxxxxxxx...`，不再拼接随机串；工作原理说明注明第三方凭证需从对应服务控制台获取并妥善保管。中英文案同步 `i18n/tools/en/it/generator-16.json`。

### 验证证据
- `node scripts/verify_it_calc.js it/generator-16` 1/1 绿；ENVGEN 源码探针断言应用密钥走 `randomHex`、第三方两键返回 `sk-`/`sk_test_` 占位符且不再出现 `randomHex(24)` 拼接。

### 剩余限制
- 占位符格式仅为示意，不代表各服务商真实密钥前缀规则；未对生成结果做可用性校验（本工具本就不联网）。
