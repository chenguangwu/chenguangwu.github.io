# XML 转 YAML 特殊文本输出无效

## 复核失败（2026-12-07）

- 页面 `yNeedQ` 未对所有可能被 YAML 解析器解释的字符串加引号。XML 文本 `Null`、`~` 输出为 `root: Null`、`root: ~`，Ruby Psych 回读均为 null；文本 `"hello"` 输出后回读为 `hello`，丢失原有引号。`yes` 在 Psych 中回读为布尔值。
- 建议对 XML 来源的所有字符串统一使用符合 YAML 规范的双引号及转义序列化，覆盖控制字符、引号和反斜杠；通过独立 YAML 解析器回读断言字符串类型和内容。
- 本次提取页面实际序列化函数验证，`*missing`、换行和普通反斜杠样例通过；未进行浏览器端到端验证，未覆盖全部 YAML 解析器及字符。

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


### 本轮处置（r20a 第31批）
- 改动：`yNeedQ` 补入 YAML 1.1/1.2 会被解释为 null/布尔的裸标量：`~`、大小写 null、yes/no/on/off；连同既有别名/保留前缀、内嵌换行/回车/制表判定一并加双引号。`yVal` 对加引号串转义反斜杠、引号与控制字符。
- 证据：`node scripts/verify_it_calc.js xml-to-yaml` 10/10；探针 XMLYAMLQ 断言 ~/yes/on 等纳入加引号判定。
- 残留：未用标准 YAML 解析器回读断言字符串类型；未覆盖全部解析器与字符。
