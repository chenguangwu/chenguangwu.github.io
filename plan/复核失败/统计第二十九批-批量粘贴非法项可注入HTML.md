# 统计第二十九批复核失败：批量粘贴错误回显可注入 HTML

`tools/statistics/statistics-13.html` 批量填充逻辑约 350 行把非法片段原样插入 `ToolBox.setResult` 的 HTML。批量框输入 `1,2,<svg/onload=alert(1)>` 并执行粘贴导入，会生成 SVG 元素并触发事件。

应将用户提供的非法项转义或作为文本节点输出；验证保留原数据、显示错误位置，且恶意标记不会产生节点或运行脚本。
