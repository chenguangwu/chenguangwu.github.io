# 统计第三十七批复核失败：非法数值错误提示可执行 HTML

`tools/statistics/statistics-7.html` 的 `__skParse()` 把非法片段原样放进错误消息，`calc()` 将该消息传给通过 innerHTML 渲染的 `ToolBox.setResult`。输入 `1,2,<svg/onload=alert(1)>` 并计算时，错误提示可生成 SVG 节点并执行事件。

应将用户输入按文本渲染或转义，并针对特殊字符与无空白的标签载荷做浏览器回归，同时保留位置提示及清空旧结果行为。

<!-- 格式待核：纯问题/复核卡，无修复记录，处置状态待核定，未拆四节 -->
