# 第277批：dRVVT 简评（detector-8）动态结果全量双语

- 页面：`tools/rheumatology/detector-8.html`
- 补丁脚本：`scripts/apply_detector8_batch277.py`（幂等，整块替换 `calc()`）
- 日期：2026-12-10

## 修复内容

1. `calc()` 内所有动态文案改为 `T(zh,en)` 双语：缺项/非法值提示、7 种判读结论与解读、指标卡标签、结果表表头/单元格（“秒/对照/延长/正常/未纠正/纠正”等）、ISTH 三步法表与汇总句、临床建议四组（阳性/临界/因子缺乏/其他）。
2. 建议分支不再用 `conclusion.indexOf('阳性')` 字符串判断，改为 `scene` 枚举，避免英文译文下分支失效。
3. CSV 导出走同一张结果表（`exportTable('#detector_8Table')`），表头与枚举随语言切换，不再输出中文分期/判读。

## 回归

- `node scripts/verify_rheumatology_calc.js` → **89/89**（新增 D8277 源码守卫：英文分支串存在、旧整段中文建议串已移除）。
- `python _build.py` 已重跑。
