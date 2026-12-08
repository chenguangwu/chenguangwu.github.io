# CSS 压缩：规则条件中的 calc 加号空白被删除

## 问题
`tools/it/css-minifier.html` 的 `minifyCssAll()` 把每个左大括号前的规则前导文本交给 `__cssSelector()`；后者无条件移除加号两侧空白。`@supports (width: calc(100% + 1px)){...}` 中的 `calc(100% + 1px)` 会变成 `calc(100%+1px)`，破坏 CSS calc 加法要求的空白，可能使条件规则失效；页面同时声称保留 calc 中的空白。
## 修复记录（2026-12-02）

### 原问题
- `__cssSelector()` 在选择器层面对整串做组合器/逗号空白压缩，未区分括号内表达式，连带删除了 `calc()`/媒体/条件表达式里必要的加减号空白。

### 修复位点
- `tools/it/css-minifier.html` `__cssSelector()`：先把括号片段摘出占位（`\u0001n\u0002`），只在括号外压缩 `,` `>` `+` `~` 两侧空白，最后还原括号片段；`@media`/`@supports`/`@container` 条件与选择器函数内表达式空白得以保留。

### 验证证据
- `scripts/verify_it_calc.js` 新增 `it/css-minifier` 行为用例：输入 `@supports (width: calc(100% + 1px)){.a{color:red}}`，压缩后断言仍含 `calc(100% + 1px)`；css-minifier 套件 18/18 通过。既有嵌套规则 calc 声明用例保持通过。

### 剩余限制
- 浏览器真机验证条件规则实际生效；多层嵌套括号与 `var()` 表达式的空白保留以单级括号正则为准。
