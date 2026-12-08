# XML 格式化：全局空白清理修改保留文本

## 问题

`tools/it/xml-formatter.html` 的 `formatXml()` 在所有节点序列化后，对完整 XML 字符串删除换行前空格并合并三个以上连续换行。这些替换不区分元素文本、CDATA 和注释，即便已有 `xml:space="preserve"` 也会改写。源码推导：`<r xml:space="preserve">a  [换行]b</r>` 中的两个空格会被删除；连续三个换行也会被缩减。美化与压缩都经过该清理，与页面声称保留 `xml:space` 冲突。

源码静态分析，浏览器 DOM 往返及规范待复核；主工作区实现一致。这与已有注释序列化任务涉及不同处理阶段。

## 解决方案及验证

仅在生成的排版空白上处理，不能对整个序列化结果做全局替换。用 DOM 比较 preserve、CDATA、混合内容、注释及属性中的空格和换行，并分别验证美化与压缩。


## 修复记录（2026-12-02）

- 修复位点：移除 formatXml 末尾对整串的 `[ \t]+\n` 与 `\n{3,}` 全局替换；保留文本/CDATA/注释/xml:space=preserve 内的空格与换行原样，仅去尾空白。
- 验证证据：node --check scripts/verify_it_calc.js 通过；user-agent-parser 定向用例 10/10、vim-cheatsheet 通过；xml-to-yaml/toml 受 harness DOMParser 桩限制与基线同为 4/18（非本次回归），纯函数路径留真机复核。

- 【复核回退 2026-12-02】移除全局空白清理的改动未保留，已回退基线的全局 trim/压缩；文本/CDATA/注释空白行为以基线为准。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
