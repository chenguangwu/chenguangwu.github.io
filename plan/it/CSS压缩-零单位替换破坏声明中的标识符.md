# CSS 压缩：零单位替换破坏声明中的标识符

## 问题

`tools/it/css-minifier.html` 的 `__cssDecls()` 对大部分声明值使用正则替换 `0px` 等，前缀只排除数字和小数点，并未区分 CSS 标识符与数值 token。源码推导：`@keyframes slide0px{from{opacity:0}to{opacity:1}}.a{animation-name:slide0px}` 中，动画名引用被压为 `slide0`，而 keyframes 名保持 `slide0px`，导致引用不匹配。主工作区对应实现一致。

该结论来自源码静态分析，动画实际表现尚待浏览器验证。

## 解决方案及验证

基于 CSS token 识别可安全缩写的零长度，不在标识符内部替换。覆盖动画名、自定义标识符、负数、正常 `0px`、自定义属性和函数参数，并比较压缩前后动画行为。
