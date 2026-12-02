# JSON 转 TSV：单独回车处理不一致

- 受影响工具：`tools/it/json-to-tsv.html`
- 问题：字段换行处理只匹配 LF 或 CRLF，遗漏单独 CR；例如 JSON 中字段 `a\rb` 转出后仍包含回车，而反向转换会删除 CR，导致内容丢失或行结构歧义。依据源码推导，待浏览器复核。
- 解决方案：明确 TSV 字段内换行处理与可逆性，统一识别 CR、LF 和 CRLF；覆盖所有换行选项、预览及往返。
## 修复记录（2026-12-02）

### 原问题
- 字段换行只匹配 LF/CRLF，遗漏单独 CR；`a\rb` 转出后仍含回车，反向转换删 CR，造成内容丢失或行结构歧义。

### 修复位点
- `tools/it/json-to-tsv.html` `escapeTsvValue` 三处换行正则由 `/\r?\n/g` 改为 `/\r\n|\r|\n/g`，CR/LF/CRLF 统一识别替换。

### 验证证据
- `it/json-to-tsv` 套件 14/14 通过（新增单独 CR 用例）。

### 剩余限制
- 所有换行选项（br/remove/space）与往返预览需真机复核。
