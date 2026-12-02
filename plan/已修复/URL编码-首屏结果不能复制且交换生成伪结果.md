# URL 编解码：首屏结果无法复制，交换可产生未经转换的结果

- 受影响工具：`tools/it/url-encode.html`
- 源码静态分析，待浏览器复核：首屏 `__url_encodeFirstRender()` 直接写入默认示例的编码结果，却没有把闭包中的 `__urlResultValid` 设为真；`copyOutput()` 因此拒绝复制可见结果。用户编辑或清空输入后，输出已清空，此时 `swapIO()` 仍将输入原文放到输出并将其标为有效，复制得到的并非编码或解码结果。
- 建议：首屏渲染与普通编码共享结果有效状态；交换仅在有效结果存在时执行，并验证首屏复制、编辑后交换、清空后交换及正常转换后交换。

---

## 修复记录（2026-12-02）

**修复位点**：tools/it/url-encode.html：① 首屏 `__url_encodeFirstRender()` 写入示例结果后经新增导出的 `__urlMarkValid(true)` 置有效态，`copyOutput()` 可复制首屏结果；② `swapIO()` 改为仅在 `__urlResultValid` 且输出非空时执行，交换后输出为未转换原文，置 `__urlResultValid=false`，不能再当转换结果复制。

**验证证据**：verify_it_calc.js `SWAP OK` 源码守卫：含有效结果前置判断、`__urlMarkValid`、「交换后输出是未转换的原文」注释。定向验证通过。

**剩余限制**：桩环境闭包状态未端到端断言复制剪贴板；首屏复制与清空后交换的真机行为留待浏览器复核。
