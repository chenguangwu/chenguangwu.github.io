# 悬臂梁端点挠度：FAQ 均布与集中荷载比值错误

- 受影响：`tools/structural/deflection-cantilever-point.html`。
- 状态：源码和独立公式对照确认；三语言及浏览器待核验。

页面可见 FAQ 与 FAQPage 结构化数据均称全跨均布荷载的自由端挠度约为同总载端部集中力的 5/8。页面给出均布公式 wL⁴/(8EI)，本工具集中力公式为 FL³/(3EI)；同总载 F=wL 时前者除以后者为 3/8。该文案会误导比较，主计算公式不受此项影响。

参考 [Illinois Shi Lab 悬臂梁公式表](https://www.shitaoshi.web.illinois.edu/resources/tools/04-cantilevers.html) 的 Case 19 和 22：分别给出总均布荷载 W 的 WL³/(8EI) 与端部集中力 P 的 PL³/(3EI)。此比较限于相同梁、全跨均布与自由端集中载荷的线弹性梁模型，工程适用边界应进一步明确。

建议将比值改为 3/8，说明比较的是同总载、同梁刚度及自由端挠度；同步可见 FAQ、FAQPage JSON-LD 和翻译源。

验证以 F=wL 独立代入两式及具体数值，检查简体、繁体、英文与结构化数据一致，并复核相关指南。
