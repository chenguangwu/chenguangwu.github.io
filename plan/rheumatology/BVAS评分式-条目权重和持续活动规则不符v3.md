# BVAS 评分式页面：条目、权重及持续活动规则待修正

## 问题与证据

`tools/rheumatology/rater-17.html` 称采用 BVAS v3，但源码将发热 >38℃ 记 1 分、皮肤溃疡记 2 分、血尿 >10 RBC 记 4 分；[v3 原始评分表和计分说明](https://rheuma.charite.de/fileadmin/user_upload/microsites/ohne_AZ/m_cc13/rheuma/Templates/BVAS_v3.0.pdf)中相应新发或加重条目的权重及条件不同。页面还只接受近 4 周新发或加重，缺少全部异常均为持续活动的标记，而 [v3 修订论文](https://ard.bmj.com/content/annrheumdis/early/2008/12/03/ard.2008.101279.full.pdf)包含持续活动处理。其他条目和初次评估规则需逐条核对。既有 `BVAS-v3条目权重与标准不符` 和持续活动任务针对 `bvas.html`，此页为独立实现。

## 方案与验证

先取得可用的正式量表及授权，由风湿专科逐条核验定义、权重、系统上限、持续活动、首次评估和排除非血管炎病因；未完成前避免宣称标准 v3 分数。统一两个 BVAS 页面和所有文案、FAQ、预设与导出所用规则，并保留各项评估状态。以标准样例逐项、跨系统及持续活动场景验证总分与明细，记录未覆盖条目。
