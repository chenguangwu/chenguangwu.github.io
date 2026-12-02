# AKI 分期：既往透析被当作本次 AKI 启动 RRT

- 路径：`tools/nephrology/jixingshensunshang-kdigo-fenqi.html`。
- 实际运行：Chrome 375px 仅选择“是否已开始肾脏替代治疗”为“是”，结果立即显示 AKI 3 期；页面没有询问开始时间、RRT 是否为本次急性事件启动或是否存在维持性透析。
- 依据：[KDIGO 2012 AKI 分期表](https://kdigo.org/wp-content/uploads/2016/10/KDIGO-2012-AKI-Guideline-English.pdf)将开始 RRT 作为 AKI 严重度标准，不能从页面模糊的“已开始”推断既往治疗属于当前急性事件。维持性透析患者的评估边界应由专科确认。
- 建议：明确该工具适用人群和本次 AKI 背景，将“因本次 AKI 新启动 RRT”“既往维持治疗”“未知”区分；未知或既往治疗不能仅据此断言本次 AKI 3 期。结合其他可用依据和专业判断输出，并修正正文“RRT 指征”与实际分期功能的表述。
- 验证：覆盖本次新启动、既往维持、未开始和未知，以及缺失肌酐的场景；由肾科审校分期与导出用语。
