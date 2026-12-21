# test(design): 补头像字素锚定、旋转旧预览清除与翻转 toBlob 失败回归守卫

## 原问题
- 提交 `98566f56a5`（2026-12-05 14:29），批次 393：test(design): 补头像字素锚定、旋转旧预览清除与翻转 toBlob 失败回归守卫
- 具体反例以提交 diff 和对应 `plan/复核失败/` 原卡为准；本记录按提交可证范围补记，不臆造细节。

## 修复位点
- `tools/chemistry/acid-base-titration.html`
- `tools/chemistry/arrhenius.html`
- `tools/chemistry/boiling-point-elevation.html`
- `tools/chemistry/buffer-ph.html`
- `tools/chemistry/calc-ratio-2.html`
- `tools/chemistry/concentration-20.html`
- `tools/chemistry/detector-concentration-1.html`
- `tools/chemistry/detector-concentration-2.html`
- `tools/chemistry/detector-concentration.html`
- `tools/chemistry/dilution-c1v1.html`
- `tools/chemistry/empirical-formula.html`
- `tools/chemistry/gas-density.html`

## 验证证据
- `scripts/verify_design_calc.js`
- `scripts/verify_surveying_calc.js`
- 归属文件：工具页 102、指南 0、i18n 1，总改动 114 个文件。
- 当时完整构建/门禁输出未留档，本补记不声称全量门禁通过；收口时统一补跑。

## 剩余限制
- 提交范围外的专业口径、真机交互或未覆盖边界，以原卡剩余项为准。
