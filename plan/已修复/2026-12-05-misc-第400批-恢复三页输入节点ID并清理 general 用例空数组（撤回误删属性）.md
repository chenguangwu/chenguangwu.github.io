# fix: 恢复三页输入节点ID并清理 general 用例空数组（撤回误删属性）

## 原问题
- 提交 `5d0a98700e`（2026-12-05 15:23），批次 400：fix: 恢复三页输入节点ID并清理 general 用例空数组（撤回误删属性）
- 具体反例以提交 diff 和对应 `plan/复核失败/` 原卡为准；本记录按提交可证范围补记，不臆造细节。

## 修复位点
- `tools/aerospace/lift-coefficient.html`
- `tools/fire-rescue/calc-1.html`
- `tools/psychology/scl90-assessment.html`

## 验证证据
- `scripts/verify_general_calc.js`
- 归属文件：工具页 3、指南 0、i18n 0，总改动 4 个文件。
- 当时完整构建/门禁输出未留档，本补记不声称全量门禁通过；收口时统一补跑。

## 剩余限制
- 提交范围外的专业口径、真机交互或未覆盖边界，以原卡剩余项为准。
