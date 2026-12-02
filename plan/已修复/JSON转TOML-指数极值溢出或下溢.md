# JSON 转 TOML：指数极值溢出或下溢

- 受影响工具：`tools/it/json-to-toml.html`
- 问题：合法 JSON 数值 `1e400` 经 JavaScript 解析后溢出为 Infinity，随后直接写入 `Infinity`，既改变数据，也不符合 TOML 的非有限值字面量；`1e-400` 则下溢为零。依据源码和数值行为推导，待浏览器及标准解析器复核。
- 解决方案：保留原始数字词法，按 TOML 可表示范围校验；无法无损转换时明确报错，覆盖正负溢出、下溢和正常指数值。
## 修复记录（2026-12-02）

### 原问题
- 1e400 溢出为 Infinity 直接写入 TOML、1e-400 下溢为零，不符合 TOML 非有限值字面量且改变数据。

### 修复位点
- `tools/it/json-to-toml.html` 新增 `__tomlRiskyNumbers(raw)` 与 `__tomlCheckRaw` 统一风险数值预检；非有限 / 下溢归零数值命中即报错拒绝出结果。

### 验证证据
- 探针 `TOMLRISK`；`it/json-to-toml` 套件 19/19 通过。

### 剩余限制
- 极值大数无损词法保留未实现，当前拒绝输出；标准 TOML 解析器回读待复核。
