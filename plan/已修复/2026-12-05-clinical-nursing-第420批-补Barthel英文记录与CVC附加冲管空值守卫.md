# test(clinical-nursing): 补Barthel英文记录与CVC附加冲管空值守卫

## 原问题
- 提交 `baa7c76fc5`（2026-12-05 18:04），批次 420：test(clinical-nursing): 补Barthel英文记录与CVC附加冲管空值守卫
- 具体反例以提交 diff 和对应 `plan/复核失败/` 原卡为准；本记录按提交可证范围补记，不臆造细节。

## 修复位点
- 本提交未改工具页/指南；改动文件：
- `scripts/verify_clinical-nursing_calc.js`

## 验证证据
- `scripts/verify_clinical-nursing_calc.js`
- 归属文件：工具页 0、指南 0、i18n 0，总改动 1 个文件。
- 当时完整构建/门禁输出未留档，本补记不声称全量门禁通过；收口时统一补跑。

## 剩余限制
- 提交范围外的专业口径、真机交互或未覆盖边界，以原卡剩余项为准。
