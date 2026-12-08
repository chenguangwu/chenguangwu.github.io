# 2026-12-01 临床护理 第33批（Morse 跌倒评分）

## 本批 5 张卡

1. Morse跌倒评分-护理记录缺少六项评估明细
2. Morse跌倒评分-复评及防护建议缺少个体条件
3. Morse跌倒评分-默认零分直接形成低风险记录
4. Morse跌倒评分-搜索描述与实际风险等级不一致
5. Morse跌倒评分-明细导出依赖可能滞后的历史

## 实际改动

- **六项明细进入护理记录**：`assessor-rater-risk.html` 计算后保存 `window.__MORSE_ROWS`（项目/选项/分值），`__emrData()` 用 `pos` 输出六项；通用 `__emrNote` 英文分行改为 `Qn + 项目英文 + (选项英文)`，中文保持 `Qn 项目（选项）`。结果表同步改为三列「项目/选项/分值」，英文表头 `Item/Selection/Score`。
- **复评与防护建议条件化**：删除「24 小时陪同」「1 周内复评」「每周复评」「出院前复评」等固定医嘱；页面、结果卡与护理摘要统一为结合认知、活动能力、禁忌、机构政策安排陪护/巡视，床栏与约束须评估指征和禁忌，复评时机结合干预、医嘱与病情变化。
- **默认零分不再生成记录**：新增 `__morseTouched`，六项 select 的 `onchange` 改为 `__morseMark(this)`；`calc()` 在未满 6 项时只显示「已确认 x / 6 项（草稿）」，不输出风险等级、护理摘要与参考标尺；`startNewAssessment()` 清空 touched、dirty、`__EMR_SUM`、`__EMR_NOTE`、标尺与 EMR box。
- **搜索描述与风险等级对齐**：页面 title、meta/OG/Twitter、WebApplication JSON-LD、`i18n/tools/clinical-nursing.json` 与 `slug-en.json` 统一为「六项量表、总分 125、低/中/高 3 级」，删除「极高位 / 低风险至极高危」；英文描述改为可完整展示的短句，避免构建截断成 `…`。
- **导出改用当前评估**：`__assessor_rater_riskExport()` 不再调用历史表 `exportTable`，直接导出 `assessor-rater-risk-current.csv`，含时间、总分/等级、六项项目/选项/分值；未完成六项时提示并阻止导出。
- **历史回放与节流**：历史结果文本不再截断 80 字；1 秒节流改为 trailing 定时器，快速连续修改后补写最终状态，避免明细落后于当前评估。
- **Braden 连带修正**：`content_deepdive.json` 的 Braden FAQ 由「≥19 无风险」改为「≥19 风险较低，不等于排除风险」，并补英文词典，避免构建反复回灌旧文案与英文态残留。

## 校验

- `scripts/verify_clinical-nursing_calc.js`：**227/227**。本批新增 `M33EMR`（六项 pos/items 源码守卫）、`M33ADV`（固定医嘱清除与条件化措辞）、`M33DEF`（默认零分不出记录）、`M33SEO`（不再极高位、标题/描述同步）、`M33EXP`（当前 CSV、无 exportTable、六行、125）；原有 Morse/Braden 用例补 `__morseConfirmAll()` / `__bradenConfirmAll()` 与显式赋值，消除用例间状态复用导致的假失败。
- 真机 `/tmp/check_cn33.js`：**9/9**，覆盖默认零分、改一项 1/6、六项 125 高风险、EMR 六项明细、建议条件化、当前 CSV 导出、英文结果全英文、英文记录六项、SEO 标题。
- 英文探针：`clinical-nursing/assessor-rater-risk`、`clinical-nursing/calc-rater-risk` **0 残留**。
- `python3 _build.py`：成功；最终 build 后页面 `desc-en` 为完整短句，无 `…` 截断。
- `_test_static.py`：0 失败 0 告警；`_audit_links.py --check`、`_audit_assets.py --check`、`check_inline_js_syntax.js`、`audit_zh_data_restore.py`、`audit_inline_marker_placement.js` 全部 0。

## 未覆盖 / 说明

- 真机以脚本驱动 select 变更并调用 `__morseMark`，未覆盖真实触屏手势与读屏软件逐项朗读；键盘可聚焦 select 本身由浏览器原生能力保证。
- 1 秒节流边界只做了快速连续修改后的最终态检查，未做毫秒级计时断言。
- 全量 `scripts/run_gates.py` 与 `git push` 按用户要求等待明确通知，本批仅本地提交。

## 复核失败（静态源码）

- `tools/clinical-nursing/assessor-rater-risk.html:283-294` 可复制摘要仅有空白评估日期而无实际评估时间，未满足原卡要求。临床内容须专业核验。
- 本次为静态复核，未运行项目代码或作验收结论。

- 补充复核：`tools/clinical-nursing/assessor-rater-risk.html:145-152` 中英文首段简介仍分别为“Morse评分”和“Assessor Rater Risk”，未满足原卡对简介内容的要求。
