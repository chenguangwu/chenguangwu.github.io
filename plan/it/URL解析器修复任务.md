# URL解析器修复任务

- 工具页：`tools/it/url-parser.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：URL解析-扩展历史结果仍含凭据与令牌

# URL 解析：扩展历史结果仍含凭据与令牌

- 工具：`tools/it/url-parser.html`。
- 静态复核：`urlInput` 快照已按选项调用 `redactUrl`，但约 343–389 行解析结果分别展示用户名、密码、查询和参数值；约 602–608 行历史结果仅用正则删除 URL userinfo，无法删除独立展示的密码及查询令牌。构建字段 `b-hash` 等也未走相同脱敏；默认保存仍可能含未知参数或片段秘密。
- 方案：默认禁止敏感 URL 和构建字段进入自动历史，或以同一安全策略对每个字段及结果做白名单化摘要，避免只处理完整 URL；清理旧历史并明确脱敏能力边界。
- 未覆盖：未做浏览器、存储、复制、下载或真实出站验证。


### 本轮处置（r20a 第31批）
- 改动：`__url_parserResText()` 在未勾选「保存完整地址」时，对结果文本中的敏感键值（token/access_token/secret/signature/password/pwd/sig/auth/authorization/bearer/session/code/key 等）统一掩码为 `***`；此前只从完整 URL 去 userinfo，独立展示的密码与查询令牌仍会进历史。
- 证据：`node scripts/verify_it_calc.js url-parser` 18/18；探针 URLPRIV2 断言敏感键值掩码逻辑在位。
- 残留：未列入名单的参数值无法识别、保持原样；旧历史需经清空入口清理；未做浏览器/复制/下载实测。

---
