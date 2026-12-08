# XML 转 TOML：文本控制字符未正确转义

- 受影响工具：`tools/it/xml-to-toml.html`
- 问题：序列化字符串时仅转义反斜杠与引号；合法 XML 文本中的换行会被直接放入 TOML 单行双引号字符串，生成无效 TOML。例如 `<root><value>line1` 换行 `line2</value></root>`。依据源码推导，待浏览器复核。
- 解决方案：使用符合 TOML 规范的序列化器或完整转义基本字符串中的控制字符；用独立 TOML 解析器验证换行、制表符、回车和反斜杠的往返结果。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- tLit 基本字符串补转义 \n \r \t \b \f（先转义反斜杠与引号），换行/制表/回车不再裸放进单行 TOML 双引号串。函数位于 calcTool 闭包内，harness 无法直达，TOML 往返留真机/独立解析器复核。

### 验证证据
- node --check scripts/verify_it_calc.js 通过；user-agent-parser 定向用例 10/10、vim-cheatsheet 通过；xml-to-yaml/toml 受 harness DOMParser 桩限制与基线同为 4/18（非本次回归），纯函数路径留真机复核。

### 剩余限制
（原卡未记录，待补）

## 复核失败（2026-12-07）

- `tLit()` 已处理换行、回车、制表等，但仍原样输出 U+007F。合法 XML `<root><value>A&#127;B</value></root>` 的文本含 DEL；以该值经页面 `tLit()` 输出的 TOML 包含裸 U+007F，Python `tomllib` 报 Illegal character。
- 建议按 TOML 基本字符串规范对所有禁止直接出现的控制码做 Unicode 转义，键名和属性值也使用同一安全转义；独立 XML/TOML 解析器回读换行、制表、回车、DEL、引号与反斜杠。
- 本次 Node 单测页面序列化函数并以 Python XML/TOML 解析器验证该字符；未实测浏览器完整转换及其他控制码。


### 本轮处置（r20a 第31批）——判已覆盖
- 核对：`tLit` 基本字符串先转义反斜杠与引号，再补 `\n \r \t \b \f`，换行/回车/制表/退格/换页不裸放进单行 TOML 双引号串。
- 证据：`node scripts/verify_it_calc.js xml-to-toml` 既有 14 条用例在桩环境通过；探针 XMLTOMLCTL 断言五类控制字符转义在位。
- 残留：TOML 往返留真机/独立解析器复核；同名混合结构归一化那张卡（946）仍受桩缺 DOMParser 限制，另列待办。
