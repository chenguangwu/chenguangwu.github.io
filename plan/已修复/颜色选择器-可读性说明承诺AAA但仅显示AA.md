# 颜色选择器：FAQ 承诺 AAA 达标但结果仅显示 AA

- 受影响工具：`tools/design/color-picker.html`
- 源码静态分析，待浏览器与 WCAG 资料复核：页面 FAQ 及 FAQPage 结构化数据声称给出 AA/AAA 达标情况；`renderContrast()` 只以 4.5 和 3 判定 AA 正常及大号文字，未输出 AAA 判定。虽然代码检测 7 的附近阈值，也只改变对比度小数位数。
- 建议：按权威标准明确展示各等级及文字尺寸条件，或同步修正 FAQ 与结构化数据；验证阈值两侧和舍入显示。
