# 2026-12-11 第320批：贷款排除原因、成绩保存/排名说明、宠物导出快照

## 原问题
- `tools/finance/loan-comparison.html`：被排除方案导出时用 `months||''`、`principal||''`，本金 0、期限 12.5 等原始输入被吞成空串，无法复核排除原因。
- `tools/edu/grade-calculator.html`：`saveRecord()` 重算只查单项有限，未查总学分/加权分/最终成绩；`rankBasis` 旧说明未按当前状态重置；导出仍读历史表。
- `tools/pet/pet-age.html`、`fish-tank-volume.html`、`pet-feeding-calc.html`：导出读历史表；鱼缸形状、宠物类型/阶段/活动量不在快照中，历史回放缺状态。

## 修复位点
- 贷款对比：`calcScheme()` 保留 `principalText/rateText/monthsText` 与 `reason`；导出新增「排除原因 / Exclusion reason」，无效方案输出原始输入，有效方案输出计算结果。
- 成绩计算：`saveRecord()` 校验 `totalWeight`、`totalScore`、`weightedNum` 有限且总学分 > 0；排名说明每次计算按当前状态重置为空或新说明；导出改当前快照 + 当前结果，无有效结果拒绝导出。
- 宠物：三页导出统一改当前快照 + 结果；鱼缸快照补 `__shape` 并回放 `selectShape()`；喂食快照补 `__pet/__stage/__activity` 并回放 `setPet/selectStage/selectActivity`。

## 验证证据
- `node scripts/verify_finance_calc.js` 979/979；`verify_edu_calc.js` 525/525；`verify_pet_calc.js` 64/64。
- Puppeteer 真机：贷款 A 方案本金 0、期限 12.5 导出保留原值与排除原因，B/C 正常；宠物三页导出为「字段/值/结果」当前快照，喂食快照含 cat/kitten/low，无 pageerror。
- `python _build.py` 完成，关键串复查存活。

## 未覆盖
- 贷款费率/费用口径未核验；宠物年龄/喂食阶段系数仍属兽医营养口径，未改模型，仅修导出与状态保存。
