# 流量（UV_PV_转化）统计修复任务

- 工具页：`tools/ecommerce/stats-flow-conversion.html`
- 行业目录：`ecommerce`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-06-ecommerce-第818批-转化空值与团购金额校验

# 第818批：电商转化留空状态与团购空金额校验

`tools/ecommerce/stats-flow-conversion.html` 转化数留空时 `cr` 置 null，转化率显示“—（转化数未填写）”，销售额与单 UV 价值也显示同样说明，不再出现“—%”或直接隐藏；`groupon-filler.html` 的 `num()` 空值返回 NaN，清空当前/减免金额会进入非负校验提示，不再按 0 计算。ecommerce 59/59。原卡归档。

---
