# GRACE 两页用院内模型总分直接判断出院后六个月死亡风险

- 路径：`tools/cardiology/grace-score.html`、`tools/cardiology/rater-risk-3.html`。证据等级：两页源码确认；具体替代模型和切点需专科复核。
- 两页都把年龄、心率、收缩压、肌酐、Killip、入院心脏骤停、ST 偏移及酶升高的同一个总分与 ≤88 / 89–118 / >118 比较，并称为 6 个月死亡分层或出院后 6 个月风险。AHA 收录的出院至 6 个月 GRACE 评分卡采用另一套权重及变量（包括既往心衰、心梗、院内 PCI），与页面输入和分数不同。Fox 2006 的入院至 6 个月模型也有自己的预测变量和终点，不能直接把它等同于出院后 6 个月模型；当前出处不足以证明页面切点可用于院内分数。
- 方案：先确定需要预测的起点、终点和具体模型版本，逐项核实该模型的变量、权重、分数切点与概率来源；补齐必需输入并分别计算，或在不能验证时暂停输出 6 个月分层/死亡率。同步两页、表格、FAQ、SEO 和导出，避免仅修改标签或阈值。
- 验证：由专科按原始评分卡准备多组独立手算样例，覆盖不同心衰/心梗史及 PCI 状态、各切点和缺失值；两页与对应模型及时间窗逐项对照。
- 依据：[AHA 出院后六个月评分卡](https://professional.heart.org/-/media/PHD-Files-2/Science-News/a/ACC-AHA-Pocket-Guideline-Based-on-2007-Guideline-Revision-Mgmt-of-Patients-Unstable-Angina-NSTEMI.pdf?sc_lang=en#page=14)、[2004 出院后死亡模型](https://pubmed.ncbi.nlm.nih.gov/15187054/)、[Fox 2006 入院后六个月研究](https://pubmed.ncbi.nlm.nih.gov/17032691/)。

GRACE 出院至 6 个月评分卡（Eagle 2004 出院模型 / AHA-ACC 口袋指南）使用另一套变量与权重（含既往心衰、既往心梗、院内 PCI），不能把入院 GRACE 总分换成 6 个月切点；grace-score 与 rater-risk-3 均停止输出 6 个月分层与死亡率，只保留院内终点并注明需另一评分卡。
