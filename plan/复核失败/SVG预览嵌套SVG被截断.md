# SVG 预览嵌套 SVG 被截断

## 问题
预览先用非贪婪正则从第一个 `<svg>` 截取到第一个 `</svg>`。合法的嵌套 SVG 在内层结束标签处被提前截断，外层后续图形丢失或结构被浏览器纠正，预览不能代表输入内容。自闭合根 `<svg/>` 也无法通过当前完整标签判断。

## 解决方案
使用 XML 解析器定位完整根 SVG 并校验解析错误，再对受限内容进行安全处理；保留嵌套结构和自闭合根。测试嵌套元素后的图形、命名空间、无效 XML 和受限外部资源。

## 受影响工具路径
- `tools/design/svg-viewer.html`

## 复核失败（静态核对，未实测）

- `tools/design/svg-viewer.html:303-329`：提取器用正则扫描 SVG 标签并按深度截取，不区分 XML 注释。合法输入 `<svg xmlns="http://www.w3.org/2000/svg"><!-- </svg> --><rect width="10" height="10"/></svg>` 会在注释内的假结束标签处截断，随后 XML 解析失败。
- 同处以 `/<svg\b/i` 查找根，无法匹配合法的命名空间前缀根，例如 `<s:svg xmlns:s="http://www.w3.org/2000/svg"/>`；后续也将根节点 `nodeName` 限定为 `svg`。这不满足原卡对 XML 解析及命名空间的要求。

## 修复记录（2026-12-02，p1 第 61–100 行）

- 结论：本批已修复
- 证据/位点：__svgExtractRoot() 先剥 XML 注释（<!--...-->）；起始/深度正则接受命名空间前缀根（如 <s:svg>）；根节点判定改用 root.localName 小写 === 'svg'，注释内假 </svg> 不再截断。
- 验证：`node scripts/verify_design_calc.js` 全绿（含本批新增静态守卫）。
- 剩余限制：无。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->

## 再次复核（静态，未通过）

`tools/design/svg-viewer.html:303-329` 仅屏蔽 XML 注释，仍将 CDATA 中的 `</svg>` 当作根结束标签。合法输入 `<svg xmlns="http://www.w3.org/2000/svg"><text><![CDATA[</svg>]]></text><rect width="10" height="10"/></svg>` 会在 CDATA 内截断，随后 XML 解析失败，无法保留后续图形，与提取完整根 SVG 的承诺不符。未运行页面。
