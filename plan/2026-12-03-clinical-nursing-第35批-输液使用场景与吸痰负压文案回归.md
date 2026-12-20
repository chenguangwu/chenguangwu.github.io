# clinical-nursing 第35批：输液使用场景与吸痰负压文案回归（2026-12-03）

## 原问题
- `tools/clinical-nursing/iv-drip-rate.html` 深解使用场景仍写“按医嘱 ml/h 反算滴数”“按安全上限设定”，与页面只做总量/时间/滴系数正向换算的能力不符；现有 IVINTRO 用例在 `verify_clinical-nursing_calc.js` 报红。
- `tools/clinical-nursing/suction-pressure.html` 深解仍写“密闭式吸痰按管路校准”，与“管路标识不能替代压力测量”的既有口径冲突；SUCCAL 用例报红。

## 修复位点
- 同步数据源 `i18n/tools/content_deepdive.json`（indent=1）与两页 HTML：
  - 输液：限速先由临床人员按处方设定 mL/h/滴速，本页仅核对正向换算，明确不提供由 mL/h 反算滴数或自动限速；输血/钾盐上限按医嘱与说明书设定，不替代限速决策。
  - 吸痰：改为“负压须以负压表/装置读数核对；管路标识不能替代压力测量。”。
- `iv-drip-rate.html`：`__ivFmtPerSec` 对非有限值返回“—”；`__iv_drip_rateCommit` 在 `snap/keys` 缺失时直接返回，避免历史异步回调抛 `toFixed/length`。
- 第三层英文词典同步替换三条旧映射，新增对应英文。

## 验证
- `node scripts/verify_clinical-nursing_calc.js iv-drip-rate`：18/18。
- `node scripts/verify_clinical-nursing_calc.js suction-pressure`：16/16。
- 分类全量：`node scripts/verify_clinical-nursing_calc.js`：303/303。
- 英文探针：两页各 0 残留。
- `python3 _test_static.py`：exit 0。
