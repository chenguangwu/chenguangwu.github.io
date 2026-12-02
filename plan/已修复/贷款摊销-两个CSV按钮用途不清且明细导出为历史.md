# 贷款摊销：两个 CSV 按钮的内容与名称不一致

受影响工具：`tools/finance/loan-amortization.html`

问题：工具同时提供“导出明细 CSV”和“导出CSV”。前者导出历史记录表而不是逐期还款计划；后者才导出当前计划。两个相似入口难以分辨，用户可能选择前者后拿到截取的历史摘要而非预期明细。

解决方案：将当前月度还款计划和历史记录分别命名，并分别导出对应完整数据；清晰标识是否为提前还款后方案，空或无效结果时禁止导出。验证两种导出的字段、行数及金额与当前展示一致，中英文名称同步。

证据范围：静态代码分析，下载文件待浏览器实测。

## 修复记录（2026-12-02）

### 修复位点
- `tools/finance/loan-amortization.html` 两个导出入口按语义改名：`__loan_amortizationExport()`（扩展历史快照表）改名「导出历史摘要 CSV」；`exportCSV()`（导当前 `scheduleData` 逐期计划）改名「导出还款明细 CSV」。第三层字典 `i18n/tools/en/finance/loan-amortization.json` 同步两条英文标签。

### 验证证据
- `node scripts/verify_finance_calc.js loan-amortization` → **26/26 全绿**；`exportCSV()` 在 `scheduleData` 为空时仍拦截并提示空导出。

### 剩余限制
- 历史摘要导出仍为扩展历史快照（最多前 12 项）；逐期本金/利息/余额以还款明细 CSV 为准。
