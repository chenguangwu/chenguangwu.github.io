# UUID v5 示例结果错误

- 受影响工具：`tools/it/uuid-v5-generator.html`
- 问题：使用说明称 DNS 命名空间与 `example.com` 生成的 UUID 以 `aad6f...` 开头；用 Python 标准库 `uuid.uuid5(uuid.NAMESPACE_DNS, "example.com")` 核对，结果为 `cfbff0d1-9375-5685-968c-48ce8b15ae17`。错误示例容易让用户误以为工具或其他实现不兼容。
- 解决方案：将示例改为准确完整的 UUID，并以标准库或独立实现核对命名空间与输入字节；同步检查中英文对应说明。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- deepdive 示例 UUID 由错误的 aad6f... 更正为标准库核对值 uuid.uuid5(NAMESPACE_DNS,"example.com")=cfbff0d1-9375-5685-968c-48ce8b15ae17，同步 content_deepdive.json 与 en 字典。

### 验证证据
- scripts/verify_it_calc.js 定向 uuid-generator 25/25、uuid-v5-generator 9/9、uuid-v7-generator 通过；node --check 通过。

### 剩余限制
（原卡未记录，待补）
