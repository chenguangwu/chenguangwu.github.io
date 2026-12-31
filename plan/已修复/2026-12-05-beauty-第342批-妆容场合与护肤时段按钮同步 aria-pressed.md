# fix(beauty): 妆容场合与护肤时段按钮同步 aria-pressed

## 原问题
- 提交 `acfa3ca298`（2026-12-05 09:28），批次 342：fix(beauty): 妆容场合与护肤时段按钮同步 aria-pressed
- 具体反例以提交 diff 和对应 `plan/复核失败/` 原卡为准；本记录按提交可证范围补记，不臆造细节。

## 修复位点
- `tools/beauty/makeup-shade.html`
- `tools/beauty/skincare-routine.html`

## 验证证据
- `scripts/verify_beauty_calc.js`
- 归属文件：工具页 2、指南 0、i18n 0，总改动 3 个文件。
- 当时完整构建/门禁输出未留档，本补记不声称全量门禁通过；收口时统一补跑。

## 剩余限制
- 提交范围外的专业口径、真机交互或未覆盖边界，以原卡剩余项为准。
