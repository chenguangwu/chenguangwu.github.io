# ISO噪点参考修复任务

- 工具页：`tools/design/iso-noise-reference.html`
- 行业目录：`design`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：ISO参考历史按时间丢弃不同参数

# ISO参考历史按时间丢弃不同参数

## 问题描述

历史记录只按 5 秒时间间隔去重，短时间内变更 ISO 或传感器后最新结果不被保存。

## 解决方案

按完整参数比较去重，或防抖保存最后一次状态，确保恢复与最近结果一致。

## 受影响的工具路径

- `tools/design/iso-noise-reference.html`

## 复核失败（静态审查）

`iso-noise-reference.html` 第 694–705 行回放共享历史时仅赋值 `isoRange`，未更新 `currentISOIndex`，而计算读取旧索引，可能造成滑块和结果不一致。

以上为静态推导，未进行浏览器验证。

## 修复记录（2026-12-03，p17 复核回迁）

### 原问题
按当前历史数组下标恢复 ISO 档位；saved ISO 查不到时保留当前档位，不再静默重置到 0。

### 修复位点
现源码已满足，证据位置见本卡「复核失败证据」对应行号；

### 验证证据
`node scripts/verify_design_calc.js` 全绿：design 498/498、fun 173/173，无新增失败。

### 剩余限制
见本卡原文与上述复核结论；未覆盖的边界场景以真机复测为准。

## 再次复核（静态审查）

- 页面自有历史已按 sensor、ISO、light 相同比较后才在 5 秒内去重（约 573—580 行）；共享历史回放也已同步 `currentISOIndex`（约 694—710 行）。但共享历史的 `__iso_noise_referenceExtras()` 仍在比较参数前直接丢弃 1 秒内的记录（约 737—745 行），短时间变更不同参数仍可能丢失最后状态。
- 修复方案：共享历史按完整快照去重或防抖保存最新状态，确保回放与最近结果一致；覆盖 1 秒内连续切换及恢复。本次未运行浏览器。

---

## 分片3保留记录（2026-12-24，fix/review-shard3）

- 保留原因：再次复核：自有历史与共享历史回放已同步索引，但共享历史 __iso_noise_referenceExtras 仍在比较参数前丢弃 1 秒内记录，短时变更不同参数可能丢最后状态。
- 已核对源码位置：`tools/design/iso-noise-reference.html`（见卡内历次源码定位）。
- 基线 verify：`node scripts/verify_design_calc.js` 540/540 全绿（无回归）。
- 未覆盖/待裁断：未运行浏览器；共享历史需按完整快照去重或防抖存最新。

## 主Agent复核修正（2026-12-25）
- 逐项核对源码：`tools/design/iso-noise-reference.html` 的 `__iso_noise_referenceExtras()` 已移除比较前的 1 秒时间窗早退，仅在 `String(last[keys[i]])!==String(snap[keys[i]])` 检出参数快照变化时才重写 `__iso_noise_reference_last`；`__iso_noise_reference_last=now` 仅作状态记录，1 秒内切换不同 ISO/传感器/光照也能保存最新共享历史。
- 回归：`verify_design_calc.js` 新增 ISOEXTR 静态守卫（段内不得出现时间窗比较，且必须含逐键快照比较）；该页 5/5 用例通过，既有 ISONO0/ISOHIST 继续覆盖回放与空态。
