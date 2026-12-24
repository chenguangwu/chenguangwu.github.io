# MySQL 命令速查修复任务

- 工具页：`tools/it/mysql-cheatsheet.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：MySQL速查-介绍承诺的事务和JOIN条目缺失

# MySQL 命令速查：介绍承诺的事务与 JOIN 条目缺失

## 问题

页面描述、SEO 文案和用途说明宣称可查 JOIN、索引、事务语句，但命令数据中没有独立的 JOIN、START TRANSACTION、COMMIT、ROLLBACK 或 CREATE INDEX 条目。搜索 `JOIN` 或 `COMMIT` 时无法获得相应速查结果；正文中虽有一个 JOIN 算例，也无法从命令筛选中找到。用户按搜索摘要进入后缺少预期内容。

## 解决方案

补充 JOIN 类型、索引创建查看及事务开始、提交、回滚的简短例子，并注明存储引擎、DDL 隐式提交等适用条件及版本差异；确保命令搜索可检索中英文关键词。同步核对 SEO、正文和实际收录范围，避免夸大覆盖。

## 受影响工具路径

- `tools/it/mysql-cheatsheet.html`（`COMMANDS`、介绍与 SEO 文案）
## 修复记录（2026-12-02）

### 原问题
- `COMMANDS` 数组无独立 JOIN/事务/索引条目，搜索 `JOIN`、`COMMIT`、`CREATE INDEX` 零命中，与介绍/SEO 承诺不符。

### 修复位点
- `tools/it/mysql-cheatsheet.html` `COMMANDS` 末尾（`REPLACE INTO` 之后）追加 6 条：`JOIN`（查询，INNER/LEFT/RIGHT/LEFT OUTER）、`START TRANSACTION`（事务，备注 BEGIN/BEGIN WORK 与隔离级别）、`COMMIT`（事务，备注 DDL 隐式提交不可回滚）、`ROLLBACK`（事务，SAVEPOINT）、`CREATE INDEX`（索引，备注 IF NOT EXISTS 仅 8.0.29+）、`SHOW INDEX`（索引）。

### 验证证据
- `node scripts/verify_it_calc.js it/mysql-cheatsheet` **5/5**；探针 `MYSQLTX OK` 断言 6 个命令均在 `COMMANDS` 中。另修正既有 B 类零用例：新增分类后「UPSERT」与「共 0 项」不再相邻，expect 拆为两个独立片段。

### 剩余限制
- 条目备注为简短速查，未展开各隔离级别行为；本段未重跑构建产物。

---

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/mysql-cheatsheet` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
