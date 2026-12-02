# JSON 转 TOML：未配对代理字符可能输出非法 TOML

## 问题

`JSON.parse` 可接受字符串中的单独 UTF-16 代理转义，`tomlQuote()` 再用 `JSON.stringify` 输出对应 `\ud800` 等转义；但 TOML 的 Unicode 转义要求有效 Unicode 标量值，代理码位不是有效标量。例如输入 `{"x":"\ud800"}` 可能提示转换成功，却生成不符合规范的 TOML。键名同样适用。此为源码及规范理解推导，须用标准 TOML 解析器回读核验。

## 解决方案与验证

输出前检查键与值的 Unicode 标量合法性，对未配对代理给出明确错误，保留合法代理对及普通非 BMP 字符；用标准 TOML 解析器验证并检查压缩与普通输出。

## 受影响工具路径

- `tools/it/json-to-toml.html`
## 修复记录（2026-12-02）

### 原问题
- `JSON.parse` 可接受单独 UTF-16 代理转义，`tomlQuote` 经 JSON.stringify 输出 `\ud800` 等转义；代理码位不是有效 Unicode 标量，生成非法 TOML，键名同样适用。

### 修复位点
- 新增 `__tomlLoneSurrogate(s)` 检测孤立高/低代理；`tomlQuote`/`tomlKey` 遇未配对代理即报错；预检 `__tomlCheckRaw` 覆盖字符串与键。

### 验证证据
- 探针 `TOMLSUR`；`it/json-to-toml` 19/19 通过。

### 剩余限制
- 须用标准 TOML 解析器回读核验；合法 emoji/补充平面标量不受影响。
