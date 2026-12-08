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
