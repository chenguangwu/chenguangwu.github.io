# 压疮风险（Braden评分）自动计算修复任务

- 工具页：`tools/clinical-nursing/calc-rater-risk.html`
- 行业目录：`clinical-nursing`
- 汇总来源卡片：3 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-01-clinical-nursing-第31批-Braden历史列-批量承诺-建议条件-回放解读-六项摘要

# 第 31 批 · clinical-nursing · Braden 评分（5 张）

日期：2026-12-01
页面：`tools/clinical-nursing/calc-rater-risk.html`

## 修复内容

1. **历史表“通过”结论与风险等级无关**：历史表移除“评价/通过”列与 `__tbVerdict` 判断，改为“总分 / 风险等级”，记录改用 `__tbGrade`、`__tbValue`；风险等级只由总分区间决定。
2. **批量录入承诺与实际不符**：介绍与场景改为“单人六维度输入 / 本地历史逐次保存 / 单人床旁评估”，深挖场景改为“对一名患者逐项复核六维度，记录本次评分与风险等级”，删除“批量录入在册患者、快速生成高危名单”的表述；同步英文词典。
3. **营养与翻身建议缺少个体条件**：建议改为结合血流动力学、耐受性、禁忌、营养状态、器械条件与机构规程个体化，删除固定蛋白 1.2–1.5 g/kg·d 的处方式建议；护理摘要提示同步。
4. **重置后回放历史仍显示默认评分**：历史回放回调先置 `__scaleDirty=true` 再 `calc()`，恢复风险解读；重置不再把回放结果吞成默认分。
5. **护理摘要缺少六项评估明细**：`calc()` 写入 `window.__BRADEN_ROWS=[维度,选项文本,分值]`，`__emrData` 的 `pos` 输出六项（`o:r[1]`，英文 `oEn:r[1]`），摘要从 `noPos:true` 改为逐项明细；`__emrNote` 英文 `pos` 改用 `p.oEn||p.o`。

## 校验

- 分类 verify：`216/216`（本批新增 BRHIST / BRBATCH / BRADV / BRREPLAY / BREMIR 5 条，单页 11/11）。
- 真机（Chrome headless，`/tmp/check_cn31.js`）：6/6。
  - 六项明细进入摘要、建议个体化、历史列无“通过”、重置后回放仍显示风险解读、英文摘要六项英文选项、介绍不再承诺批量录入/高危名单。
- 英文探针：`calc-rater-risk`、`gastric-tube-depth` 0 残留。
- 门禁：`_build.py`、`_test_static.py`、`_audit_links.py --check`、`_audit_assets.py --check`、`check_inline_js_syntax.js`、`audit_zh_data_restore.py`、`audit_inline_marker_placement.js` 全过。

## 连带修正

- 第 30 批遗留的胃管页英文 `desc-en` 被构建回灌为截断旧串，导致 GSEO 用例失败；已在 `i18n/tools/_en_desc.json`、`i18n/tools/slug-en.json` 同步为“Estimate adult gastric tube insertion depth from the NEX method or height; placement still requires confirmation”。

## 未覆盖

- 本批只覆盖 Braden 当前 5 张卡；同页另有“高分直接表述无风险”“英文模式重算可能中文”“变更一项即默认其他项已评估”“重置后保留上次风险标尺”等卡，留待后续批次。
- 全量 `run_gates.py` 与 `git push` 未执行，按约定等待明确通知。


## 再次复核（2026-12-02）

- `tools/clinical-nursing/calc-rater-risk.html:293-295,347-353` 页面建议已有耐受与机构规程条件，护理摘要仍按总分给固定翻身间隔、气垫床及敷料建议，未同步个体条件，违反本批第 3 项承诺。
- 以上为静态源码推导，未运行页面；临床措施需专业核验。

## 再次复核补充（2026-12-02）

- `guides/calc-rater-risk-guide.html:25,78` 仍保留批量录入及高危名单场景，未完整删除相关承诺。
- `tools/clinical-nursing/calc-rater-risk.html:369-374,493-505,286-290` 重置清空确认状态，回放没有恢复六项确认状态，仍停在未完成分支。
- 同页第 301-302、470-478、483-488、546-549 行：英文结果的总分未被中文正则提取，历史总分列为空。
- 以上为静态源码推导，未运行页面；临床使用和结论须由专业人员核验。

<!-- 格式待核：纯问题/复核卡，无修复记录，处置状态待核定，未拆四节 -->

## 再次静态复核（2026-12-03）

- 综合卡第 3 项承诺护理摘要同步个体条件；`tools/clinical-nursing/calc-rater-risk.html:361-366` 极高风险英文摘要仍直接给出固定翻身间隔、气垫床和敷料，高风险英文及中度风险中英文摘要也直接给固定间隔和器具，未同步对应患者耐受、禁忌等条件，与该承诺不一致。
- 以上为静态源码对照，未运行页面；临床建议仍需专业人员核验。

---

## 来源卡片 2：2026-12-06-mixed-第749批-四工具旧历史评价归档

# 第749批：四工具旧历史评价读取归档

## 归档确认

- `tools/clinical-nursing/calc-rater-risk.html::__calc_rater_riskRender`：旧记录缺少 `__tbGrade` 时已调用 `__calc_rater_riskOutcome(r).verdict`，由白名单正则从历史快照提取档名，不直接以整段 `it.d[rk]` 充作风险等级。
- `__calc_rater_riskOutcome(txt)` 在传入历史文本时不查询当前结果 DOM；仅 `txt==null` 才读当前 `.grade-tag`。
- assessor-rater-risk、seed-germination-rate、calc-strength 的同类白名单兜底修复已在先前记录中核验。

## 验证证据

- 当前源码静态核对；近批 `_build.py` 已通过。
- 未改源码，无新增门禁风险。

---

## 来源卡片 3：Braden评分-英文模式结果重新计算可能出现中文

# Braden 评分：英文模式重新计算可能出现中文

- 受影响工具路径：`tools/clinical-nursing/calc-rater-risk.html`
- 问题描述：`calc()` 动态拼接的总分、风险等级、维度表头与护理建议均直接写中文，英文模式下交互重算后可能出现中文或中英混排；运行时翻译对动态内容的覆盖需要浏览器验证。
- 解决方案：按当前语言生成完整结果，并在切换语言时重新渲染；覆盖默认状态、各风险等级、六维度、重算及复制摘要的中英文验证。护理建议译文须经专业核验。

## 静态复核失败补充（2026-12-02）

- `tools/clinical-nursing/calc-rater-risk.html:271-290` 虽读取英文状态，默认及部分确认分支仍直接生成中文；英文模式进入这些状态时未按当前语言生成完整结果。
- 以上为静态源码推导，未运行页面；临床使用和结论须由专业人员核验。

<!-- 格式待核：纯问题/复核卡，无修复记录，处置状态待核定，未拆四节 -->

---

## 本轮静态复核失败

- 第 749 批承诺旧记录缺 `__tbGrade` 时从历史文本提取风险档名。`tools/clinical-nursing/calc-rater-risk.html:490-498` 的正则虽列出英文档名，却只接受中文前缀“风险等级”；`:316-317` 的英文结果使用 `Risk level`。因此无结构化等级的旧英文记录在 `:504-508` 会显示“未知”，未提取其实际档名。静态推导，未运行页面；临床结论须专业核验。
- 同一批声明 `assessor-rater-risk` 同类旧记录兜底已核验；`tools/clinical-nursing/assessor-rater-risk.html:285,445-453,459-465` 同样仅识别中文前缀，旧英文 `Risk level` 记录缺 `__tbVerdict` 时评价显示“未知”。静态推导，未运行页面。

## 复核重做记录（2026-12-24，分片1 独立核实）

未修改，保留在 `plan/复核失败/clinical-nursing/`。
原因：原卡最新静态复核失败项本轮未修（含英文记录/重算相关），留待专项。
本轮仅跑基线：`node scripts/verify_clinical-nursing_calc.js` 354/354 通过（既有用例，不代表本卡残留项已修）。

---

## 第153–154批复核记录（2026-12-25，主 Agent 单线）

- Braden 与 Morse 旧记录结果解析正则现同时匹配「风险等级 / Risk level」并忽略大小写，缺结构化等级时能提取英文档名；新增 BRADENEN 探针。
- `node scripts/verify_clinical-nursing_calc.js` 363/363 全绿，内联 JS 语法检查与 `_build.py` 通过。
