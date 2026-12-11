# 第420批：约束松解跨日日期与首次松解事件分离

日期：2026-12-11　行业：clinical-nursing

## 修复位点

- `tools/clinical-nursing/restraint-duration.html`
  - 新增“约束开始日期”输入 `startDate`（`type=date`），`calc()` 优先用该日期构造开始时刻；日期为空时自动填入当天，避免隐式“当天假设”不可见。
  - 输入检查增加日期格式校验；跨日排程继续由 `formatScheduleTime` 标“次日”。
  - 排程事件增加 `type:'release'|'end'`，`__RESTRAINT_PLAN` 新增 `startDate` 与 `firstRelease`（仅取首个松解事件，零次为 `null`）。
  - EMR 摘要“首次松解”改用 `firstRelease`，零次松解明确显示“无（无计划松解）”，不再把结束事件当首次松解；开始/结束时刻带完整日期。

## 验证

- `node scripts/verify_clinical-nursing_calc.js restraint-duration` → 16/16（新增 2026-12-31 23:00 + 2h 跨日、1h 零次松解两条）。
- 跨日用例断言 EMR 含 `2026-12-31 23:00` 与 `2027-01-01 01:00`；零次用例断言 `count=0`、`firstRelease=null`、摘要“无（无计划松解）”。

## 剩余限制

- 日期输入默认当天由脚本填入，用户仍可改；临床实际约束开始日期应以病历记录为准。
- 约束时长与松解间隔的临床规范未在本批新增依据。
