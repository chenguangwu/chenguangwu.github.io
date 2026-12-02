# eGFR 计算：正文男性算例与实际公式不符

- 路径：`tools/nephrology/calc-1.html`。
- 源码及公式计算确认：深度解析写男性 60 岁、肌酐 133 μmol/L 得约 50.7；按页面 2021 CKD-EPI 函数和 133/88.4 换算，结果约 52.8 mL/min/1.73m²。文中把 133 近似为 1.5 mg/dL 即使代入亦不能得到 50.7。女性例按代码约 53.5，相符。
- 建议：由专业人员核对公式版本、输入精度与计算结果，统一实际函数、正文算例、单位及展示精度；必要时注明示例仅演示 G 类别而非确诊慢性病。同步核查结构化 FAQ 和英文、繁体文本。
- 验证：用页面真实输入重算所有示例，独立按公布的公式核算，断言数值与文字的舍入误差在说明范围内；覆盖不同性别与单位。浏览器算例及专业审核待补充。

## 修复记录（2026-12-03）

### 原问题
- 深度解析写男性 60 岁、肌酐 133 μmol/L 得约 50.7；按页面 2021 CKD-EPI 函数与 133/88.4 换算（≈1.50 mg/dL），实算 eGFR≈52.8 mL/min/1.73m²；正文把 133 近似为 1.5 mg/dL 亦不能得到 50.7。女性例 53.5 相符，未动。

### 修复位点
- 权威数据源 `i18n/tools/content_deepdive.json`（nephrology/calc-1 examples[0]，indent=1）：男性算例 body 改为「Scr 133µmol/L≈1.50mg/dL：按 CKD-EPI 2021 计算 eGFR≈52.8 mL/min/1.73m²→G3a 期。」；第三层英文字典 `i18n/tools/en/nephrology/calc-1.json` pop 旧 50.7 键、加入 52.8 新键译文。HTML 内 dd-ex-body 由构建从数据源注入，直接改 HTML 会被还原，故只改数据源。

### 验证证据
- node 实算复核：男性 60 岁 Scr 133 µmol/L（1.5045 mg/dL）CKD-EPI 2021 eGFR=52.8；`python3 _build.py` 重建后 `grep 52.8 tools/nephrology/calc-1.html` 命中第 467 行，旧 50.7 已无残留；`node scripts/verify_nephrology_calc.js` 60/60 通过。

### 剩余限制
- 示例仅演示 G 类别；单次测量不能确诊 CKD 的措辞问题见同目录待裁断卡；公式版本（2021 CKD-EPI）选型待专业复核。

