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

## 静态复核

- 修复记录承诺默认对结果中的敏感键值统一掩码。`tools/it/url-parser.html:372` 至 `:385` 将密码标签、复制按钮和值分别输出，`:389` 至 `:395` 将查询参数名和值放在不同单元格；`:609` 至 `:619` 汇集文本后只匹配键名紧邻 `=` 或 `:` 的形式，不能覆盖这些独立展示值。
- 例如解析 `https://user:hunter2@example.com/?token=abc`，即使未勾选保存完整地址，独立密码和 token 值仍可能经 `:684` 的结果采集进入扩展历史。仅静态追踪，未读写用户存储或运行页面。

## 主Agent复核修正（2026-12-25）
- 针对末尾静态复核：`tools/it/url-parser.html` 新增统一敏感参数正则 `URL_SENSITIVE_KEY` 与 `maskHashText()`/`maskQueryText()`；未勾选保存完整地址时，`__url_parserResText()` 改为从结构化 `parsed` 字段逐项构造脱敏摘要、参数表按同一名单掩码，不再依赖键名紧邻值的正则，用户名/密码固定显示 `***`，非敏感参数保持原样。
- `__url_parserSnap()` 在未勾选保存完整地址时对 `urlInput` 走 `redactUrl`、对构建字段 `b-hash` 走 `maskHashText`，构建字段中的敏感片段不再进入本地历史。
- 回归：`verify_it_calc.js` 新增 URLPRIV3 运行时用例（注入 `alice:hunter2` 与 token/access_token，断言摘要不含密码与敏感值但含 `q ok`；设置 `b-hash=access_token=xyz&visible=1` 后断言快照脱敏且保留 `visible=1`）；`url-parser` 20/20、IT 五工具组合 93/93 通过。
- 残留如实说明：未列入名单的参数值仍按原设计保持原样；旧历史记录需通过页面清空入口清理，本次未读写用户浏览器存储。
