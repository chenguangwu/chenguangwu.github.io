# Atbash 密码恢复历史未恢复原模式

- 受影响工具：`tools/it/atbash-cipher.html`
- 问题：历史记录保存了加密或解密模式，但点击历史只回填输入并按当前模式转换，不恢复记录的模式。虽然 Atbash 的转换运算相同，输入和输出的明文、密文标签可能与原记录相反，后续历史也会归到当前模式。源码已核实，待浏览器复核。
- 解决方案：回填时同步恢复记录模式与标签，或在历史中明确提示仅恢复文本；验证跨模式恢复及随后新增历史。
## 修复记录（2026-12-02）

### 原问题
- `loadHistory(idx)` 只回填输入值，不恢复历史记录里的 `mode`，导致标签（明文/密文）与记录模式相反。

### 修复位点
- `tools/it/atbash-cipher.html` 的 `loadHistory(idx)`：回填输入后，若记录带 `mode` 则调用 `setMode(history[idx].mode)` 同步恢复模式与标签；无记录模式时回退 `transform()`。

### 验证证据
- `node scripts/verify_it_calc.js atbash-cipher` 8/8 通过；新增 `ATBMODE` 用例——写入一条 `decrypt` 记录后 `loadHistory(0)`，输入标签为「密文」判 OK；旧实现标签不符 ⇒ BAD。

### 剩余限制
- 跨模式后新增历史的归类未在沙箱做真机交互实测；英文态标签随 `TBKit.util.isEn()` 切换，未单独探针覆盖。
