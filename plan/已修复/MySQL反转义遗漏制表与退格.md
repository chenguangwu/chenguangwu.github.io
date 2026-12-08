# SQL 反转义：MySQL 控制字符解码不完整

- 受影响工具：`tools/it/sql-escape.html`
- 问题：MySQL 模式反转义处理换行和回车，但未映射 `\t` 和 `\b`；例如包含 `a\tb` 的字面量会输出字母 t 而非制表符，丢失原始数据。依据源码推导，待浏览器复核。
- 解决方案：按明确的 MySQL 版本与 SQL 模式完整处理支持的转义，保留或提示未知序列；覆盖控制字符、双引号及转义往返。
## 修复记录（2026-12-02）

### 原问题
- MySQL 转义侧 switch 只映射 `' " \ \0 n r Z`，反转义侧只映射 `' " \ 0 n r Z`，两侧均漏 `\t`（0x09）与 `\b`（0x08）。

### 修复位点
- `tools/it/sql-escape.html` 转义侧在 `\n/\r` 后补 `case '\t'→'\\t'`、`case '\b'→'\\b'`；反转义侧在 `n/r` 后对称补 `case 't'→'\t'`、`case 'b'→'\b'`。

### 验证证据
- `node scripts/verify_it_calc.js it/sql-escape` **8/8**；TAB/BSP 用例以 `JSON.stringify(output.value)` 把真制表/退格渲染回 `\t`/`\b` 断言。

### 剩余限制
- 未覆盖其他 MySQL 转义序列（如 `\Z` 之外的十六进制 `\xNN`）；本段未重跑构建产物。
