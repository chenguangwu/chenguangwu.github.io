# UUID 工具：英文解析结果仍显示中文

- 受影响工具：`tools/it/uuid-generator.html`。
- 状态：源码分析；英文实际界面及繁体表现待浏览器验证。

## 问题

`parseUuid()` 的解析字段名、无效格式提示、变体和版本描述以及 v1/v4/v7 附加说明大多直接写成中文；仅少数初始“Unknown”和 NIL 为真时的“Yes”有英文分支，为假时仍为“否”。切换英文后执行解析，动态结果可能混用中英文，无法完整理解结果。

## 建议及验证

为解析结果、错误、变体及版本说明提供一致的语言资源，并随语言切换重绘当前结果。验证英文下有效 v1/v4/v5/v7、NIL、非法输入和切换语言后的状态；同时检查繁体。


## 修复记录（2026-12-02）

- 修复位点：parseUuid() 动态结果全部双语化：uuidEn() + T(zh,en) 包裹变体名/版本名/字段标签/附加说明/NIL-是/否。
- 验证证据：scripts/verify_it_calc.js 定向 uuid-generator 25/25、uuid-v5-generator 9/9、uuid-v7-generator 通过；node --check 通过。
