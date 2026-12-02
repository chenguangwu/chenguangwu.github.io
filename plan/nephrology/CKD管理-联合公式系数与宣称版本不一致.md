# CKD 管理：联合公式系数与宣称版本不一致

- 路径：`tools/nephrology/manager-1.html`。
- 源码确认：页面称使用 CKD-EPI 2021，联合公式使用系数 135、肌酐指数 -0.219/-0.144，却使用年龄系数 0.996 和女性系数 0.932。与 [NIDDK 2021 肌酐-胱抑素 C 方程](https://www.niddk.nih.gov/research-funding/research-programs/kidney-clinical-research-epidemiology/laboratory/glomerular-filtration-rate-equations/adults)的 0.9961 和 0.963 不符；代码注释又称 2012。填入胱抑素 C 时该联合值用于 G 分期和建议，实际差异可能影响临界分级。
- 建议：由专业人员确定使用的具体版本和人群，逐项核对三个公式及常量、单位、性别系数和适用条件，更新实际公式与页面标注；旧记录需明确版本并重新计算或保留原始结果及版本，避免静默混用。
- 验证：按权威来源独立算男性、女性及肌酐/胱抑素阈值两侧例子，覆盖分期边界、单位换算和历史记录；对照实际页面输出。专业审核待完成。
