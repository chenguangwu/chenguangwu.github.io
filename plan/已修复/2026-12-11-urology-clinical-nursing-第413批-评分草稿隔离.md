# 第413批：IPSS/Braden 未完成草稿隔离与历史语义

日期：2026-12-11　行业：urology / clinical-nursing

## 修复位点

- `tools/urology/calc-1.html`
  - `__calc_1Score()` 增加 `请完成` / `Please answer all` 无效判定：未完成 7 题时记 0，不再把“当前 1/7”写入有效历史。
  - 历史列 `结论/Verdict` 改为 `记录/Record`，值改为 `已记录/未记录`（Saved/Not saved），不再用“通过”暗示临床正常；完整重度结果仍作为有效记录保存。
  - 新增 `IPSSSTATE`：部分作答 0、完整结果 1。
- `tools/clinical-nursing/calc-rater-risk.html`
  - `__calc_rater_riskScore()` 增加 `草稿` / `draft` / `项已确认` 判定：1/6 项草稿不入历史、不进趋势。
  - 历史列同样改为“记录/已记录”，避免把“总分 20、风险等级未知”的草稿标成通过。
  - 新增 `BRADSTATE`：草稿 0、完整评估 1；clinical-nursing `calc-rater-risk` 19/19。
- urology `calc-1` 2/2。

## 验证

- `node scripts/verify_urology_calc.js calc-1` → 2/2；`verify_clinical-nursing_calc.js calc-rater-risk` → 19/19。
- 未做浏览器回放；历史写入仍由 Extras 层按 `__tbScore` 控制。

## 剩余限制

- Braden 回填仍按记录字段重建，未额外保存逐项确认位；旧草稿记录可能已存在，本批只阻止新草稿写入，未迁移旧记录。
- 评分/分层阈值仍为量表参考，不替代临床判断。
