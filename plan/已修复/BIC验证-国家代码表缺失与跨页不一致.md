# BIC 验证：国家代码离线表与查询页不一致

- **受影响工具路径**：`tools/finance/bic-validator.html`、`tools/finance/swift-bic-validator.html`、`tools/finance/bic-lookup.html`
- **问题**：两个验证页的国家代码数组缺少 `AS`，而 BIC 查询页包含该 ISO 国家/地区代码；其余字符符合规则的 `AS` 输入会在不同页面得到相反国家码结论。离线数组也未标明来源和版本。
- **解决方案**：核对 BIC 国家代码适用范围与权威代码表，统一维护版本化数据；对未收录项区分数据缺失与明确无效，加入跨页面一致性与边界用例。
## 修复记录（2026-12-02）

### 原问题
- `bic-validator.html`、`swift-bic-validator.html` 的 `COUNTRY_CODES` 数组缺 `AS`（美属萨摩亚，ISO 3166-1 alpha-2），而 `bic-lookup.html` 的 ISO 集合含 AS；同一前缀在不同页面国家码结论相反。

### 修复位点
- 两个验证页 `COUNTRY_CODES` 按字母序补齐 `AS`（AR 之后、AT 之前），与查询页 ISO 集合对齐；国家码未收录时仍判无效并提示，不与「明确非法」混同。

### 验证证据
- `scripts/verify_finance_calc.js` 新增 ASDFASFA 用例（国家码 AS ✅、格式有效）；保留 EF 非 ISO 拒绝、PT 有效 ISO 未收录不误伤等用例；本批 finance verify 919/919 全绿。

### 剩余限制
- 离线国家码数组未标注权威版本号（无随附权威数据源，不臆造版本）；数组覆盖范围以 ISO 3166-1 alpha-2 公开代码为准，未逐条核验各代码当前分配状态。
