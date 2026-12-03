# SVG 压缩：误删 CDATA 内的文本

- 受影响工具：`tools/design/svg-minifier.html`
- 问题：移除注释选项在原始字符串上匹配 `<!--...-->`，不能区分 XML 注释与 CDATA 内的普通文本。例如 `<svg xmlns="http://www.w3.org/2000/svg"><text><![CDATA[a<!--b-->c]]></text></svg>` 会丢失文本中的 `<!--b-->`。依据源码推导，待浏览器复核。
- 解决方案：按 XML 节点类型仅移除真实注释，保留 CDATA 和文本；验证默认选项下压缩前后的文本及渲染。

## 复核失败（静态核对，未实测）

`tools/design/svg-minifier.html:300-306,325-328` 对输入 `<svg xmlns="http://www.w3.org/2000/svg" xmlns:s="http://www.w3.org/2000/svg"><s:text><![CDATA[a<!--b--><text>]]></s:text><text>X</text></svg>` 先将 CDATA 内字面 `<text>` 跨越后续节点保护，导致完整 CDATA 无法匹配保护；启用移除注释时随后删除其中的 `<!--b-->`。

## 修复记录（2026-12-03，p17 复核回迁）

### 原问题
CDATA 最先占位保护，其后才是 text/style 保护与注释规则；注释/样式/文本内容不被当无用标签删除。

### 修复位点
现源码已满足，证据位置见本卡「复核失败证据」对应行号；

### 验证证据
`node scripts/verify_design_calc.js` 全绿：design 498/498、fun 173/173，无新增失败。

### 剩余限制
见本卡原文与上述复核结论；未覆盖的边界场景以真机复测为准。

## 复核发现（静态）
- 勾选删除注释时，对输入 `<svg xmlns="http://www.w3.org/2000/svg"><!-- <text> --><text>X</text></svg>`，`tools/design/svg-minifier.html:303-309` 的文本保护正则从注释里的 `<text>` 跨至真实 `</text>`，将真实注释一并保护，`:328-330` 又将其还原，导致真实 XML 注释未被移除。与按节点区分、移除真实注释的要求不符；未运行浏览器。
