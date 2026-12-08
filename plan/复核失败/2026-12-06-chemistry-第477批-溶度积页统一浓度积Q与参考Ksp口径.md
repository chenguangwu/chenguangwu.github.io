# fix(chemistry): 溶度积页统一浓度积Q与参考Ksp口径

## 原问题
- 提交 `5d3af20381`（2026-12-06 03:01），批次 477：fix(chemistry): 溶度积页统一浓度积Q与参考Ksp口径
- 具体反例以提交 diff 和对应 `plan/复核失败/` 原卡为准；本记录按提交可证范围补记，不臆造细节。

## 修复位点
- `tools/chemistry/buffer-ph.html`
- `tools/chemistry/ideal-gas-volume.html`
- `tools/chemistry/index.html`
- `tools/chemistry/solubility-product.html`
- `guides/solubility-product-guide.html`

## 验证证据
- `scripts/verify_chemistry_calc.js`
- 归属文件：工具页 4、指南 1、i18n 4036，总改动 4050 个文件。
- 当时完整构建/门禁输出未留档，本补记不声称全量门禁通过；收口时统一补跑。

## 剩余限制
- 提交范围外的专业口径、真机交互或未覆盖边界，以原卡剩余项为准。

## 本次复核（2026-12-07）

当前溶度积英文元描述仍将浓度积称为 Ksp，具体证据及方案见 `plan/复核失败/2026-12-06-mixed-第728批-感知色阶保彩度-溶度积英文-电路文案限定.md`。其余提交涉及的工具、指南及大量字典未在本轮逐项核验，故保留整卡；未运行浏览器或进行化学专业认证。
