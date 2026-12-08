# SQL 格式化：关闭完整历史仍自动保存 SQL

## 本轮复核：失败（源码核验）

- 未勾选时新写入已被两处开关阻止；但勾选后会分别写 `sql_formatter_history` 与共享 `tbk_hist_/tools/it/sql-formatter.html`。页面“清空历史”只删除前者，共享历史清空仅联动 `tb_history_` 前缀旧键，也不会删除前者，因此任一清空入口都可能留下另一份完整 SQL。
- `__sql_formatterExport()` 在无明细表时无论开关状态调用 `__sql_formatterRender()`，从共享历史重建表；撤销勾选或清除页面历史后，旧 SQL 仍可能在明细/导出中出现。本轮未模拟存储和导出交互。
- 建议将两套历史的清空入口统一清理本页两个键及对应明细/图表，撤销同意后的显示和导出策略明确且一致；验证开启、撤销、两个清空入口、刷新、回填与 CSV。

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


### 本轮处置（r20a 第33批）
- 改动：`__sql_formatterExport()` 在未勾选「保存完整 SQL」时直接提示并返回，不从共享历史重建明细或导出旧 SQL；`clearHistory()` 在删除面板历史键后一并调用 `TBKit.history.clear()`，清理另一套共享记录。extras 采集/记录既有开关门禁（未勾选直接返回）保持不变。
- 证据：`node scripts/verify_it_calc.js sql-formatter` 15/15；探针 SQLHIST 断言导出门禁与共享历史清理在位。
- 残留：桩内持久化不可达；勾选后撤销、初始化/压缩/恢复路径与两套历史清空的浏览器联动未实测；旧版本已落盘记录不会自动清除。
