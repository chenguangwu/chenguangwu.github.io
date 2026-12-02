# UUID v5：名称首尾空格被静默删除

- 受影响工具：`tools/it/uuid-v5-generator.html`
- 问题：生成前对每行名称执行 `trim()`，使 `Alice` 与 ` Alice ` 在同一命名空间下得到相同结果；名称中的空格本应参与确定性哈希，无法生成对应原始名称的 UUID。源码已核实，待浏览器与标准实现对照。
- 解决方案：默认保留名称内容，只处理行分隔符；如需去空格则提供明确选项，并说明空名称和空行策略。验证含空格、Unicode 与标准测试向量。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- generate() 不再对名称 trim，仅按换行拆分并跳过完全空白行；名称首尾空格参与 SHA-1 哈希，与 RFC 4122 一致。验证：v5 定向用例通过。

### 验证证据
- scripts/verify_it_calc.js 定向 uuid-generator 25/25、uuid-v5-generator 9/9、uuid-v7-generator 通过；node --check 通过。

### 剩余限制
（原卡未记录，待补）
