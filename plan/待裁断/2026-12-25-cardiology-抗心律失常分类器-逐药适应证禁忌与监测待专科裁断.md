# 抗心律失常(Vaughan-Williams)分类器修复任务

- 工具页：`tools/cardiology/antiarrhythmic-class.html`
- 行业目录：`cardiology`
- 汇总来源卡片：3 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：抗心律失常分类-切换类别后英文内容为中文

# 抗心律失常分类切换类别后英文内容为中文

- 路径：`tools/cardiology/antiarrhythmic-class.html`。**Chrome 375px 复现**：英文态点击 Class III，标签已英文，但动态标题、药物、作用、适应证及副作用全为中文。源码 `showClass()` 使用中文 `classData`，而 CSV 另有英文数据。
- 方案：动态渲染按当前语言选择经过医学审核的数据与字段标签，语言切换后保持已选类别并重绘；对繁体采用正确语言资源，避免界面与导出各维护一套容易漂移的内容。
- 验证：简体、繁体、英文分别切换四类并切换语言，逐项比对实际下载 CSV；覆盖无 JavaScript 初始提示与移动端键盘使用。

---

## 来源卡片 2：抗心律失常分类-功能介绍虚称计算和风险分层

# 抗心律失常分类功能介绍虚称计算和风险分层

- 路径：`tools/cardiology/antiarrhythmic-class.html`。**源码确认**：页面是四类药物信息查询，却在功能特点宣称“逐项计算”“实时输出风险分层、关键截断值”“输入数值可复核”；页面没有对应的数值输入和风险计算。
- 方案：将特点改为药物分类、作用机制及经专业核实的注意事项；逐项核对标题、meta、正文、FAQ、结构化数据和三语言与实际能力一致，避免暗示可自动选药或开展风险分层。
- 验证：以实际界面和导出核对所有宣传与搜索字段，三语言均不声称不存在的计算能力。

---

## 来源卡片 3：抗心律失常分类-同类药物适应证与禁忌混用

# 抗心律失常分类按药物区分适应证和禁忌

- 路径：`tools/cardiology/antiarrhythmic-class.html`。**源码确认、Chrome 375px 复现**：III 类标签将胺碘酮、索他洛尔、多非利特、伊布利特和决奈达隆并列，整组共用“房颤转复/维持、室速/室颤”，正文算例又称“合并严重心衰仍可谨慎使用”，未限定具体药物。
- 问题：药物适应证、禁忌和监测不能按 Vaughan-Williams 类别互换。[FDA 决奈达隆说明书](https://www.accessdata.fda.gov/drugsatfda_docs/label/2023/022425s028s030lbl.pdf) 对近期失代偿需住院的症状性心衰或 NYHA IV 心衰列禁忌；[2023 ACC/AHA 指南](https://professional.heart.org/-/media/Files/Professional/Quality-Improvement/Get-With-the-Guidelines/Get-With-The-Guidelines-AFIB/AFib-Month/joglaretal20232023accahaaccphrsguidelineforthediagnosisandmanagementofatrialfibrillation.pdf#page=85) 区分不同药物、心功能和监测条件。
- 方案：由心律失常专科逐药核实适应证、禁忌、给药途径与监测，类级视图仅展示共同机制，不把药物特定结论推广到全组；重写严重心衰算例，结果和 CSV 同步呈现限制。其他类别亦应核对是否存在同类合并误导。
- 验证：逐项对照最新适用指南和药品说明书，检查每个代表药与对应情境；中文、繁体、英文及导出由临床专业人员审阅。

---

## 分片2 保留记录（2026-12-24）

- **处置**：留原处，不移交。**原因**：药物适应证/禁忌/监测不能按类别互换；需心律失常专科逐药核对指南与说明书后重写严重心衰算例。
- **源码位置**：`tools/cardiology/antiarrhythmic-class.html`；基线 verify：`cardiology 171/171` 全绿，本片未改源码。
- **阻塞类型**：临床专业裁断 / 真机时序与多语言复核（非本片可安全机械修复）。

---

## 第131批处置记录（2026-12-25，主 Agent 单线）

- 已核对当前源码；机械项（AT>peak 拦截/必填校验/导出语言等）已在位，verify 基线 181/181 全绿。
- 剩余为专业口径：逐药适应证/禁忌/监测与严重心衰算例需心律失常专科核定；未编造标准、未改动模型。
- 本卡移入 `plan/待裁断/` 等待专科裁断。
