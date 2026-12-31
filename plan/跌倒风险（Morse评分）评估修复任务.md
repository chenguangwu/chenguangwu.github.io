# 跌倒风险（Morse评分）评估修复任务

- 工具页：`tools/clinical-nursing/assessor-rater-risk.html`
- 行业目录：`clinical-nursing`
- 汇总来源卡片：2 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-01-clinical-nursing-第33批-Morse六项明细-条件化建议-默认零分-搜索描述-当前导出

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

---

## 来源卡片 2：2026-12-14-clinical-nursing-Morse默认零分流程

# Morse 跌倒评分：默认零分直接形成低风险记录

## 受影响的工具路径
- `tools/clinical-nursing/assessor-rater-risk.html`

## 问题描述
六项默认选项均为零分，页面初始化立即生成低风险分级、护理建议和评分状态，无需确认各项是否已评估。默认选项容易被误用为患者真实评估记录。

## 解决方案
各项初始设为未评估，逐项确认后再计算和生成护理记录；将演示数据单独标为示例，验证重置和恢复状态。

## 复核发现

`tools/clinical-nursing/assessor-rater-risk.html:153-156` 六项仍默认显示零分真实选项，没有未评估选项；新增的“确认当前六项”按钮可一次性把所有默认值标记为已确认（`:251`），并非原卡要求的逐项确认。已不再自动生成默认风险结论，但仍可能将未逐项核实的默认值作为真实评估。

建议将各项初始设为明确的未评估状态，并逐项选择确认后才生成结论和记录；验证零分合法选项、新评估、预设和历史回放。此为静态推导，未运行浏览器验证；临床流程需专业核验。

<!-- 格式待核：纯问题/复核卡，无修复记录，处置状态待核定，未拆四节 -->

## 专业裁断
- Morse 跌倒量表六项中“无 (0分)”是合法评分，但初始页面直接把零分真实选项当作已选会伪造低风险结果；已为六项全部增加 `未评估（请选择）` 占位并默认选中，删除“确认当前六项”一键把默认值标为已确认的入口。
- 必须逐项选择非空评分后四步才生成总分、低/中/高风险与护理记录；部分选择只显示“已逐项确认 X / 6 项”的进度提示，不计算总分、不生成 EMR；主动选择 0 分项视为有效。预设改名为“示例：…”，点击后结果显著标注示例数据且不写入护理记录；开始新评估重置为全部未评估。提示文案中英双语。
- verify 新增 MORSEPERITEM 及零分合法/部分选择探针并更新旧用例，342/342。

---

## 本次复核失败（当前源码静态复核）

- 第 33 批承诺未完成六项时阻止当前评估明细导出。`tools/clinical-nursing/assessor-rater-risk.html:254-268,292` 在某项改回“未评估”时，`__morseMark` 虽删除该项确认标记，附加的输入或变更监听又将标记设为真；`calc()` 清除汇总但不清除上次 `__MORSE_ROWS`。`:526-535` 导出只检查确认标记，因此完成六项后将一项改回未评估仍可能导出上一份六项明细，且总分为空。
- 静态事件路径推导，未运行项目代码或浏览器；临床记录流程需专业核验。

## 复核重做记录（2026-12-24，分片1 独立核实）

根因：某项改回「未评估」时输入/变更监听无条件 `__morseTouched[id]=true`，且 `calc()` 未清 `__MORSE_ROWS`，残留确认标记让明细导出上一份六项记录。
修复：`tools/clinical-nursing/assessor-rater-risk.html` 监听改为 `el.value===''` 时 `delete __morseTouched[id]`，`calc()` 未评估分支置 `window.__MORSE_ROWS=null`。
验证：verify clinical-nursing 354/354 通过；新增 MORSETOUCH 守卫。未覆盖：临床记录流程真机核验。
