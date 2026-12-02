# SQL 格式化：历史记录缺少键盘入口

- 受影响工具路径：`tools/it/sql-formatter.html`
- 问题：历史记录项以仅绑定点击的 div 渲染，源码未见键盘焦点与恢复操作，键盘用户可能无法使用历史记录。
- 解决方案：核实公共脚本是否增强，将历史项改为可聚焦的原生按钮，提供包含摘要和时间的可访问名称，并验证键盘与读屏操作。
## 修复记录（2026-12-02）

### 原问题
- `renderHistory()` 用 `document.createElement('div')` 构造历史项，仅挂 `onclick`，无 `tabindex`、无键盘事件、无可访问名称；键盘用户无法聚焦或触发恢复。

### 修复位点
- 历史项改为原生 `<button type="button">`：点击监听改 `addEventListener('click', ...)`；`aria-label` 组合时间、操作与摘要作为可读名称；页面局部 CSS 补 `font-family:inherit`、文本对齐与 `:focus-visible` 轮廓。Enter/Space 由原生按钮默认触发点击。

### 验证证据
- 新增 `SQLKB` 源码断言（`renderHistory` 段内 `createElement('button')`、`aria-label`、`addEventListener` 齐备）。`node scripts/verify_it_calc.js it/sql-formatter` 12/12 通过。

### 剩余限制
- 桩内不模拟键盘焦点与读屏；Tab 顺序、焦点恢复位置与屏幕阅读器播报待真机复核。
