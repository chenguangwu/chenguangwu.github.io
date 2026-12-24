# HTML 压缩器修复任务

- 工具页：`tools/it/html-minifier.html`
- 行业目录：`it`
- 汇总来源卡片：3 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：HTML压缩-不换行空格被折叠

# HTML 压缩：不换行空格被折叠

- 受影响工具：`tools/it/html-minifier.html`
- 问题：文本节点按 JavaScript `\s` 折叠空白，包含 U+00A0 等 HTML 中有意义的不换行空格。例如 A、B 间的实际不换行空格会变为普通空格，改变排版与文本。依据源码推导，待浏览器复核。
- 解决方案：按 HTML 空白折叠规则处理，仅压缩可安全折叠的字符；验证不换行空格、窄不换行空格和普通换行。
## 修复记录（2026-12-02）

### 原问题
- 文本节点用 JS `/\s+/g` 折叠空白，把 U+00A0（及窄不换行空格）也压成普通空格，改变排版与文本。

### 修复位点
- `tools/it/html-minifier.html` `collapseHtmlWhitespace` 折叠正则改为 `[ \t\r\n\f\v]+`，仅折叠 HTML 可折叠空白，保留 U+00A0、U+202F 等不换行空格。

### 验证证据
- 新增 NBSP 探针用例，`A\u00A0B<span>x</span>` 中 NBSP 保留、未拆成 `A B`。

### 剩余限制
- U+2007/U+2008 等其它排版空格一并保留，未逐一同 CSS 折叠规则细化。

---

## 来源卡片 2：HTML压缩-属性中的注释样文本被删除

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

---

## 来源卡片 3：HTML压缩-行内元素间距被删除

# HTML 压缩：行内元素间距被删除

- 受影响工具：`tools/it/html-minifier.html`
- 问题：安全模式把 canvas、video、audio、iframe 等标签当作块级边界删除相邻空格；这些元素可以参与行内排版，例如 `<span>A</span> <canvas></canvas> <span>B</span>` 的间距会丢失。CSS 也可以改变其他标签的 display。依据源码推导，待浏览器复核。
- 解决方案：默认保守保留可能影响行内排版的空格，不仅凭标签名推断布局；验证替换元素、CSS 指定 inline 和常见块级元素的压缩结果。
## 修复记录（2026-12-02）

### 原问题
- 安全模式把 canvas/video/audio/iframe 当作块级边界删除相邻空格；这些替换元素可参与行内排版，空格丢失导致相邻元素粘连。

### 修复位点
- `tools/it/html-minifier.html` `TB_BLOCK_TAGS` 移除 `canvas/video/audio/iframe`；安全模式对这些元素两侧空格保守保留。

### 验证证据
- 新增用例 `<span>A</span> <canvas></canvas> <span>B</span>` 两侧空格保留，旧块级表会压成无空格形态。

### 剩余限制
- 工具无法获知页面 CSS 的 `display` 覆盖，只能按标签名保守处理；CSS 强制块级的替换元素仍可能保留多余空格。

---

## 静态复核失败

- 来源卡片 1 承诺保留 U+00A0 和 U+202F 不换行空格。`tools/it/html-minifier.html:314-320` 的折叠步骤保留这些字符，但 `:345-352,372-374` 随后对整个压缩结果执行 JavaScript `trim()`，会删除片段首尾的不换行空格。
- 例如输入以 U+00A0 开头、U+202F 结尾且中间包含非空文本的 HTML 片段，开启空白压缩后首尾字符丢失。以上为静态推导，未运行页面。

## 复核重做记录（2026-12-24，分片1 独立核实）

根因：折叠步骤保留 U+00A0/U+202F，但随后 `result.trim()` 会删除片段首尾的不换行空格。
修复：`tools/it/html-minifier.html` 改为 `result.replace(/^[ \t\r\n\f\v]+|[ \t\r\n\f\v]+$/g,'')`，只裁 ASCII 空白。
验证：verify it/html-minifier 通过；新增 HMNBSP 守卫（trim 旧实现判为不命中）。
