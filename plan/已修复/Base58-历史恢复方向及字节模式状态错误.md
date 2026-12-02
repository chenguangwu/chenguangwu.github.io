# Base58：历史恢复方向及字节模式状态错误

- 受影响工具：`tools/it/base58-encode.html`；两工作区相关逻辑一致，源码分析。
- 历史快照记录“方向”，回填函数却忽略该字段并始终调用 `enc()`（约第 468–480、499、518–520、545–552 行）。恢复一条解码记录时会把原 Base58 输入再次编码，而非还原解码结果。
- Hex 模式既读取复选框也读取 `__b58HexMode`，仅用户触发 `onchange` 时同步变量（约第 159、327–329 行）。历史回填直接改 `checked`，不派发 onchange；若之前勾选过 Hex，再恢复未勾选的文本记录，变量仍为真，实际编码仍按 Hex 处理。应以单一状态源恢复，并按所记录的方向重算。
- 浏览器交互及中英文历史待实测。

## 修复记录（2026-12-02）

- **原问题**：历史 mount 回调回填元素后始终 `enc()`，忽略记录的「方向」；回填复选框不同步 `__b58HexMode` 变量，存在残留真值。
- **修复位点**：`tools/it/base58-encode.html` 的 `TBKit.history.mount('#base58_encodeHist', ...)` 回调：
  1. 回填完成后读取 `rec['方向']`，记录为「解码 / Decode」时调 `dec()`，否则调 `enc()`；
  2. 从 `#hexMode` 复选框回填后立即 `__b58HexMode = !!hexEl.checked`，使变量与复选框单一状态一致。
- **验证证据**：`node scripts/verify_it_calc.js base58-encode` 10/10 通过；新增 `B58DIR` 源码形态断言：mount 段同时含 `rec['方向']`、`dec()` 与 `__b58HexMode=!!hexEl.checked` ⇒ OK。
- **剩余限制**：真机点击历史条目触发 onPick 的完整链路未在沙箱实测；中英文方向标签随 `isEn()` 切换。
