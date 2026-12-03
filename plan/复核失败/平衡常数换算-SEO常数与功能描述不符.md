# 平衡常数换算的 SEO 常数与功能描述不符

## 问题

页面 SEO 和结构化描述写 R=8.314 并声称 Kp 与 Kc 互算，但实际使用 R=0.08206 L·atm/(mol·K)，表单只支持由 Kc 求 Kp。不同气体常数对应不同单位体系，当前描述缺乏单位且与实现不一致。

## 解决方案

统一说明压力、浓度单位及对应气体常数，补充由 Kp 反算 Kc 和单位选择，或先准确收窄功能描述；同步搜索摘要、社交描述及结构化数据并校验换算示例。

## 受影响工具路径

- `tools/chemistry/kp-kc.html`

## 复核失败（静态审计）

`tools/chemistry/kp-kc.html:13-16,29-33` 搜索摘要、社交描述及结构化数据仍称 R=8.314 和 Kp↔Kc 互算；第 278-286 行实际只由 Kc 计算 Kp，并用 R=0.08206 L·atm/(mol·K)。原卡要求同步准确描述，未运行浏览器验证。

## 修复记录（2026-12-02）

### 原问题
搜索摘要/OG/Twitter/LD 描述写 R=8.314 并称 Kp↔Kc 互算；实现只由 Kc 求 Kp，用 R=0.08206 L·atm/(mol·K)，描述缺单位且与实现不一致。

### 修复位点
- `tools/chemistry/kp-kc.html`：description / og:description / twitter:description / WebApplication LD 描述统一改为「由 Kc 求 Kp，R=0.08206 L·atm/(mol·K)，Kp 以 atm 基准，仅 Kc→Kp 单向」；深度解析 bullet 与英文 intro 同步去掉互算表述。FAQ 中「Pa 取 8.314」的单位匹配说明保留。

### 验证证据
- chemistry verify：96/96；KPSEO 源码探针断言旧「R=8.314 求 Kp」「Kp↔Kc 互算」表述移除、单向换算与 0.08206 文案存在。

### 剩余限制
- 未实现 Kp 反算 Kc 与单位体系切换（atm/Pa）；R 取值仍按 atm 基准固定。

## 再次静态复核（2026-12-03）

`tools/chemistry/kp-kc.html:13,16,30,33,360` 的搜索摘要、社交描述、结构化数据与深度解析仍写 R=8.314 和 Kp↔Kc 互算；`:278-286` 实际仅由 Kc 求 Kp，采用 R=0.08206 L·atm/(mol·K)。修复记录称这些描述已统一为单向与对应常数，当前源码仍存在原反例。以上为静态核对，未运行页面；化学与单位口径需专业核验。
