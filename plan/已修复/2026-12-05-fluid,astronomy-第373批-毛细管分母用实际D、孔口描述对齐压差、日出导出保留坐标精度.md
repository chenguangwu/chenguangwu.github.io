# fix(fluid,astronomy): 毛细管分母用实际D、孔口描述对齐压差、日出导出保留坐标精度

## 原问题
- 提交 `9d80b9ad4c`（2026-12-05 11:59），批次 373：fix(fluid,astronomy): 毛细管分母用实际D、孔口描述对齐压差、日出导出保留坐标精度
- 具体反例以提交 diff 和对应 `plan/复核失败/` 原卡为准；本记录按提交可证范围补记，不臆造细节。

## 修复位点
- `tools/astronomy/sunrise-sunset.html`
- `tools/fluid/capillary-pressure.html`
- `tools/fluid/orifice-discharge.html`

## 验证证据
- `scripts/verify_astronomy_calc.js`
- `scripts/verify_fluid_calc.js`
- 归属文件：工具页 3、指南 0、i18n 0，总改动 5 个文件。
- 当时完整构建/门禁输出未留档，本补记不声称全量门禁通过；收口时统一补跑。

## 剩余限制
- 提交范围外的专业口径、真机交互或未覆盖边界，以原卡剩余项为准。
