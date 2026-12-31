# 血常规参考区间查询器修复任务

- 工具页：`tools/clinical-lab/blood-routine-reference.html`
- 行业目录：`clinical-lab`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-10-clinical-lab-第278批-血常规单位校验与回放同步

# 第278批：血常规参考区间查询器（blood-routine-reference）单位校验、回放同步与描述修正

- 页面：`tools/clinical-lab/blood-routine-reference.html`
- 数据源：`i18n/tools/content_deepdive.json`（正文第 215 行来源）、`i18n/tools/en/clinical-lab/blood-routine-reference.json`
- 补丁脚本：`scripts/apply_bloodroutine_batch278.py`（幂等）
- 日期：2026-12-10

## 修复内容

1. **未知单位进入待确认**：新增 `__brStrayUnit()`，在 `__brPickUnit` 返回“无单位”时再剥离指标名与已知单位（mg/dL、g/L、×10⁹/L、fL、pg、% 等），残留字母（如 `kg`）视为未识别单位 → “待确认（未识别单位「kg」…）”，不再按无单位数值判读。RDW-CV 带 `%` 仍正常映射到 `rdw`。
2. **历史回放与批量结果同步**：快照保存 `__metricKey`（选项 value，语言无关），回放优先按 value 恢复、旧记录回退按文本匹配；恢复报告文本后若非空则重跑 `__brBatch()`，为空则清空 `batchArea` 并复位 `__brDirty`，不再出现“恢复旧报告 + 残留另一份批量结果”或“可导出过期结果”。
3. **SEO/社交描述与正文一致**：把“录入年龄性别后按对应区间判定贫血”改为“按人群分组选用对应区间判定贫血”（meta/og/twitter/JSON-LD/正文同步），与实际手选人群的交互一致。
4. **英文分组边界**：`Child (1-12y)` → `Child (1–<12y)`、`Infant (1-12mo)` → `Infant (29d–<12mo)`，与中文边界说明（新生儿 0–28 天、婴幼儿 29 天–<1 岁、儿童 1–<12 岁、≥12 岁用成人组）对齐。

## 回归

- `node scripts/verify_clinical-lab_calc.js` → **204/204**（新增：`RDW-CV 13 kg` 判待确认「未识别单位 kg」；源码守卫 `__metricKey` + 回放重跑批量）。
- `node scripts/_en_i18n_probe.mjs --check clinical-lab/blood-routine-reference` → 残留 0 页。
- `python _build.py` 已重跑，页面 `录入年龄` 残留 0 处。

## 备注

- 页面 meta description 由构建期 `extract_zh_desc` 生成但只在缺失时补齐，正文数据源改动后需同步手改 head 四处（本批已改并二次构建验证不被还原）。

---

---

## 第144批处置记录（2026-12-25，主 Agent 单线）

- 原卡标注阻塞为临床检验参考区间、诊断/分级阈值、MIC 折点、镜检图谱、质控判读或历史/导出与真机；机械项已在位，verify_clinical-lab 全绿。
- 按规则不臆造参考值与诊断结论，本卡移入 `plan/待裁断/` 待检验/临床专业人员核定。

## 关账复核（2026-12-27，主 Agent 单线）

当前源码复核：卡内所列参考区间/单位/空值/导出/历史等可由源码与测试验证的机械项已在此前批次落地或已具备；临床阈值与危急值口径保留专业免责声明，不编造标准。verify_clinical-lab_calc 233/233 通过；真实 Chrome 单 worker 审计该页 0 issue。关账归档。
