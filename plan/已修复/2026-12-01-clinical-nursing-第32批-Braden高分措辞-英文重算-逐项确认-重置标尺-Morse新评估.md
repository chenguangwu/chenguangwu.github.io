# 第 32 批 · clinical-nursing · Braden + Morse（5 张）

日期：2026-12-01
页面：`tools/clinical-nursing/calc-rater-risk.html`、`tools/clinical-nursing/assessor-rater-risk.html`

## 修复内容

1. **Braden 高分直接表述为无风险**：总分 ≥19 由“无风险 / no risk”改为“风险较低，不等于排除风险”；页面公式、FAQ、标尺、结果、护理摘要、英文文案同步，删除所有“无风险 / no risk / No pressure-injury risk”措辞。
2. **Braden 英文模式重算出现中文**：`calc()` 按当前语言生成总分、风险等级、维度表头、六项选项、建议与标尺；英文用 `__bradenOptEn` 映射选项，中文/英文结果互不混排。
3. **Braden 变更一项即把其他默认项视为已评估**：新增 `__bradenTouched` 逐项确认；只确认部分时显示“已确认 x / 6 项（草稿）”，不输出风险等级、护理摘要或标尺；六项全部确认后才生成正式结论。程序化预设/测试填充仍可一次提供六项。
4. **Braden 重置后保留上次风险标尺**：`resetAll()` 清空 `resRefBar`、`emrBox`、`__bradenTouched` 与 dirty，回到“当前为默认评分”；默认分支也主动清标尺，避免旧标尺与默认分同屏。
5. **Morse 缺少清空当前评估入口**：新增“开始新评估”按钮与 `startNewAssessment()`，清空六项、结果、护理记录与 `__EMR_*` 状态；Morse 初始/清空后为“当前为默认评分”，不再用默认零分生成低风险记录。

## 校验

- 分类 verify：`222/222`（本批新增 BRPART / BREN / BRRB / BRNOEX / MNEWBTN / MNEW 6 条，并把原有 Braden 用例改为显式确认六项）。
- 真机（Chrome headless，`/tmp/check_cn32.js`）：11/11。
  - Braden 初始不生成正式结论；改一项显示 1/6；六项确认后 16 分低度风险；重置清空标尺；23 分措辞为风险较低且摘要同步；英文重算与英文摘要全英文。
  - Morse 初始不生成默认低风险；选中 25+20 出 45 高风险；开始新评估清空结果、记录与选择。
- 英文探针：`calc-rater-risk`、`assessor-rater-risk` 0 残留（补 Braden 公式英文）。
- 门禁：`_build.py`、`_test_static.py`、`_audit_links.py --check`、`_audit_assets.py --check`、`check_inline_js_syntax.js`、`audit_zh_data_restore.py`、`audit_inline_marker_placement.js` 全过。

## 未覆盖

- Morse 英文态动态结果、六项明细摘要、复评建议条件化等仍在其后续扫描卡，留待后续批次。
- 全量 `run_gates.py` 与 `git push` 未执行，按约定等待明确通知。


## 再次复核（2026-12-02）

- `tools/clinical-nursing/calc-rater-risk.html:243-244,286-290,300,342-343,366-373` 完成六项 Braden 评估后重置，再只修改一项：页面显示 1/6 草稿，但重置未清除旧 `__EMR_SUM/ROWS`，包装器仍可调用护理摘要生成逻辑，重新显示上次正式评分与护理建议；违反六项确认前不输出护理摘要的承诺。
- 以上为静态源码推导，未运行页面；临床结论需专业核验。

<!-- 格式待核：纯问题/复核卡，无修复记录，处置状态待核定，未拆四节 -->
