# XML 转 TOML：数组输出位置导致层级错误

- 受影响工具：`tools/it/xml-to-toml.html`
- 问题：序列化时子表与标量数组按键顺序混排。输入 `<root><a><x>1</x></a><b>2</b><b>3</b></root>` 时，`b` 可能出现在 `[root.a]` 后，解析结果归到 `root.a` 而不是 `root`。依据源码推导，待浏览器复核。
- 解决方案：先输出当前表的所有标量及标量数组，再输出子表和表数组；用独立解析器对比转换前后的层级，并覆盖排序开关、嵌套数组和重复元素。


## 修复记录（2026-12-02）

- 修复位点：dumpTable 分三轮输出：标量 → 标量数组 → 子表/表数组；标量数组不再排在 [父.子] 表头之后，避免重复兄弟键被归到子表。
- 验证证据：node --check scripts/verify_it_calc.js 通过；user-agent-parser 定向用例 10/10、vim-cheatsheet 通过；xml-to-yaml/toml 受 harness DOMParser 桩限制与基线同为 4/18（非本次回归），纯函数路径留真机复核。
