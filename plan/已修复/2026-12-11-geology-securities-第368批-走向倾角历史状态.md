# 第368批：走向倾角历史状态与证券分母回归核对

## 复核卡

- `plan/复核失败/走向倾角计算-无效结果历史误标通过.md`
- `plan/复核失败/证券账面比率-无效分母与伪倒数-2026-12-08.md`

## 走向倾角（geology/dip-strike）

- 共线/重合等退化结果由 `__dip_strikeScore()` 判为失败，`__dip_strikeExtras()` 在写历史前直接返回，不再把错误文本写入历史。
- 历史表移除无专业依据的「通过/未通过」列，只保留时间、输入与结果。
- 移除「有效性趋势」图，渲染时清空旧图表；避免把“计算是否报错”包装成专业合格结论。
- 新增 `DIPSTATE` 回归：三点共线计算后历史长度保持 0，历史表不含「结论 / Verdict」。`verify_geology` 78/78。

## 证券账面比率（securities）

- 复核当前源码：`book-to-market` 的 BVPS、`price-to-book` 的股价、`book-value-per-share` 的股数以及股息相关页的零分母均已按真实分母处理或标「—」，主辅表与历史共享有效性守卫。
- 既有零息/零分母用例在位，`verify_securities` 96/96；本卡记录的反例已被后续批次修复，删除归档。

## 验证与收口

- `python _build.py` 通过。
- `selfcheck_false_pass`：`no_inputs=13 / all_default=34`，与基线一致。
- 删除复核卡 2 张，`plan/复核失败/` 由 817 降至 **815**。
- 本批仅本地提交，未推送。
