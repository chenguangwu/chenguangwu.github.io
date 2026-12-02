# SQL 格式化：拆散方言的多字符运算符

- 受影响工具：`tools/it/sql-formatter.html`。
- 问题与证据：`sqlTokenize()` 的多字符运算符表未包含 PostgreSQL `@>`、MySQL `:=`，后续格式化与压缩对分离的标点插入空格。执行当前页面函数时，PostgreSQL 输入 `SELECT '{"a":1}'::jsonb @> '{"a":1}'::jsonb` 中的 `@>` 变为 `@ >`，MySQL 输入 `SELECT @x:=1` 中的 `:=` 变为 `: =`，可能使 SQL 无效或改变含义。以上为页面函数的 Node 执行结果，浏览器操作及数据库执行尚未验证。PostgreSQL 的 JSON 包含运算符见 [PostgreSQL 官方文档](https://www.postgresql.org/docs/current/functions-json.html)；MySQL 用户变量赋值语法见 [MySQL 官方文档](https://dev.mysql.com/doc/refman/8.4/en/user-variables.html)，其中 SELECT 内赋值仅为兼容旧版，未来可能移除。
- 建议方案：在识别字符串、带引号标识符和注释之后，按所选方言以最长匹配将完整运算符作为单个词法单元；格式化与压缩共用该词法结果，确保不能拆开运算符或意外将相邻独立符号合并。检查项目支持方言的运算符集合，对暂不能安全识别的语法保留原文并给出明确提示，不要输出看似成功的损坏结果。
- 建议验证：分别选择 PostgreSQL 和 MySQL，执行格式化及压缩，核对上述输入中运算符保持完整；补测 PostgreSQL `<@`、`?|`、`?&`，以及字符串、标识符和注释内包含同样字符的情况；验证连续运算符及相邻空白不会引入新的语义变化。可使用隔离数据库对有效示例验证执行结果，勿使用真实业务 SQL。

---

## 归档说明（2026-12-03，p14 常规桶）

**状态：待专业裁断，未改源码**

- 受影响工具：`tools/it/sql-formatter.html`
- 待裁断事项：多字符运算符表缺 `@>`、`:=`，被插入空格拆散。方言运算符集合应最长匹配；需结合 PostgreSQL/MySQL 官方语法核验。
- 处置说明：本批未改源码；`node scripts/verify_it_calc.js` 基线 2884/2922 保持。
