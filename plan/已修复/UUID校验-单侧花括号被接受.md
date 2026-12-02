# UUID 校验接受单侧花括号

- 受影响工具路径：`tools/it/uuid-generator.html`
- 问题：校验分别移除首尾花括号，导致仅有左括号或仅有右括号的 UUID 也被接受，解析和 v5 命名空间输入都会受到影响。
- 解决方案：仅接受无括号或左右成对包裹的格式，通过校验后再规范化；验证单侧、多重括号及合法格式。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- stripBraces() 仅接受无括号或左右成对花括号，单侧括号返回 null；isValidUuid/normalizeUuid 共用。探针 BR NNY。

### 验证证据
- scripts/verify_it_calc.js 定向 uuid-generator 25/25、uuid-v5-generator 9/9、uuid-v7-generator 通过；node --check 通过。

### 剩余限制
（原卡未记录，待补）
