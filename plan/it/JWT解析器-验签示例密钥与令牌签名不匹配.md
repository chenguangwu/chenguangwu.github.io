# JWT 解析器：验签示例密钥与令牌签名不匹配

- 受影响工具：`tools/it/jwt-parser.html`。
- 状态：源码分析；对预设 Token 使用独立 Python 标准库计算 HMAC，浏览器验证待补。

## 问题

深度说明将 `your-256-bit-secret` 作为验签密钥示例，并描述密钥正确时验签成功；“解析 HS256 令牌”预设沿用 `SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c` 作为签名，却把默认经典示例载荷中的 `iat` 移除，改变了签名输入。按 HS256 用示例密钥计算，该预设的签名应为 `Gfx6VO9tcxwk6xqx9yYzSfebfeakZp5JYIgP_edcw_A`，与预设签名不一致。用户照示例验签只能得到失败；HS512 预设签名也只是占位串，应避免暗示可成功验签。

## 建议及验证

明确区分仅供解码的示例和可验签示例；如提供完整验签操作，给出配套且仅用于演示的 Token、算法和密钥。独立复核签名后在页面验证正确密钥通过、错误密钥及篡改失败。
