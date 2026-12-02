# SQL 格式化：关闭完整历史仍自动保存 SQL

## 问题

`tools/it/sql-formatter.html` 的“保存完整 SQL 到本地历史”默认关闭，只控制 `addToHistory()` 使用的旧历史；另一套 `__sql_formatterSnap()` 无条件采集 `input` 的完整 SQL，`formatSql()` 包装器调用 `TBKit.history.record()` 写入本地存储，未检查该复选框。格式化结果摘要也会被保存。页面初始化及后续格式化可能记录包含凭据、业务数据的 SQL，与默认关闭完整历史的提示冲突。静态分析；初始化时序和本地存储实际行为待浏览器复核。

## 解决方案及验证

统一两套历史的保存策略：默认不持久化 SQL 正文或结果，显式同意后才记录，并确保清空覆盖所有相关记录。测试未勾选、勾选后撤销、初始化、格式化与压缩、恢复及清除，检查页面专属本地存储和 CSV；不使用真实敏感数据。
## 修复记录（2026-12-02）

### 原问题
- `__sql_formatterExtras()` 读取 `__sql_formatterSnap()`（含 `input` 完整 SQL）与结果摘要 `__sql_formatterResText()`，随后无条件 `TBKit.history.record(rec)`；该路径由 `formatSql` 包装器在每次格式化后触发，与 `saveSqlHistory` 复选框无关。

### 修复位点
- `__sql_formatterExtras()` 开头读取 `saveSqlHistory` 复选框，未勾选时直接返回——不采集快照、不写 `TBKit.history`、不渲染历史矩阵/趋势。与 `addToHistory()` 的默认不落盘策略对齐。

### 验证证据
- 新增 `SQLGATE` 源码断言（extras 函数段读取 `saveSqlHistory`）。`node scripts/verify_it_calc.js it/sql-formatter` 12/12 通过。

### 剩余限制
- 桩内 `TBKit.history` 持久化不可达；未勾选/勾选后撤销/初始化/压缩/恢复/清除各路径及两套历史清空是否全覆盖，待浏览器复核。旧版本已落盘的记录不会被自动清除，需用户点“清空历史”。
