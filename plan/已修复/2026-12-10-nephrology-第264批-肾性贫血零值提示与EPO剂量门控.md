# 2026-12-10 nephrology 第264批：肾性贫血 EPO 零值提示与剂量门控

- 批次：第264批（`plan/复核失败/` 清理）
- 页面：`tools/nephrology/renal-anemia-epo.html`
- 脚本：`scripts/apply_renal_anemia_batch264.py`（幂等，标记 `RA-B264`）
- 前置批次：`67599eb0`（第263批 冠脉钙化）

## 修复内容（2 卡）

1. **铁指标零值静默隐藏、缺失显示 null**
   - 缺失显示已用「未提供/not provided」，本轮补零值提示的中英一致性：`zeroNote` 原先只拼在中文串尾部，英文分支完全没有提示。现抽成局部化 `zeroNote`，缺铁/充足/储备正常三个分支都追加。
   - 铁蛋白 0 走缺铁分支并提示「零值建议复核检验报告后再判断 / Zero value: verify against the lab report before judging.」。

2. **暂不需要 EPO 仍显示剂量 / 缺治疗背景仍给可执行处方**
   - 新增 `ironKnown=(ferritin!==null&&tsat!==null)`；剂量卡与推荐区改为三分支：
     - 有指征且铁已评估：照旧显示单次/周总量与给药方式；
     - 有指征但铁未评估：剂量卡显示「—」，标签「EPO剂量（先评估铁状态）」，推荐区改为「存在 EPO 指征，请先评估铁状态……本页不给出剂量，方案由肾科医师决定」；
     - 无指征（HGB 达标/接近目标）：保持破折号与「暂不需要 EPO 治疗」。
   - 「EPO 剂量调整原则」清单（减量 25%/加量 50%/暂停恢复/抵抗排查）原先无条件显示，现仅在「有指征且铁已评估」时展示；其余状态改为「关于剂量调整」的个体化说明，不再提供可执行的增减量指令。

## 转待裁断（3 卡）

- `肾性贫血-腹透给药频次范围与周剂量单值不一致`：腹透 1–2 次/周与周总量按 2 次计算的冲突，取决于是否展示剂量。
- `肾性贫血-固定ESA目标与剂量缺少治疗背景`：有限输入直接给 ESA 目标与调整方案。
- `肾性贫血-铁治疗阈值与KDIGO更新不一致`：铁阈值与静脉铁固定总量须按现行指南/制剂/人群审定。
- 已登记 `plan/待裁断清单.md`（2026-12-10 第264批）。

## 验证

- `node scripts/verify_nephrology_calc.js` → **71/71**（新增 4 条：中文零值提示、英文零值提示、铁未评估不出剂量且不展示调整清单、HGB 达标只留个体化说明）；
- `node scripts/selfcheck_false_pass.js scripts/verify_nephrology_calc.js --exec` → `checked=71 risk=1`，与 HEAD（67/1）一致；
- `python _build.py` 已跑，`ironKnown`、英文零值串、「关于剂量调整」均存活；
- 全量 `run_gates.py` 留待本轮批量收口统一跑。

## 状态

- 本地提交（未 push）。
