# fix(surveying,clinical): 极小高度图表标签按步长定精度、冷敷临近结束保持暂停按钮

## 原问题
- 提交 `39d5ed7630`（2026-12-05 12:36），批次 380：fix(surveying,clinical): 极小高度图表标签按步长定精度、冷敷临近结束保持暂停按钮
- 具体反例以提交 diff 和对应 `plan/复核失败/` 原卡为准；本记录按提交可证范围补记，不臆造细节。

## 修复位点
- `tools/clinical-nursing/cold-compress-timer.html`
- `tools/surveying/earthwork-pyramid-volume.html`

## 验证证据
- `scripts/verify_clinical-nursing_calc.js`
- `scripts/verify_surveying_calc.js`
- 归属文件：工具页 2、指南 0、i18n 0，总改动 6 个文件。
- 当时完整构建/门禁输出未留档，本补记不声称全量门禁通过；收口时统一补跑。

## 剩余限制
- 提交范围外的专业口径、真机交互或未覆盖边界，以原卡剩余项为准。
