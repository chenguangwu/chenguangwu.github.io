# SQL 格式化：MySQL 减负数误识别为注释

- 受影响工具路径：`tools/it/sql-formatter.html`

## 问题描述

MySQL 方言的分词器将所有 `--` 识别为行注释，而 MySQL 要求第二个横线后紧跟空白或控制字符。例如 `SELECT 1--1 FROM t` 中的 `--1 FROM t` 实际是减负数表达式及后续语句，却被当作注释整体跳过格式化和校验。依据源码分析，具体输出及其他语法影响还需运行验证。

## 解决方案

按方言识别行注释，MySQL 仅在符合其空白或控制字符规则时识别 `--`；分别验证减负数、真实注释及其他方言，并检查格式化与压缩后语义保持一致。参考 [MySQL 注释语法](https://dev.mysql.com/doc/refman/8.4/en/ansi-diff-comments.html)。
## 修复记录（2026-12-02）

### 原问题
- `sqlTokenize()` 把 `c==='-'&&sql[i+1]==='-'` 与 MySQL `#` 合并为同一注释分支，对任意后续字符都按到行尾注释吞掉。

### 修复位点
- 拆分 `--` 与 `#` 两条分支。MySQL 方言下 `--` 仅当 `sql[i+2]` 为 `undefined`（行尾）或 `/\s/` 空白/控制字符时才识别为行注释；否则两个 `-` 落入逐字符/标点分支，表达式 `1--1` 不再被吞。其他方言保持 SQL 标准行为：`--` 到行尾为注释。`#` 仍仅 MySQL 识别。

### 验证证据
- 既有 9 例保持通过；新增 `SQLDASH` 探针——`SELECT 1--1 FROM t`（mysql）不存在以 `--1` 开头的 comment 词元，而 `SELECT 1 -- note`（mysql）仍保留 `-- note` 注释。`node scripts/verify_it_calc.js it/sql-formatter` 12/12 通过。

### 剩余限制
- 桩内无真实格式化渲染；减负数表达式在格式化/压缩后的最终排版与其他方言（PG/SQLite/SQLServer）表现待浏览器复核。
