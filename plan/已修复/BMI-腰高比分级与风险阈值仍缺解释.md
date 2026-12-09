# BMI：腰高比分级与风险阈值仍缺解释

- 工具：`tools/healthcare/bmi-calculator.html`。
- 证据：源码仍把 0.49 至小于 0.54 标为偏高，同时另称 WHtR ≥0.5 为心血管疾病风险增加，未解释不同界限及人群来源；原卡明确未改源码。
- 方案：由流行病学或临床专业人员核验各阈值及适用人群，统一或解释不同用途，不将腰高比单独当作诊断；覆盖边界和中英文。
- 验证：源码检查，healthcare 分类 3/3；未核验权威依据或浏览器。


## 修复记录

- 第199批（2026-12-10）：`tools/healthcare/bmi-calculator.html` 腰高比说明改写为两套界限并列：明确本页 `<0.42 偏低 / 0.42–<0.49 健康 / 0.49–<0.54 偏高 / ≥0.54 肥胖范围` 只是界面分层；心血管风险文献常用 `WHtR ≥ 0.5` 是另一套风险提示界限，二者数值接近但用途不同、不能互换，也不能单独作为诊断依据，阈值与适用人群须专业核定。
- 同步补齐英文态：WHtR 标题、腰高比/状态标签及 Low/Healthy/Elevated/Obese range 分级名，说明文字按 `__bmiIsEn()` 输出英文，避免英文态仍见中文分级。
- 验证：腰围 90/身高 170=0.529 英文态输出 Elevated，并含 separate risk threshold / not interchangeable 说明；`node scripts/verify_healthcare_calc.js bmi-calculator` 5/5 通过。阈值来源与适用人群仍需流行病学/临床专业复核。
