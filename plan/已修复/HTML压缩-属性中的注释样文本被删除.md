# HTML 压缩：属性中的注释样文本被删除

- 受影响工具：`tools/it/html-minifier.html`
- 问题：开启移除注释时，正则直接处理整段 HTML，属性值里的 `<!-- keep -->` 也会被删除。例如 `<div title="<!-- keep -->">x</div>` 的 title 被改变。依据源码推导，待浏览器复核。
- 解决方案：依据 HTML 词法识别真正的注释节点，保留属性值、原始文本和条件注释；用上述属性值与普通注释分别验证。
## 修复记录（2026-12-02）

### 原问题
- 移除注释的正则直接作用于整段 HTML，属性值里的 `<!-- keep -->` 也被删掉。

### 修复位点
- `tools/it/html-minifier.html` `tbTokenizeHtml` 把 `<!-- ... -->` 识别为独立 `comment` 节点；`minify()` 移除注释改为按 token 过滤，标签 token（含属性值）原样穿过；条件注释 `[if` / `<![endif]` 保留。

### 验证证据
- 新增用例 `<div title="<!-- keep -->">x</div>`，属性值注释样文本原样保留。

### 剩余限制
- 词法为简化状态机，不解析 DOCTYPE/CDATA 等边界。
