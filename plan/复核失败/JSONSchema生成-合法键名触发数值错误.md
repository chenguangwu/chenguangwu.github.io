# JSON Schema 生成：合法键名触发数值错误

- 受影响工具：`tools/it/json-schema-generator.html`
- 问题：生成的 schema 高亮结果被当作数值文本扫描 `Infinity` 和独立的 `NaN`。例如合法输入 `{"Infinity":1}`，schema 属性名包含 `Infinity`，生成后显示数值无效错误；代码在检查前已更新 `lastSchema`，结果与操作状态可能不一致。源码分析，待浏览器复核。
- 解决方案：只校验 JSON 解析和实际数值，不扫描 schema 的文本内容；统一更新输出、树视图和可复制数据的状态。验证上述键名及启用示例时包含这类字符串的值。
## 修复记录（2026-12-02）

### 原问题
- schema 渲染文本被扫描 `Infinity` 和独立 `NaN`，键名 `"Infinity"` 触发「数值无效」误报；`lastSchema` 先于守卫更新，结果与操作状态不一致。

### 修复位点
- `tools/it/json-schema-generator.html` 移除输出/树视图/错误回显上的 Infinity/NaN 文本正则守卫，只校验 JSON 解析与实际数值；输出、树视图与可复制数据统一更新。

### 验证证据
- `INFKEY` 探针断言属性 `Infinity` 存在且输出无「无效值」；`it/json-schema-generator` 套件 15/15 通过。

### 剩余限制
- 键名/示例值含 `NaN` 的路径待复核。

## 静态复核（2026-12-04）

- 修复记录称校验实际数值，但 `tools/it/json-schema-generator.html:610-611,629-638` 解析后直接推断并保存 schema，未见非有限数检查；数字分支 `:392-403` 也未检查。合法 JSON 输入 `{"x":1e400}` 经 JavaScript 解析后为 Infinity，仍进入成功生成流程；勾选示例时该值进入 examples（`:398`），复制或下载通过 `JSON.stringify` 将它写成 null（`:695-704`）。这与记录的实际数值校验承诺不符。
- 以上为静态推导，未执行页面；数值范围和格式行为仍需进一步核验。
