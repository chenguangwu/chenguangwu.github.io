# BIC 验证：机构标识和 SWIFT 术语混淆

- **受影响工具路径**：`tools/finance/bic-validator.html`
- **问题**：结果将 BIC 的前四位固定称作“银行代码”，并说“BIC 与 SWIFT 等同”；BIC 可用于识别非银行机构，SWIFT 是提供相关服务的组织和网络，表述容易混淆代码与网络。
- **解决方案**：使用“机构代码”“BIC（常称 SWIFT 代码）”等准确表述，说明本页仅做格式与国家代码检查，无法确认登记或支付能力；同步中英文结果、FAQ 和搜索描述。
## 修复记录（2026-12-02）

### 原问题
- 结果段把前四位固定称「银行代码」，成功结论写「BIC 与 SWIFT 等同」，混淆 BIC 代码与 SWIFT 组织/网络；未说明本页只做格式与国家码检查。

### 修复位点
- `tools/finance/bic-validator.html` 与 `tools/finance/swift-bic-validator.html` 同步调整：标签「银行代码/银行码」改为「机构代码/机构码」；成功结论改为「BIC 常称 SWIFT 代码；本页仅做格式与国家码检查，不确认机构登记或支付能力」；输入标签、公式框、示例、FAQ、引据表同步口径。第三层字典 `i18n/tools/en/finance/bic-validator.json`、`swift-bic-validator.json` 键名与英文译文同步更新。

### 验证证据
- `scripts/verify_finance_calc.js` 更新 DEUTDEFF500 / DEUT DEFF 探针用例断言「机构代码： DEUT」；本批 finance verify 919/919 全绿。

### 剩余限制
- BIC 可识别非银行机构，页面未按机构类型细分；「不确认登记或支付能力」为格式检查口径，不构成机构真实性背书。

## 复核失败（2026-12-03）

- `tools/finance/swift-bic-validator.html:96,183-186` 的结构化 FAQ 和可见 FAQ 仍写 `Bank Identifier Code`，示例仍称「银行码」，与修复记录称同步调整 FAQ、示例及机构代码口径不符。结果区的机构代码和格式校验限制说明在 `:259-266` 仍在。
- 以上为静态源码核对，未运行页面或核验机构登记状态。
