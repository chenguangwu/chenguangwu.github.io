# 统计第三十九批复核失败：卡方非法输入错误提示可注入 HTML

`tools/statistics/chi-square-test.html` 的 `__csParse` 把非法片段拼进错误提示，`__csSet` 通过 innerHTML 渲染。观察值或期望值输入 `1,2,<svg/onload=alert(1)>` 后计算，会把 SVG 当节点解析并触发事件。

应将用户可控片段转义或使用 textContent 渲染错误，分别验证观察值与拟合优度期望值，且正常结果卡继续保留原有结构。

<!-- 格式待核：纯问题/复核卡，无修复记录，处置状态待核定，未拆四节 -->
