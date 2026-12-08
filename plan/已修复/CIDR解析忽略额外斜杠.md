# CIDR 解析忽略额外斜杠

## 问题
解析 CIDR 时只取斜杠分割的前两段，`192.168.1.1/24/garbage` 被按合法的 `/24` 计算，掩盖输入错误。

## 解决方案
严格匹配完整 CIDR 字符串，拒绝额外分隔符及内容；验证正常前缀、非法后缀和多个斜杠。

## 受影响工具路径
- `tools/it/ip-calculator.html`
## 修复记录（2026-12-02）

### 原问题
- `parseCidr()` 用 `input.split('/')` 解构 `[ip, p]`，第三段及之后被静默丢弃；`192.168.1.1/24/garbage` 被当作 `/24` 合法计算。

### 修复位点
- `tools/it/ip-calculator.html` `parseCidr()`：要求 `split('/')` 结果恰好两段，否则返回 `null` → `calculateV4()` 走 `showInvalidV4()`；前缀仍按 1–2 位纯数字校验。批量 `batchCalc()` 正则本就首尾锚定，未受影响。

### 验证证据
- `scripts/verify_it_calc.js` 新增 `it/ip-calculator` 用例：注入 `192.168.1.1/24/garbage`，断言输出「无效的 IP 或前缀」；ip-calculator 套件 12/12 通过。

### 剩余限制
- 未在浏览器实测多斜杠、空前缀等组合的页面呈现；解析口径与既有 N71 非法字符拒绝规则一致。
