# XML 转 YAML 特殊文本输出无效

**受影响工具路径：** `tools/it/xml-to-yaml.html`

**问题：** YAML 字符串判断未覆盖别名等前缀和换行，例如 XML 内容 `*missing` 输出为 YAML 别名引用，包含换行的文本也可能输出未经缩进的第二行，无法可靠还原原始字符串。

**解决方案：** 使用可靠的 YAML 序列化方式，完整处理引用、转义和多行文本；用标准解析器回读验证特殊前缀、换行和反斜杠。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- yNeedQ 覆盖别名/保留前缀 * & ? 及内嵌换行/回车/制表；yVal 对加引号串转义反斜杠、引号、\n \r \t，避免 `*missing` 被当 YAML 别名、多行文本第二行裸排。

### 验证证据
- node --check scripts/verify_it_calc.js 通过；user-agent-parser 定向用例 10/10、vim-cheatsheet 通过；xml-to-yaml/toml 受 harness DOMParser 桩限制与基线同为 4/18（非本次回归），纯函数路径留真机复核。

### 剩余限制
（原卡未记录，待补）
