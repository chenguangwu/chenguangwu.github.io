# Base64 编解码：示例受旧算法影响且对比卡片不刷新

- 受影响工具：`tools/it/base64-converter.html`
- 源码分析，待浏览器复核：选择 Base32 或 Base85 后点击“示例·解码”，`loadBase64Sample()` 仍载入固定的 Base64 字符串 `SGVsbG8sIFdvcmxkIQ==`，却调用当前算法解码，导致报错而非可用示例。两个示例按钮通过赋值更新输入但不触发 `input` 事件，比较图表只监听该事件，可能继续展示之前输入的长度与膨胀率。
- 解决方案：示例随算法和选项生成正确编码，或明确切回 Base64；程序性更改输入时显式刷新对比卡片。验证三种算法下的两个示例及前后不同长度的输入。

## 修复记录（2026-12-02）

- **原问题**：① 解码示例硬编码 Base64 串，切到 Base32/85 后解码必报错；② 按钮赋值不触发 DOM `input` 事件，对比卡片与统计停留在旧输入。
- **修复位点**：`tools/it/base64-converter.html` 的 `loadBase64Sample(kind)`
  - 解码示例按当前算法生成可往返编码串：Base32 走 `base32Encode`、Base85 走 `base85Encode`、Base64 走 `base64Encode`（带 URL 安全选项），再填入并解码；
  - 赋值后 `dispatchEvent(new Event('input',{bubbles:true}))`，驱动对比卡片（300ms 监听）与统计刷新。
- **验证证据**：`node scripts/verify_it_calc.js base64-converter` 42/42 通过；`B64CSAMPLE` 源码形态断言示例段同时引用 `base32Encode(bytes)`、`base85Encode(bytes)` 与 `dispatchEvent(new Event`。
- **剩余限制**：三种算法示例在沙箱仅做源码形态核验；示例往返的真实解码结果需真机复核。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
