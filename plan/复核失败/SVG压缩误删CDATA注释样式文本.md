# SVG 压缩：误删 CDATA 内的文本

- 受影响工具：`tools/design/svg-minifier.html`
- 问题：移除注释选项在原始字符串上匹配 `<!--...-->`，不能区分 XML 注释与 CDATA 内的普通文本。例如 `<svg xmlns="http://www.w3.org/2000/svg"><text><![CDATA[a<!--b-->c]]></text></svg>` 会丢失文本中的 `<!--b-->`。依据源码推导，待浏览器复核。
- 解决方案：按 XML 节点类型仅移除真实注释，保留 CDATA 和文本；验证默认选项下压缩前后的文本及渲染。

## 复核失败（静态核对，未实测）

`tools/design/svg-minifier.html:300-306,325-328` 对输入 `<svg xmlns="http://www.w3.org/2000/svg" xmlns:s="http://www.w3.org/2000/svg"><s:text><![CDATA[a<!--b--><text>]]></s:text><text>X</text></svg>` 先将 CDATA 内字面 `<text>` 跨越后续节点保护，导致完整 CDATA 无法匹配保护；启用移除注释时随后删除其中的 `<!--b-->`。
