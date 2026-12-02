# Base64 转图片：复制失败没有反馈

- 受影响工具：`tools/design/base64-to-image.html`
- 问题：复制功能直接调用 `navigator.clipboard.writeText()`，只处理成功；剪贴板不可用、权限被拒绝或写入失败时没有用户可见的失败提示。源码分析，需在受限剪贴板环境复核。
- 解决方案：检测剪贴板能力并处理同步异常与 Promise 拒绝，提供可选择的文本回退方式和明确提示；验证权限拒绝、不支持及正常复制。

## 本次复核失败依据

- `tools/design/base64-to-image.html:289-297,402-424,455-463`：复制图片 A 后、剪贴板 Promise 尚未完成时修改输入，结果文本框立即被清空；若 Promise 随后拒绝，回退虽接收原始文本却只选中当前空文本框。旧式复制若返回成功会误报已复制，失败则误称 Data URL 已全选，无法手动复制 A。
- 仅为条件时序的静态推导，未在浏览器实测。

---

## 修复记录（2026-12-02）

### 核验与修复

- **时序问题（已修）**：`copyResult()` 在调用时捕获 `text=lastURL`，Promise 拒绝回调把这份原始文本传给 `__b64FallbackCopy(text)`；但旧回退只 `focus()/select()` 现有文本框，若期间输入被修改、`__b64ClearResult()` 已把 `dataUrlOut.value` 清空，回退就会选中一个空框，手动复制拿不到原始 Data URL。
- **修复位点**：`tools/design/base64-to-image.html` `__b64FallbackCopy(text)`：
  1. 回退前先 `ta.value=text` 把本次原始 Data URL 写回文本框，再 `focus()/select()`；
  2. `execCommand('copy')` 结果用 `!!` 归一，`try/catch` 包住，成功才报「已复制 Data URL」，失败（含抛异常）走「已全选，请手动 Ctrl/Cmd+C」提示；
  3. `navigator.clipboard` 不可用或 `writeText` 抛同步异常时，同样落到该回退。
- **验证证据**：新增源码探针 `B64CPY OK`（回退函数存在 + 回退先写回 `ta.value=text` + 旧式 `execCommand('copy')` 在位联合断言）；`node scripts/verify_design_calc.js base64-to-image` 7/7 绿。

### 剩余限制

- 未在真机/受限剪贴板环境实测权限拒绝与 Promise 拒绝路径；探针为源码位点断言。
- `execCommand('copy')` 在部分浏览器已废弃，回退仅作为降级手段，主路径仍优先 `navigator.clipboard.writeText`。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
