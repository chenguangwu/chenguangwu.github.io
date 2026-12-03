# 阿司匹林一级预防：出血风险因素仍输出 C 级建议

- 路径：`tools/cardiology/aspirin-prevention.html`
- 状态：Chrome 375px 实测，年龄 50、ASCVD 12%、勾选既往出血史，仍显示“谨慎个体化(C级)”；源码对 40–49 岁同样因素则不推荐常规使用。工具用因素数量判高中低，未勾选默认为低风险，也未核查是否已有心血管病。
- 依据：[USPSTF 2022 原文](https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/aspirin-to-prevent-cardiovascular-disease-preventive-medication)明确其建议适用于无已知 CVD 且无出血风险增加的成人。工具不能把特定年龄分支的出血危险因素直接纳入该 C 级适用人群。
- 建议：先明确一级预防、年龄、已知 CVD、出血风险及关键用药状态；将未知与否定分开，不以未勾选推断低风险。超出指南适用范围时显示不适用和专科评估，不自动给原指南等级；核查 <40 岁标“I级”是否有原文依据，并纠正所有相关表格和 FAQ。具体措施交专业人员审定。
- 验证：覆盖 39/40、49/50、59/60 岁、出血史、抗凝药、未知状态及既往 CVD；逐条与指南范围对照，中英繁体和导出一致。
