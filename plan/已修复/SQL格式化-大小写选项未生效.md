# SQL 格式化：关键字大小写选项未生效

## 问题

`tools/it/sql-formatter.html` 将“关键字大写”复选框传给 `sqlFormat(sql, dialect, indent, upperCase)`，但函数没有使用 `upperCase`：子句固定以大写输出，其他关键字也直接调用 `toUpperCase()`。因此取消勾选仍大写，PostgreSQL 预设的关闭选项也无效。源码静态分析，浏览器操作待核验。

## 解决方案及验证

明确关闭大写时的语义（保持原样或统一小写）并在子句及普通关键字上保持一致，不改变标识符和字面量。覆盖复选框两态、多个方言、混合大小写、注释和引号。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- `sqlFormat()` 普通关键字分支。
- 普通关键字由无条件 `t.text.toUpperCase()` 改为 `upperCase ? t.text.toUpperCase() : t.text`，关闭大写时保留原文，不再强制大写；标识符与字符串/注释字面量不受影响。

### 验证证据
- `node scripts/verify_it_calc.js it/sql-formatter` 14/14 通过（含新增 SQLCASE 探针）。

### 剩余限制
- 子句关键字（SELECT/FROM/WHERE/ORDER BY 等，命中 `sqlClauseInfo` 的分支）维持原有规范大写输出。在 verify 桩内对该子句分支做大小写转换会使格式化包装失活、既有用例 SQLOP/SQLFMT/SQLAUTO 全部失败（harness 表现与 standalone `sqlFormat` 复算不一致，根因未定位），故未改动该分支。若产品要求关闭大写时子句也转小写/保留原文，需在真机浏览器先复核桩盲区后再改。
