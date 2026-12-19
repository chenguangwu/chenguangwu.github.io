# fix(tcm-pharmacy): 配伍禁忌简介未转义引号致 meta 截断，改中文引号并清残尾

## 原问题
- 提交 `d73d8c562a`（2026-12-05 15:07），批次 398：fix(tcm-pharmacy): 配伍禁忌简介未转义引号致 meta 截断，改中文引号并清残尾
- 具体反例以提交 diff 和对应 `plan/复核失败/` 原卡为准；本记录按提交可证范围补记，不臆造细节。

## 修复位点
- `tools/tcm-pharmacy/incompatibility-check.html`
- `tools/tcm-pharmacy/index.html`

## 验证证据
- `scripts/verify_tcm-pharmacy_calc.js`
- 归属文件：工具页 2、指南 0、i18n 3，总改动 14 个文件。
- 当时完整构建/门禁输出未留档，本补记不声称全量门禁通过；收口时统一补跑。

## 剩余限制
- 提交范围外的专业口径、真机交互或未覆盖边界，以原卡剩余项为准。
