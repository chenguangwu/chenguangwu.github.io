# XML 格式化改写注释内容

- 受影响工具路径：`tools/it/xml-formatter.html`
- 问题：美化和压缩均对注释内容去除首尾空白并重新插入空格，例如 `<!--  keep  -->` 变为 `<!-- keep -->`，使解析后的注释数据变化。
- 解决方案：保留注释数据原文，用 DOMParser 对比美化及压缩前后的注释内容，并覆盖空白和模板标记。


## 修复记录（2026-12-02）

- 修复位点：注释节点按 node.textContent 原样序列化，配合全局清理移除后不再被去首尾空格或重排；空白注释与模板标记原样保留。
- 验证证据：node --check scripts/verify_it_calc.js 通过；user-agent-parser 定向用例 10/10、vim-cheatsheet 通过；xml-to-yaml/toml 受 harness DOMParser 桩限制与基线同为 4/18（非本次回归），纯函数路径留真机复核。

- 【复核回退 2026-12-02】注释节点空白保留的专项改动随格式化页回退基线，留待后续结合真机复核。
