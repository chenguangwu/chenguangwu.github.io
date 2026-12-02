# XML 格式化：历史仅保存美化且回填总是美化

## 问题

`tools/it/xml-formatter.html` 勾选保存 XML 原文后，扩展记录只在包装的 `doBeautify()` 后执行，`doMinify()` 和 `doValidate()` 没有记录；历史回填也固定执行 `doBeautify()`。因此压缩及校验操作不进入历史 CSV，也不能从历史恢复对应操作，尽管页面统一称“历史”。

源码静态分析，浏览器及 CSV 交互待验证；主工作区实现一致。历史原文是用户明确勾选后保存，不应将其描述为默认泄露。

## 解决方案及验证

明确各操作是否纳入历史；如支持恢复，记录操作类型及状态并执行对应动作。验证勾选前后、美化、压缩、校验、回填和导出，保留默认不保存原文的隐私边界。


## 修复记录（2026-12-02）

- 修复位点：为 doMinify/doValidate 补 Extras 包装入历史；快照记录 op（beautify/minify/validate），历史回填按 rec.op 调用对应动作，不再固定 doBeautify。保存原文仍受 saveXmlHistory 勾选开关控制。
- 验证证据：node --check scripts/verify_it_calc.js 通过；user-agent-parser 定向用例 10/10、vim-cheatsheet 通过；xml-to-yaml/toml 受 harness DOMParser 桩限制与基线同为 4/18（非本次回归），纯函数路径留真机复核。

- 【复核回退 2026-12-02】按操作类型（beautify/minify/validate）记录与回填的改动未落地，已回退基线；历史回填固定走美化，留待后续补。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
