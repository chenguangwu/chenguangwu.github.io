# 高级 Slug 生成器修复任务

- 工具页：`tools/it/slug-generator-advanced.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-06-复核归档-高级Slug追加随机ID超过最大长度

# 高级 Slug 追加随机 ID 超过最大长度

## 问题

工具先按最大长度截断，再追加分隔符和 6 位随机 ID，因此开启追加选项后会超过设定限制。例如最大长度 5、输入 hello 时结果长度为 12。

## 解决方案

截断前预留后缀长度；当限制不足以容纳后缀时提供清楚的提示或明确策略。验证边界长度、不同分隔符、批量结果及关闭 ID 的情况。

## 受影响工具路径

- `tools/it/slug-generator-advanced.html`
## 修复记录（2026-12-02 复核批）

### 原问题
（原卡未记录，待补）

### 修复位点
- slugify 追加随机 ID 时先预留「分隔符 + 6 位 ID」长度，截断主体到 maxLen-reserved，再拼后缀；总长不再超过最大长度。verify 新增 SLUGLEN 探针：maxLen=5、追加 ID，断言产物长度 ≤5；slug-generator-advanced 定向 7/7 通过。

### 验证证据
（原卡未记录，待补）

### 剩余限制
（原卡未记录，待补）

## 再次复核失败（静态证据）

`tools/it/slug-generator-advanced.html:310-321` 在追加 ID 且最大长度为 5 时计算 `reserved=7`、`cap=0`，但只有 `cap>0` 才截断主体，随后仍追加分隔符和 6 位 ID。输入 `hello`、分隔符 `-` 的输出长度因此为 12，超过 5，直接违反本卡“总长不再超过最大长度”的修复承诺。以上为静态推导，未运行页面。

## 主线变更复核（3074036365）

当前 `tools/it/slug-generator-advanced.html:310-326,339-345` 在最大长度不足以容纳完整后缀时截短后缀并提示；长度足够时预留后缀空间。因此上方 `hello`、最大长度 5 的超长反例不再适用。以上仅为静态核对，未运行页面；原卡与历史证据保留。

## 2026-12-06 源码复核归档
- 2026-12-06 复核：最大长度不足时截短后缀并提示，长度足够时预留后缀空间，输出不再超限。
- 本条按 MASTER 规则从 `plan/复核失败/` 移回 `plan/已修复/`，待独立复核。

---

## 复核重做记录（2026-12-24，分片1 独立核实）

- 核实对象：`tools/it/slug-generator-advanced.html` 的 `slugify()`（313-331 行）。
- 现状：追加随机 ID 前按 `reserved = sep.length + 6` 预留长度并截断主体（314-319 行）；`maxLen>0 && reserved>=maxLen` 时（如 maxLen=5）返回 `(sep+id).slice(0,maxLen)` 并标记 `__MAXLEN__` 给出可见警告，结果不再超过 maxLen。
- 验证：`node scripts/verify_it_calc.js it/slug-generator-advanced` → 7/7；源码静态核对 maxLen=3/5 分支。
