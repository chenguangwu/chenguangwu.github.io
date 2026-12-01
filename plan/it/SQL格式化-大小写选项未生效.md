# SQL 格式化：关键字大小写选项未生效

## 问题

`tools/it/sql-formatter.html` 将“关键字大写”复选框传给 `sqlFormat(sql, dialect, indent, upperCase)`，但函数没有使用 `upperCase`：子句固定以大写输出，其他关键字也直接调用 `toUpperCase()`。因此取消勾选仍大写，PostgreSQL 预设的关闭选项也无效。源码静态分析，浏览器操作待核验。

## 解决方案及验证

明确关闭大写时的语义（保持原样或统一小写）并在子句及普通关键字上保持一致，不改变标识符和字面量。覆盖复选框两态、多个方言、混合大小写、注释和引号。
