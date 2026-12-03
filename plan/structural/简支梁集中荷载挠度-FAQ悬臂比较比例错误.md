# 简支梁集中荷载挠度：FAQ 悬臂比较比例错误

- 受影响：`tools/structural/ss-point-deflection.html`。
- 状态：源码与公式对照确认；三语言和实际页面待核验。

可见 FAQ 与 FAQPage JSON-LD 均称相同 P、L、EI 下简支梁跨中挠度为悬臂端挠度的 1/4。简支跨中集中载荷为 PL³/(48EI)，悬臂自由端集中载荷为 PL³/(3EI)，两者之比为 1/16。此项是内容错误，并非主计算公式错误。

公式对照：[Illinois Shi Lab 简支梁 Case 7](https://www.shitaoshi.web.illinois.edu/resources/tools/01-simple-beams.html) 和 [悬臂梁 Case 22](https://www.shitaoshi.web.illinois.edu/resources/tools/04-cantilevers.html)；适用比较前提为相同 P、L、EI 和相应支承及加载位置。

建议将比例改为 1/16，明确简支跨中集中力与悬臂自由端集中力，并同步可见 FAQ、结构化数据和翻译源；注明线弹性小挠度梁模型及适用限制。

验证相同参数代入两式及独立算例，核对简繁英正文、FAQ 结构化答案和相关指南一致。
