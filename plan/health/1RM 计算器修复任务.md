# 1RM 计算器修复任务

- 工具页：`tools/health/one-rep-max.html`
- 行业目录：`health`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-06-health-第639批-1RM无效清分级与代码运行器断点两卡归档

# 第639批：1RM 无效输入清分级/训练方案，代码运行器与断点卡归档

## 原问题

- `tools/health/one-rep-max.html` 无效输入分支清空 `levelBadge`、`formulaCompare`、`rmTable`、`percentTable`，但未清 `levelInfo`、`programTable`；先算有效值再输入 2.9 次，仍显示上次分级说明与按旧 1RM 的建议重量。
- 代码运行器已对 `Promise.reject(null)` 输出「null」而非「(undefined)」，`undefined` 单独保留；原反例已消除。
- 响应式断点生成器 `max-width` 的注释与预览均已写 `≤ w px`，原「< 640px」边界错误已消除。

## 修复位点

- `tools/one-rep-max` 实际路径 `tools/health/one-rep-max.html`：无效分支新增清空 `#levelInfo` 与 `#programTable`，再返回。
- 归档 2 张陈旧卡：代码运行器 Promise 拒绝展示、响应式断点注释方向。

## 验证证据

- `python3 _build.py` 成功。
- `node scripts/verify_health_calc.js` → 126/126。
- 英文探针：health 40 页 0 残留。

## 构建与门禁

已重跑 `_build.py`；全量门禁最近一次 281/281 全绿（第636批后）；本批相关 verify 全绿。

## 剩余限制

- 1RM 公式与体重区间仍沿用既有配置，未改运动科学口径。

---
