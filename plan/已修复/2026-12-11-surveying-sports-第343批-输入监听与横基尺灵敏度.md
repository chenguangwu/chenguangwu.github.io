# 第343批：测绘输入监听与横基尺半角灵敏度，运动综合卡复核

日期：2026-12-11

## 修复项

### surveying/slope-percent
- 输入监听原先直接把当时的 `calcTool` 传给 `addEventListener`，而 `calcTool` 随后被包装为「主算 + `__spExtras()`」；监听仍指向旧函数，连续改有效值时主结果更新、辅助图表仍停在上一次。
- 改为监听匿名函数内调用 `calcTool()`，运行时取当前包装后的函数。

### surveying/stadia-distance
- 原页面只在计算时清辅助区，无输入变化监听；清空竖直角但不点计算，旧图表/旧表仍保留。
- 在 `calcTool` 包装后为 `#s`、`#a` 绑定 `input`，走完整主算与 `__sdExtras()`，空值/负值由守卫清空面板。

### surveying/subtense-distance
- 辅助灵敏度原用全角导数 `−c/sin²θ × π/180`，与主公式半角式 `D=c/[2tan(θ/2)]` 不一致。
- 改为半角导数 `−c/[4sin²(θ/2)] × π/180`，中英文表格同步。

### sports 第1批综合卡
- 逐项复核当前源码：`rater-34` 已有 `fullSample` 样本覆盖闸门；`analysis-20` 均值 0 时 CV 为未定义；`triathlon-transition` 严格拒绝单个数字/小数；`rehab-motion` 三次数字段走 `Number.isInteger`；`rouren` 两处 `aria-label` 已与可见「前屈」标签一致。原卡已陈旧。

## 验证
- `node scripts/verify_surveying_calc.js` → 310/310（新增 3 条源码锁：`SLOPEBIND`、`STADIABIND`、`SUBTSENS`）
- `node scripts/verify_sports_calc.js` → 457/457
- `python _build.py` 已重建，三处测绘改动构建后存活。

## 卡片
- 删除 surveying 第3批、sports 第1批两张综合卡
- `plan/复核失败/`：896 → 894
