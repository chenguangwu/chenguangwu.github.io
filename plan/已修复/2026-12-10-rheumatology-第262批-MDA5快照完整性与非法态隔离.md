# 2026-12-10 rheumatology 第262批：MDA5 抗体页快照完整性与非法态隔离

- 批次：第262批（`plan/复核失败/` 清理）
- 页面：`tools/rheumatology/mda5-antibody.html`
- 脚本：`scripts/apply_mda5_batch262.py`（幂等，标记 `MDA5-B262`）
- 前置批次：`1605cf61`（第261批 ESSDAI）

## 修复内容（3 卡）

1. **负值检验被解释为正常并参与评分**（卡1）
   - 页面原有 `ferritin/CK/CRP/LDH` 有限非负守卫（`⚠ 铁蛋白必须为不小于 0…`）保留不动；
   - 真正缺陷在历史链：`__mda5_antibodyResText()` 只过滤「等待输入/请输入文本」前缀，**警示态（⚠/❌）结果仍会被 `__mda5_antibodyExtras()` 记录并随历史导出**，回看时把「非法输入」显示成一次正常评估。现改为警示开头的结果一律返回空串，`__mda5_antibodyExtras()` 因 `if(!res) return;` 直接跳过记录与导出。

2. **缺失 CK 被描述为「正常/偏低」**（卡2）
   - 结果文本本身已用「未提供/Not provided」；缺陷是 `__mda5_antibodySnap()` **只保存非空字段**（稀疏快照），回放一条「CK 留空」的旧记录时不会清空当前 CK，页面会把当前 CK 当成这条记录的值继续判读。
   - 现快照保存全部控件（空串也写入）并打版本标记 `__mda5Ver:2`；回放时先清空所有未被记录覆盖的 `input[type=number]` 与未记录勾选，再逐项回填。渲染/去重/导出均排除 `__mda5Ver`。

3. **英文风险结果与建议混有中文**（卡3）
   - 动态结果与建议由 `calc()` 按 `TBKit.util.isEn()` 输出；此前页面**没有 `toolbox:langchange` 监听**，切到英文后结果区停留在旧语言。现补 `window.addEventListener('toolbox:langchange', calc)`，切换即按当前输入重绘。

## 顺手收敛（同页同批）

- 历史表改为「当前字段 + 全部记录字段」并集表头，旧记录缺项/空值显示「—（未记录）/— (not recorded)」，避免切一次快照就换一套列；
- 去掉「结论/Verdict」列与 `__tbScore` 有效性趋势图（不再把评估结果简化成通过/未通过）。

## 转待裁断（2 卡）

- `MDA5-未知抗体与未评估肺病仍输出低风险`：0 分即「低风险/无 ILD 证据」与「未检测/未评估」的语义边界属临床口径。
- `MDA5-自定义风险评分缺乏来源并直接给药`：加权项与 3/5/8 分层、泼尼松 1mg/kg/d 等固定剂量无公开量表出处。
- 已登记 `plan/待裁断清单.md`（2026-12-10 第262批）。

## 验证

- `node scripts/verify_rheumatology_calc.js` → **74/74**（本批新增 4 条：快照含空值 + 唯一铁蛋白 54321、警示态 `resText` 空且随后可正常重算 43217、历史并集表头含 `ck` 且不含「结论」、`toolbox:langchange` 后按 87654 重绘）；
- `node scripts/selfcheck_false_pass.js scripts/verify_rheumatology_calc.js --exec` → `checked=74 risk=10`，与 HEAD 基线（70/10）一致，未新增弱用例；
- `python _build.py` 已跑，页面 `__mda5Ver:2`、`toolbox:langchange`、`未记录` 均在构建后存活；
- 未跑全量 `run_gates.py`（按 MASTER 每 2–3 小时一次，留待本轮批量收口统一跑）。

## 状态

- 本地提交（未 push），`plan/复核失败/` 继续下降。
