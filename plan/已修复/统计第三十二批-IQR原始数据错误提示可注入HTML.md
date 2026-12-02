# 统计第三十二批复核失败：原始数据错误提示可注入 HTML

`tools/statistics/iqr.html` 的 `__iqParseRaw` 将非法片段拼入错误消息，`__iqCalcRaw` 将该消息拼入 HTML 并传给 `ToolBox.setResult`。原始数据输入 `1,2,3,4,<svg/onload=alert(1)>` 计算时错误提示会生成 SVG 节点并触发事件。

应对所有错误回显中的用户输入进行 HTML 转义或改用文本节点，并验证各分隔符、恶意标签及正常数值仍能得到正确四分位数。

<!-- 格式待核：纯问题/复核卡，无修复记录，处置状态待核定，未拆四节 -->
