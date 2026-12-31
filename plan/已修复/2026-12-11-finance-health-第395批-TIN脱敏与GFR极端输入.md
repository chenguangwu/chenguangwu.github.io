# 第395批：美国 TIN 结果脱敏、health/gfr 极端年龄与负理想体重

日期：2026-12-11　行业：finance / health

## 修复位点

- `tools/finance/tin-validator.html`
  - 结果区不再回显完整 TIN/SSN/EIN：输入只显示「已输入 N 字符（已脱敏）」，ITIN/EIN/SSN 格式与 Area/Group/Serial 段位均改为 `***` 占位。
  - 保留离线结构校验与有效/无效结论；历史快照原本已跳过 `input`，`__tin_validatorPurgeLegacy()` 继续清理含 6 位以上连续数字的旧历史。
- `tools/health/gfr-calculator.html`
  - 年龄限定 18–120 岁，超过 120 岁不再让 `(140−年龄)` 变负。
  - 选择 IBW/ABW 时若 Devine 理想体重非正（如身高 50 cm），清空全部结果，不自动回退 TBW。
  - 计算体重 `useW` 与最终 eGFR 须为有限正数，否则 `clearGfr()`。
- `scripts/verify_finance_calc.js`：TIN 用例改为脱敏断言。
- `scripts/verify_health_calc.js`：新增年龄 130 与身高 50 cm + IBW 两条清空用例。

## 验证

- `node scripts/verify_finance_calc.js tin-validator` → 4/4
- `node scripts/verify_health_calc.js gfr-calculator` → 9/9
- `python _build.py` 通过；`python scripts/_ux_baseline.py --gate` 8.68 → 8.68。

## 剩余限制

- TIN 仅做离线长度/号段结构检查，不验证号码是否分配或身份真实；旧历史只在页面加载时清理，浏览器其他副本需用户自行清除。
- health/gfr 的 CKD-EPI/MDRD/Cockcroft 适用人群、种族系数与分期仍沿用页面既有口径，需临床复核。
