# 统计第 51 批复核失败：非法输入错误消息可注入 HTML

- 位置：`tools/stats/statistical-tests.html` 的 `parseStrict` 和 `clearResult`。
- 复现：在任一数据文本框输入 `1,2,<svg/onload=alert(1)>` 并点击检验。`parseStrict` 将不合法片段原样拼入错误提示；`clearResult` 将提示直接赋给 `innerHTML`，浏览器会把 SVG 解析为节点并执行事件处理器，而不是把输入作为文本显示。
- 修复方案：错误提示使用 `textContent` 或对所有用户输入严格 HTML 转义后渲染；检查四种检验及观察/期望双输入，补充无空白 SVG、标签和引号输入的浏览器回归，确认提示可见且无注入节点或脚本执行。

<!-- 格式待核：纯问题/复核卡，无修复记录，处置状态待核定，未拆四节 -->
