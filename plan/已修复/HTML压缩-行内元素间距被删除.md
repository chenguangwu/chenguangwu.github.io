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
