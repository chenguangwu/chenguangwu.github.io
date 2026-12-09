# BMI：极端输入仍生成负理想体重

- 工具：`tools/healthcare/bmi-calculator.html`。
- 证据：`calc()` 仅检查输入非零且有限，`calcIdealWeight()` 没有适用范围或正值校验。Node 运行身高 1 cm、男性，Devine 返回 -87.1 kg、Hamwi -112.9 kg；原记录注明范围与负值边界未修。
- 方案：由专业人员核定输入与公式适用范围，异常时提示检查单位并清除不适用结论；历史使用同一校验。
- 验证：Node 运行实际函数，healthcare 分类 3/3；未核验临床范围或浏览器。


## 修复记录

- 第204批（2026-12-10）：`tools/healthcare/bmi-calculator.html` 的 `calcIdealWeight(hCm)` 增加成人身高适用范围 100–250 cm（含非有限值）校验；超出范围返回 null，`updateIdealWeight()` 清空并显示「身高 X cm 不在本页成人理想体重公式适用范围（100–250 cm），请检查单位是否误填为米，或改用 BMI/腰高比；已清除不适用的理想体重结论」，不再输出 Devine/Hamwi 负值。
- 公式框补充「上述成人公式本页仅对身高 100–250 cm 计算，超出范围不输出理想体重，避免负值/外推误导」；中文/英文提示按 `__bmiIsEn()` 输出。
- 验证：身高 1 cm、体重 70 kg 时理想体重区无 Devine/−87.1，显示 100–250 cm 与已清除提示；`node scripts/verify_healthcare_calc.js bmi-calculator` 6/6 通过。理想体重公式的临床适用范围仍需专业核定。
