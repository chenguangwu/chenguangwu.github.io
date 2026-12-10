# 第275批：痛风尿酸（gout-uric-acid）快照清理、历史固定列与英文导出

- 页面：`tools/rheumatology/gout-uric-acid.html`
- 补丁脚本：`scripts/apply_gout_batch275.py`（幂等）
- 日期：2026-12-10

## 修复内容

1. **空值/非法值清空旧快照**：尿酸留空与 `60–900 μmol/L` 范围外的分支都会 `window.__gout_uric_acid_lastEval=null`；导出入口在无快照时给出中英文提示（“请先完成一次有效评估后再导出” / “Run a valid assessment first, then export.”），不再把上一轮有效结果当成本次明细导出。
2. **历史表固定列 + 缺失态**：`__gout_uric_acidRender` 表头改为固定 8 列（血尿酸/分期/CKD/CKD 分期/结石/痛风石/心血管病/家族史），空字段显示「未记录 / not recorded」，旧记录回放不再因当前输入变化而增减列；删除「结论」列（结论是长文本，仍保留在结果列）。
3. **趋势图改为实际血尿酸**：历史记录新增 `__ua`，趋势画血尿酸 μmol/L（“血尿酸趋势”/“Uric acid trend”），不再画“有效性趋势”。
4. **英文导出本地化**：CSV 分期按语言输出（Acute flare/Intercritical/Chronic）、药名使用 `drugsEn`；药名与剂量之间的全角冒号在英文态改半角。
5. **预设分期取值修正**：预设 `ckdStage:'3'` 改成现存选项值 `3a`，避免回放后 CKD 分期选择为空。

## 回归

- `node scripts/verify_rheumatology_calc.js` → **88/88**（新增 2 条：非法值后 `lastEval===null`；历史固定列 + 英文分期/药名源码守卫）。
- `python _build.py` 已重跑，改动存活。

## 分流

- 「急性期启动与 CKD 首选药表述」「CKD 3 期未分 3a/3b 仍列苯溴马隆」两张卡涉及临床推荐强度与说明书差异，`git mv` 至 `plan/待裁断/` 并登记 `plan/待裁断清单.md`。
