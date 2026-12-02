# GST 验证：格式通过被表述为号码有效

## 问题

两页仅检查本地结构、州码和校验位，却分别显示“GST 号码有效”“GSTIN 有效”；搜索描述又称不验证真实性，用户可能误认为登记或税务状态已确认。

## 解决方案

将结论改为“已通过本地格式和校验位检查”，明确无法确认实际登记、状态或归属；统一中英文结果、历史结论及搜索文案。

## 受影响的工具路径

- `tools/finance/gst-validator.html`、`tools/finance/gstin-validator.html`
## 修复记录（2026-12-02）

### 原问题
- 本地结构/州码/校验位通过后直接显示「GST 号码有效」「GSTIN 有效」，与「不验证真实性」的搜索描述矛盾，易被误认为登记或税务状态已确认。

### 修复位点
- 两页成功结论改为「✅ 已通过本地格式与校验位检查（离线格式校验，不确认实际登记、税务状态或归属）」；英文态对应「Local format and check digit passed (offline check only; actual registration, tax status and jurisdiction are not confirmed)」；第三层字典 `gst-validator.json`/`gstin-validator.json` 同步；失败结论仍保留州码/PAN/实体/Z/校验位拆解。

### 验证证据
- 99 特殊辖区成功用例 expect 同步为新口径；finance verify 923/923 全绿。

### 剩余限制
- 离线不连 GST 门户，在册/注册有效期/税务状态须官方渠道核验；历史记录结论沿用生成时文案。
