# 第325批：运动历史、辅料历史、样线旧记录、重力场说明

- 日期：2026-12-11；范围：sports / textile / forestry / science。
- `tools/sports/sports-stats.html`：新增记录要求运动时长为整数分钟、心率为整数次/分；载入旧记录时标记 `invalid`（时长非正整数、距离/热量为负、心率越界或非整数），列表显示「数据异常·未计入汇总」，汇总、类型分布与趋势仅统计 `!sample && !invalid`，删除后仍可重录。
- `tools/textile/fuliao-lalian-niukou-guige.html`：`confirmCalc()` 在 `calc()` 后若 `__flValid` 为假立即清除 `__flPending`；`calc()` 找不到结果容器时同步清标志与有效态，避免无效确认后的实时输入误写历史。
- `tools/forestry/estimate-33.html`：观测类型增加空选项；`calc()` 在未选类型时提示并停止。旧历史缺 `mode` 时恢复为未选择、提示重选，回放期间置 `__estimate_33_restoring/__estimate_33_skip`，`saveHistory()` 与扩展历史均跳过，不再按当前模式重算或写入。
- `tools/science/gravitational-potential.html`：输入区与结果说明补充中英文「g 在 h→h₂ 范围内近似恒定、h=0 为参考面、远距离改用 −GMm/r」；`__gvptSweep()` 在无效标志、必填缺失或 h₂ 非有限时返回空，`__gvptChart()` 同步清空图表，消除报错后重绘。
- 验证：sports 457/457、textile 136/136、forestry 26/26、science 748/748；`python _build.py` 后关键串存活。
- Puppeteer：运动统计小数心率不新增、整数可新增；辅料无效确认后输入有效值历史仍为 0；样线旧记录恢复后 mode 为空、提示重选且历史条数不变；重力页无效标志下图表清空。
- 删除卡片：运动统计允许保存非法距离热量和心率、野生动物样线-历史遗漏观测类型、重力势能缺少恒定重力场条件与高度差模式、辅料规格-编辑输入频繁覆盖历史。
