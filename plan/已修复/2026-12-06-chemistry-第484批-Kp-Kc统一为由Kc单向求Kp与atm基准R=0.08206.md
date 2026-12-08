# fix(chemistry): Kp-Kc统一为由Kc单向求Kp与atm基准R=0.08206

## 原问题
- 提交 `ca953e0902`（2026-12-06 04:03），批次 484：fix(chemistry): Kp-Kc统一为由Kc单向求Kp与atm基准R=0.08206
- 具体反例以提交 diff 和对应 `plan/复核失败/` 原卡为准；本记录按提交可证范围补记，不臆造细节。

## 修复位点
- `tools/chemistry/kp-kc.html`
- `guides/kp-kc-guide.html`

## 验证证据
- `scripts/verify_chemistry_calc.js`
- 归属文件：工具页 1、指南 1、i18n 4，总改动 10 个文件。
- 当时完整构建/门禁输出未留档，本补记不声称全量门禁通过；收口时统一补跑。

## 剩余限制
- 提交范围外的专业口径、真机交互或未覆盖边界，以原卡剩余项为准。
