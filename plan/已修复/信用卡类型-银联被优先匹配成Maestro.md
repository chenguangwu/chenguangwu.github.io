# 信用卡类型：银联被优先匹配成 Maestro

- **受影响工具路径**：`tools/finance/credit-card-type.html`
- **问题**：品牌规则顺序中 Maestro 的 `^6` 匹配位于银联和 Discover 前，导致 62 开头的银联、6011 或 65 开头的 Discover 号码先被标为 Maestro，与页面示例不符；Maestro 的 50 前缀规则还只匹配恰好两位的 `50`。
- **解决方案**：按有依据的精确范围和优先级识别，处理重叠范围及未知情况；分别验证 62、6011、65、50 等前缀的完整号码及中间输入态。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- `tools/finance/credit-card-type.html` 的 `BRANDS` 数组重排为精确前缀优先——Visa(4) → Mastercard(51-55/2221-2720) → Amex(34/37) → JCB(3528-89) → Diners(300-305/36/38/39) → Discover(6011/65/644-649) → Maestro(50/56-59/60-61) → UnionPay(62) → MIR(2200-2204)；Maestro 前缀由宽口径 `6\d*` 收窄为 `6[01]\d*`，`50` 分支补 `\d*`（旧规则只匹配恰好两位 50）。Discover 排在 Maestro 之前，避免 6011/65 被宽规则抢先，UnionPay 62 不再误标 Maestro。

### 验证证据
- 新增四条 detect() 前缀探针——6222…→UnionPay、6011…→Discover、6511…→Discover、5020…→Maestro；`node scripts/verify_finance_calc.js` 935/935 全绿。

### 剩余限制
- BIN 前缀识别仅为初步判断，不区分卡等级（普卡/金卡等）；完整有效性仍需发卡行/支付网关核验。
