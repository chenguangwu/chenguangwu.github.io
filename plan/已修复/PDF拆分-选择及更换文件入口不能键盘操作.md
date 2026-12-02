# PDF 拆分：选择及更换文件入口缺少键盘操作

- 受影响工具：`tools/office/pdf-split.html`。
- **源码确认，浏览器待核验：** 上传区域为普通 `div`，文件输入框 `display:none`，区域只监听点击和拖拽；加载后的「更换文件」也是仅有点击处理的 `div`。未见这些入口自身提供键盘焦点或键盘事件，纯键盘用户可能无法选取或更换文件。
- 建议提供原生可聚焦按钮或关联文件输入，并正确标注名称与焦点；验证首次上传、加载后更换、Tab、Enter、空格和读屏，以及移动端操作。

## 修复记录（2026-12-03）

### 原问题
上传区域是普通 `div`，文件输入框 `display:none`，区域只监听点击和拖拽；加载后的「更换文件」也是仅有点击处理的 `div`。未见这些入口自身提供键盘焦点或键盘事件，纯键盘用户可能无法选取或更换文件。

### 修复位点
`tools/office/pdf-split.html`：上传区 `#uploadZone` 补 `tabindex="0"`、`role="button"` 与 `aria-label`，监听 Enter/空格触发文件选择；「更换文件」`#fileChange` 补 `tabindex`/`role="button"`/`aria-label`，Enter/空格调用 `resetTool()`。

### 验证证据
- 内联脚本语法检查通过（1 块 0 错误）；`node scripts/verify_office_calc.js` 19/19 无回归。

### 剩余限制
- 拖拽落点本身不接受键盘替代操作；移动端/读屏实际焦点与播报需真机走查。
