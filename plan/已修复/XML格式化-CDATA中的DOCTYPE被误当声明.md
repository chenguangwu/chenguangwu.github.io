# XML 格式化：CDATA 中的 DOCTYPE 被误当声明

- 受影响工具路径：`tools/it/xml-formatter.html`

## 问题描述

提取 DOCTYPE 时对全文搜索首次出现的 `<!DOCTYPE`，不区分实际声明与 CDATA 或注释中的文本。源码分析表明，合法输入 `<root><![CDATA[<!DOCTYPE other>]]></root>` 会被额外加上 `<!DOCTYPE other>`，改变原文档结构。既有任务处理真实声明的内部子集，不覆盖此情况。

## 解决方案

仅当解析结果存在文档类型时定位并保留顶层真实声明，识别过程中跳过注释、CDATA 和处理指令；验证声明前注释、无声明和内部子集等输入及美化、压缩输出。


## 修复记录（2026-12-02）

- 修复位点：删除对全文搜索 <!DOCTYPE 的 rawDoctype；改以解析文档的 doc.doctype 为准输出顶层真实声明，serializeDoctype 补 internalSubset。CDATA/注释/PI 内的同名字符串不再被提升为声明。harness DOMParser 桩不建模 doctype，DTD 往返留真机复核。
- 验证证据：node --check scripts/verify_it_calc.js 通过；user-agent-parser 定向用例 10/10、vim-cheatsheet 通过；xml-to-yaml/toml 受 harness DOMParser 桩限制与基线同为 4/18（非本次回归），纯函数路径留真机复核。

- 【复核回退 2026-12-02】本卡运行时改动（doc.doctype 优先 + 剔除注释/CDATA/PI 的文本回退）在 XML 桩下回归注释节点序列化用例，已整页回退到基线 rawDoctype 文本扫描实现；「CDATA/注释/PI 内 DOCTYPE 字样不误判」未落地，留待桩安全的重新实现并真机复核。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
