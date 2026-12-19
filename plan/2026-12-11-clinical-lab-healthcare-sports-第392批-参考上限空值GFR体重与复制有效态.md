# 第392批：肿瘤标志物参考上限空值、GFR 体重口径与耐力复制有效态

日期：2026-12-11　行业：clinical-lab / healthcare / sports

## 修复位点

- `tools/clinical-lab/tumor-marker-doubling.html`
  - 参考上限改为显式三态：空串 → 仅计算倍增时间/半衰期，不输出「已降至正常」「超上限倍数」及参考区间结论，并提示「未提供参考上限」；0、负数或不可解析 → 拒绝并提示「参考上限须为正数」。
  - 不再使用 `parseFloat(...)||5` 静默替换；参考上限卡片、超上限倍数与正常/异常提示均加 `hasRef` 守卫。
  - 新增临床-lab 用例：空值仅算时间、0 拒绝。
- `tools/healthcare/gfr-cockcroft.html`
  - 体重口径限定为 `tbw/ibw/abw`；选择 IBW/ABW 时若 Devine 理想体重非正（如身高 50 cm 男性）直接拒绝并提示改用 TBW。
  - 计算体重 `useW`、CrCl、BSA 与体表面积归一结果均须为有限正数，否则清空结果并提示。
  - 删除重复的 `__bsa/__v1` 定义，避免重复声明。
- `tools/healthcare/egfr-calculator.html`
  - 性别仍严格限定 1/2；新增 eGFR 结果有限正数校验，异常时清空结果并提示。
  - 新增 gfr 身高 50 cm + IBW 拒绝用例、eGFR 枚举外性别拒绝用例。
- `tools/sports/tester-7.html`
  - `copyResult()` 只复制有效计算缓存的 `dataset.copyValue`；缓存为空时提示「当前没有有效的耐力测试结果」，不再回退复制 `res.textContent`（错误提示或旧结果）。
  - 新增 `TCOPY` 用例：有效计算 → 清空年龄 → 复制须被拦截且缓存为空。

## 验证

- `node scripts/verify_clinical-lab_calc.js` → 211/211
- `node scripts/verify_healthcare_calc.js` → 166/166
- `node scripts/verify_sports_calc.js` → 463/463
- `python _build.py` 通过；`python scripts/_ux_baseline.py --gate` 8.68 → 8.68。

## 剩余限制

- 肿瘤标志物参考上限仍由用户按报告填写，页面不内置各标志物参考区间；倍增/半衰期阈值仍为页面既有粗略分层，需临床复核。
- Cockcroft-Gault 仅用于成人，儿童、孕期与极端体型不适用；IBW/ABW 公式为 Devine，未覆盖所有体型口径。
- eGFR 仍为 MDRD 简化式，不适用于儿童、孕期及极端肌肉量人群。
