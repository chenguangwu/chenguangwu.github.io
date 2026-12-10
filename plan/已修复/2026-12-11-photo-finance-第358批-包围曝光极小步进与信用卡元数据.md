# photo / finance 第358批（2026-12-11）

## 主题：包围曝光极小步进精度、信用卡元数据边界

- `tools/photo/bracketing-plan.html`：显示小数位上限由 8 提到 12 位，`step=1e-10` 的序列不再全部压成同一值；`base ± range/2` 已纳入最大位数，`-base 0/range 1e-9/step 1e-10` 显示 `-0.0000000005 … 0.0000000005`。
- `scripts/verify_photo_calc.js` 新增极小步进用例；全量 **139/139**。
- `i18n/tools/finance.json`：信用卡校验器 `intro`/`desc` 从 Luhn 历史改为「本地检查长度、IIN/BIN 与 Luhn 校验位；仅离线格式校验，不验证卡片存在/激活/可支付，卡号不上传」；`i18n/tools/en/finance/credit-card-validator.json` 补对应英文长句。`python _build.py` 后页面 description/og/twitter 均为新口径。
- `node scripts/verify_finance_calc.js` → **980/980**。

## 综合卡复核结论

- mixed 第691批：AUC 并列 0.5 与安全快门防抖乘时间均已在位；包围曝光极小步进由本批补齐。整卡归档。
- mixed 第731批：机械功率英文 `P=F·v·cosθ`、焦距单方向描述、微距/孔口/碳中和林边界均已在位。整卡归档。
- mixed 第734批：信用卡元数据由本批改为格式校验边界；`sinh/cosh` 稳定式、GCD/LCM 精确整数、坡度单方向、配速整数校验均已在位。整卡归档。
- mixed 第736批：星轨英文已限定为“避免明显拖线的最长单次曝光”；球泡双界面、垃圾 0 人守卫、竞品绝对分差、排班撤销均已在位。整卡归档。
- mixed 第741批：马赛克 `createObjectURL` 异常清旧图、回合时间下限均已在位。整卡归档。

## 删卡

- `2026-12-06-mixed-第691批-AUC并列说明安全快门与包围曝光三卡陈旧归档.md`
- `2026-12-06-mixed-第731批-机械功率英文口径-焦距描述-三卡归档.md`
- `2026-12-06-mixed-第734批-信用卡描述-双曲稳定计算-四卡归档.md`
- `2026-12-06-mixed-第736批-星轨英文用途-四卡归档.md`
- `2026-12-06-mixed-第741批-马赛克异常清旧图-回合上限归档.md`

`plan/复核失败/` 847 → 842。
