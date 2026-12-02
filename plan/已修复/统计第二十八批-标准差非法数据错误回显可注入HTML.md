# 统计第二十八批复核失败：标准差错误提示可注入 HTML

`tools/statistics/stddev-list.html` 的 `__sdParse` 将非法片段原样拼入错误，主算再通过 `ToolBox.setResult` 的 innerHTML 渲染。输入 `1,2,<svg/onload=alert(1)>` 会在结果区生成 SVG 并触发事件。

应对非法数据按文本输出或转义，同时验证错误位置、清除旧结果、合法数据与零均值 CV 行为。

<!-- 格式待核：纯问题/复核卡，无修复记录，处置状态待核定，未拆四节 -->
