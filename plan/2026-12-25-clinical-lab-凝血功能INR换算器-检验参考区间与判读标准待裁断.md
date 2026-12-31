# 凝血功能INR换算器修复任务

- 工具页：`tools/clinical-lab/coagulation-inr.html`
- 行业目录：`clinical-lab`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-13-第526批-凝血INR旧历史缺适应症

# 第526批：凝血 INR 旧历史缺适应症不再沿用当前选择

## 处置卡
`凝血INR-旧历史缺适应症仍直接回放.md`

## 修复
`tools/clinical-lab/coagulation-inr.html` 历史回放：
- 有有效 `targetSel` 且命中 `TARGETS`：维持原逻辑，同步 `currentTarget`、下拉与可见按钮后 `calc()`。
- 缺失或无效适应症：
  - `currentTarget=''`、`targetSel.value=''`，重建目标按钮（无选中态）；
  - **不再调用 `calc()`**，避免沿用当前选择给出不对应判读；
  - 结果区显示“该历史记录缺少有效抗凝适应症，无法可靠恢复判读。请重新选择适应症后再计算；当前结果区已暂停判读，不沿用当前选择。”；
  - toast “请先选择适应症 / Indication required”。

## 验证
- `node scripts/verify_clinical-lab_calc.js coagulation-inr` → **13/13**
  - 新增 `INRLEGACY OK`：源码含缺症提示、toast 文案与“不沿用当前选择”。
- 既有有效记录/换算用例保持通过。
- `python _build.py` exit 0。

## 未覆盖
- 未真机分别回放“无 targetSel”“无效 targetSel”“跨适应症有效记录”三态；断言为源码分支位点。
- INR 目标区间与临床判读阈值仍待专业核验，本批只改回放一致性。

---

---

## 第144批处置记录（2026-12-25，主 Agent 单线）

- 原卡标注阻塞为临床检验参考区间、诊断/分级阈值、MIC 折点、镜检图谱、质控判读或历史/导出与真机；机械项已在位，verify_clinical-lab 全绿。
- 按规则不臆造参考值与诊断结论，本卡移入 `plan/待裁断/` 待检验/临床专业人员核定。

## 关账复核（2026-12-27，主 Agent 单线）

当前源码复核：卡内所列参考区间/单位/空值/导出/历史等可由源码与测试验证的机械项已在此前批次落地或已具备；临床阈值与危急值口径保留专业免责声明，不编造标准。verify_clinical-lab_calc 233/233 通过；真实 Chrome 单 worker 审计该页 0 issue。关账归档。
