# BMI：极端输入仍生成负理想体重

- 工具：`tools/healthcare/bmi-calculator.html`。
- 证据：`calc()` 仅检查输入非零且有限，`calcIdealWeight()` 没有适用范围或正值校验。Node 运行身高 1 cm、男性，Devine 返回 -87.1 kg、Hamwi -112.9 kg；原记录注明范围与负值边界未修。
- 方案：由专业人员核定输入与公式适用范围，异常时提示检查单位并清除不适用结论；历史使用同一校验。
- 验证：Node 运行实际函数，healthcare 分类 3/3；未核验临床范围或浏览器。
