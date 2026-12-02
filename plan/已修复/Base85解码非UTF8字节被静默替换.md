# Base85 解码：非 UTF-8 字节被静默替换

- 受影响工具：`tools/it/base85-encode.html`
- 问题：Base85 可表示任意字节，但解码后直接用宽松 UTF-8 解码器转文本，非法序列被替换为 `�` 且无提示。例如合法 ASCII85 `<~s8W-!~>` 表示四个 `FF` 字节，显示替换字符后再编码已无法还原。依据源码和参考编码验证，待浏览器复核。
- 解决方案：严格检测 UTF-8 解码失败并提示，同时提供无损十六进制或字节输出；覆盖合法文本、非 UTF-8 数据和字节往返。

## 修复记录（2026-12-02）

- **原问题**：`dec()` 用默认宽松 `TextDecoder().decode(bytes)`，非法 UTF-8 序列被静默替换为 `�`，无提示且不可往返。
- **修复位点**：`tools/it/base85-encode.html`
  - 改用 `new TextDecoder('utf-8',{fatal:true})`；fatal 解码失败时不输出替换字符，改为在输出框写无损十六进制字节（空格分隔），并在 `#b85Notice` 提示该数据不是有效 UTF-8、按文本重编码无法还原；
  - 页面输出框下方新增 `#b85Notice` 提示区。
- **验证证据**：`node scripts/verify_it_calc.js base85-encode` 11/11 通过；新增 `B85UTF8` 用例解码 `<~s8W-!~>` → `ff ff ff ff` 且提示命中（Python `a85decode` 独立核对 `ffffffff`）。
- **剩余限制**：合法文本与非 UTF-8 混合内容的往返、真机 Hex 复制/展示未在沙箱实测。
