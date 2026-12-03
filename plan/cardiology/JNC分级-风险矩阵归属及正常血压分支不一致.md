# JNC 风险矩阵归属及正常血压分支不一致

- 路径：`tools/cardiology/hypertension-jnc.html`。证据等级：源码确认；Chrome 375px 复现正常血压合并卒中仍显示“血压正常”作为风险分层。指南矩阵归属待专科核验。
- 页面称风险矩阵“严格按 JNC-7”，且公式和表格说正常/前期合并靶器官损害或临床情况为高危；实际 `grade===0` 无条件将风险设为“血压正常”、`average`，不看这些勾选，随访也走平均风险。JNC-7 官方资料明确成人血压分级和危险因素评估，但目前未找到该低/中/高/很高矩阵的 JNC-7 原始出处，不能据此断言矩阵归属正确。
- 方案：先逐条查证矩阵及适用人群、终点和原始出处，不能证实则删除“严格按 JNC-7”的归属或改为清楚标注经验证的来源；把血压分类与心血管风险分开呈现，正常血压合并既往事件不得静默归为平均风险，未建立可靠模型时只列已勾选因素而不作风险分层。同步正文、表格、算法和随访逻辑。
- 验证：交叉测试正常/前期/1级/2级各自无危险因素、多个危险因素、靶器官损害和既往卒中；逐项对照经专科认可的原始表和三种语言。
- 依据：[NHLBI JNC-7 原报告与资料](https://www.nhlbi.nih.gov/health-topics/seventh-report-of-joint-national-committee-on-prevention-detection-evaluation-and-treatment-high-blood-pressure)、[JNC-7 成人血压分类](https://www.ncbi.nlm.nih.gov/books/NBK9633/)。
