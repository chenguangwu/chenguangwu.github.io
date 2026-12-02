# CSS 压缩：零单位替换破坏声明中的标识符

## 问题
`tools/it/css-minifier.html` 的 `__cssDecls()` 对声明值用正则替换 `0px` 等，前缀只排除数字和小数点，未区分 CSS 标识符与数值 token。`@keyframes slide0px{...}.a{animation-name:slide0px}` 中动画名引用被压为 `slide0`，而 keyframes 名保持 `slide0px`，导致引用不匹配。
## 修复记录（2026-12-02）

### 原问题
- 零单位正则前置边界仅 `(^|[^0-9.])`，字母后接 `0px`（如 `slide0px`）也会被命中截断。

### 修复位点
- `tools/it/css-minifier.html` `__cssDecls()`：前置边界改为 `(^|[\s,;:(=\-+*/])`，即只在空白/分隔符/括号/操作符/负号边界替换；标识符内部的 `0px`/`0em`/`0rem`/`0pt` 原样保留。正常 `0px`、负数、自定义属性与函数参数保护口径不变。

### 验证证据
- `scripts/verify_it_calc.js` 新增 `it/css-minifier` 行为用例：输入含 `@keyframes slide0px` 与 `animation-name:slide0px`，压缩后断言 `animation-name:slide0px` 原样保留；css-minifier 套件 18/18 通过。

### 剩余限制
- 动画真机表现待浏览器复核；自定义属性（`--`）与 `calc()`/`var()` 内单位既有保护未改动。
