# CSS 压缩：规则条件中的 calc 加号空白被删除

## 问题

`tools/it/css-minifier.html` 的 `minifyCssAll()` 将每个左大括号之前的规则前导文本交给 `__cssSelector()`；后者无条件移除加号两侧空白。源码推导：`@supports (width: calc(100% + 1px)){.a{color:red}}` 中的 `calc(100% + 1px)` 会变为 `calc(100%+1px)`，破坏 CSS calc 加法运算要求的空白，可能使条件规则失效。页面同时声称保留 calc 中的空白。主工作区对应实现一致。

这是静态分析，尚未浏览器实测；同类条件规则和选择器函数中的表达式也需核查。

## 解决方案及验证

按 CSS 语法区分规则前导、函数和组合器，避免在表达式内部删除必要空白。验证 @supports、@media、@container 中的 calc 加减、选择器组合器以及压缩前后规则实际生效情况。
