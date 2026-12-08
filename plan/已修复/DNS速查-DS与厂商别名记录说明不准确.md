# DNS 速查：DS 记录与厂商别名记录说明不准确

## 问题

DS 记录被描述成“父域对子域 KSK 的签名”，实际 DS 只保存子域 DNSKEY 的摘要、算法和密钥标识等字段；父区对 DS 记录集另行用 RRSIG 签名，两者被混在一起。ALIAS/ANAME 也被当作普通记录类型并给出区文件示例，而它们是服务商提供的别名展平功能，并非标准资源记录；ANAME 示例还把两个空格分隔的目标写成同一记录。

## 解决方案

按 DNS 协议更正 DS 的用途和信任链说明；将 ALIAS、ANAME 标注为服务商专有功能，说明标准 CNAME 不能放在顶点；移除非标准区文件示例，避免照搬。核对 DS、ALIAS、ANAME 三类条目。

## 受影响的工具路径

- `tools/finance/dns-record-info.html`
## 修复记录（2026-12-02）

### 原问题
- DS 被描述为「父域对子域 KSK 的签名」，实际 DS 承载子域 DNSKEY 摘要/算法/密钥标识等字段，父区对 DS 记录集另行 RRSIG 签名，两者混同；ALIAS/ANAME 被列为普通记录类型并给区文件示例，实为服务商别名展平功能；ANAME 示例含两个空格分隔目标。

### 修复位点
- `tools/finance/dns-record-info.html` DS 描述改为「父区记录子域 DNSKEY 摘要（密钥标识/算法/公钥哈希），验证 DNSKEY 并建立信任链；父区对 DS 记录集另行 RRSIG 签名，DS 本身不是对子域 KSK 的签名」；ALIAS/ANAME 标注服务商专有、非标准 RR、不可跨服务商照搬，示例修正为单目标并注明非标准；第三层字典 `i18n/tools/en/finance/dns-record-info.json` 同步。

### 验证证据
- DS/ALIAS/ANAME 条目展示文案与实现一致；零结果筛选用例不回归；本批 finance verify 920/920 全绿。

### 剩余限制
- 具体 RFC 条款编号与各厂商别名支持情况未逐条核验；ALIAS/ANAME 各服务商实现差异与优先级规则未展开。
