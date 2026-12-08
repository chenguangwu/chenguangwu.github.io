# fix(securities): 负 EPS/FCF 不再被 1e-12 钳成正数，P/E、P/FCF 与隐含倍数保留负号并补回归

## 原问题
- 提交 `17600bbd08`（2026-12-05 12:57），批次 383：fix(securities): 负 EPS/FCF 不再被 1e-12 钳成正数，P/E、P/FCF 与隐含倍数保留负号并补回归
- 具体反例以提交 diff 和对应 `plan/复核失败/` 原卡为准；本记录按提交可证范围补记，不臆造细节。

## 修复位点
- `tools/securities/earnings-yield.html`
- `tools/securities/fcf-yield.html`

## 验证证据
- `scripts/verify_securities_calc.js`
- 归属文件：工具页 2、指南 0、i18n 2，总改动 8 个文件。
- 当时完整构建/门禁输出未留档，本补记不声称全量门禁通过；收口时统一补跑。

## 剩余限制
- 提交范围外的专业口径、真机交互或未覆盖边界，以原卡剩余项为准。
