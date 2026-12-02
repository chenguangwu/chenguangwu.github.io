# CKD 管理：G3a/A2 正文示例风险与热图矛盾

- 路径：`tools/nephrology/manager-1.html`。
- 源码和浏览器函数核验：正文“eGFR 45 + ACR 30”写 G3a/A2 为中风险及年度随访；页面 `getRiskLevel('G3a','A2')` 返回高风险。正文不提供计算 eGFR 所需的肌酐、年龄、性别，却称“CKD-EPI 2021 得 G3a”。
- 建议：核对 [KDIGO 2024 风险热图](https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf)及随访场景，统一算例、图表和动态结果；示例若直接给 eGFR，表述为按给定 eGFR 分类，不称由公式计算。随访频率交专业审校并说明个体差异。
- 验证：逐个核对全部 G/A 组合、边界值及示例的风险描述，检查中文、繁体、英文、结构化 FAQ 和动态输出一致。
