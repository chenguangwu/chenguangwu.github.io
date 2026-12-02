# CRC 计算器：预设、历史与空输入问题

- 受影响工具：`tools/it/crc-calculator.html`。以下为源码静态分析，浏览器、文件导出、语言、移动端和 CRC 标准向量均待核验。

## 修复记录（2026-12-02）

### 已修复（确定性，沙箱可闭环）

- **空输入按钮误用当前内容**：`calcEmpty()` 只传 `forceEmpty=true`，`calc()` 仍调 `getInputBytes()` 读当前输入。修复为 `forceEmpty` 时直接使用 `new Uint8Array(0)`，按空字节序列计算，不再沿用当前内容。
- **历史摘要误读静态说明**：`__crc_calculatorResText()` 原先读第一个 `.result-box`（静态算法说明区块），把说明文字记为「通过」。改为读 `#results` 内 `.crc-card`，逐条取名称与值拼接；空结果/占位串仍返回空。
- **清空不清自定义错误**：`clearAll()` 只清输入与结果区。修复为同时清空 `#customError`。
- **自定义空值回退 HTML 默认值**：自定义参数读取原函数在字段为空时回退到 HTML 属性默认值（空 poly 用 `07`、空位宽用 `8`），与校验文案不符。改为空值即空字符串；width/poly 走既有非空与格式校验，init/xorout 允许留空（取 0）。
- **预设应用后不同步重算**：在 `DOMContentLoaded` 对预设容器挂委托点击，`setTimeout(calc, 0)` 在赋值后重算，避免参数/开关已变而结果停留旧模型。
- **FAQ 威胁模型表述**：原 FAQ「不抗故意篡改（需密码学哈希）」表述不严谨——无密钥哈希同样无法防止攻击者同时替换数据与摘要。已同步更新页面可见 FAQ、FAQPage JSON-LD 与权威源 `i18n/tools/content_deepdive.json`：抗篡改需带密钥认证码（HMAC）或数字签名。

### 验证证据

- `scripts/verify_it_calc.js` 新增 `it/crc-calculator` 源码形态用例 `CRCFIX`：断言空字节路径、`#results` 摘要读取、`customError` 清理均在源码中；crc-calculator 套件 16/16 通过。既有标准向量用例（CRC-8/32/64）保持通过。

### 剩余限制 / 待裁断

- 历史 1 秒节流可能遗漏最后一次变更、历史导出与当前结果导出的区分，未在桩内实测；未改动节流口径。
- 浏览器真实渲染、CSV 导出、中英文案与移动端表现待真机核验；CRC 标准向量比对以既有 Python 复算用例为准。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
