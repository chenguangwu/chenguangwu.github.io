# 24 小时尿蛋白：FAQ 固定系数换算 UPCR 缺少条件

- 路径：`tools/nephrology/proteinuria-24h.html`。
- 源码确认：FAQ 写“UPCR≈0.7×24h g/24h，可作筛查替代”，未给 UPCR 单位、计算前提或来源；页面实际未计算 UPCR。
- 对照：[KDIGO 2024 CKD 指南](https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf) 说明 ACR/PCR 受肌酐排泄差异影响；[TUNARI 前瞻性研究](https://pubmed.ncbi.nlm.nih.gov/39574066/) 显示较高蛋白尿水平下一致性下降。不能据此支持统一的 0.7 换算系数。
- 建议方案：删除无来源固定换算，解释 UPCR 是尿蛋白与肌酐的比值，不能在缺少肌酐排泄信息时由 24 小时总量可靠直接换算；需列明单位、样本条件、局限和适用场景。同步核查可见 FAQ、结构化 FAQ、翻译与搜索摘要，交肾科审核。
- 验证：检查三种语言的页面和 FAQ JSON-LD，不再宣称固定可互换；以不同肌酐排泄量、肾病范围和不完整留尿场景进行专业核对。
