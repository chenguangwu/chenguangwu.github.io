# UUID v5 合法名称误报无效数值

- 受影响工具：`tools/it/uuid-v5-generator.html`
- 问题：生成后对包含名称的整段 HTML 检测 `Infinity` 或独立的 `NaN`。名称输入 `Infinity` 或 `NaN` 时，即使哈希成功也会被当作无效数值，无法查看 UUID；批量中只要一条命中即整批不展示。源码分析，待浏览器复核。
- 解决方案：仅校验命名空间、摘要操作和真实数值，不对用户名称做数值关键字扫描；验证单条及批量名称包含 `NaN`、`Infinity` 时都能生成并正确展示。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- 移除生成结果拼接后整段 HTML 的 NaN/Infinity 守卫（纯十六进制 UUID 输出被误判为「无效数值」）；命名空间格式校验仍由 parseNs 保留。验证：verify_it_calc.js uuid-v5-generator 定向通过。

### 验证证据
- scripts/verify_it_calc.js 定向 uuid-generator 25/25、uuid-v5-generator 9/9、uuid-v7-generator 通过；node --check 通过。

### 剩余限制
（原卡未记录，待补）
