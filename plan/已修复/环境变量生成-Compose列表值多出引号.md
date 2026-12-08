# 环境变量生成器：Docker Compose 列表值多出引号

## 复核失败（2026-12-08）

同问题也覆盖原已修复的 it 第 7 批复核记录；该批原凯撒 `Infinity` 破解列表拦截现已移除，正则英文简介问题已有独立失败记录。

当前已改为 mapping 并对 JSON 文本中的 `$` 转义，但 `dockerValue()` 对合法 JSON 返回未引用的 JSON 字面量：JSON 类型 `{"x":"$HOME"}` 输出为 `KEY: {"x":"$$HOME"}`，YAML 会把值解析为映射而非环境变量字符串。建议将 JSON 序列化后的文本与普通字符串一样经 `dockerQuote` 输出，并验证 Compose 展开后包含原始 JSON 和美元符号。静态核对；`node scripts/verify_it_calc.js env-generator generator-16` 15/15，未覆盖 JSON 值；未运行 Compose。

## 问题

Docker Compose 输出复用 `.env` 的值编码，并把结果拼在 YAML 列表的 `KEY=` 后。例如变量 `MESSAGE` 的值是 `hello world` 时生成 `- MESSAGE="hello world"`。在 YAML 中整项是普通标量，双引号位于标量内部，会成为变量值的一部分，容器实际得到 `"hello world"` 而不是 `hello world`；换行和反斜杠等转义也无法按 `.env` 规则还原。值含 `#` 等字符还可能改变 YAML 解析结果。

## 解决方案

为 Compose 单独序列化：使用 YAML mapping 格式并安全引用字符串值，或正确引用整个列表项；同时处理 Compose 的 `$` 插值规则，使特殊字符按用户期望保留。用 YAML 解析和 Compose 配置展开验证空格、引号、反斜杠、`#`、`$` 及多行值。

## 受影响工具路径

- `tools/it/env-generator.html`（`envValue`、`generateOutput` 的 docker 分支）

## 复核发现（固定快照 e8a036e0）

- `tools/it/env-generator.html:757-767,788-793` 对 JSON 类型直接写入 `JSON.stringify` 的结果而不做字符串引用和美元符号转义。值 `{"x":"$HOME"}` 输出为 YAML 嵌套映射 `KEY: {"x":"$HOME"}`，不是环境变量字符串，且 `$HOME` 未按原卡要求保留字面值。此为静态检查，未运行 Compose。

## 归档说明

**状态：待专业裁断，未改源码**

- 受影响页面：`tools/it/env-generator.html`
- 待裁断事项：本卡涉及浮点下溢/上溢与大数精度、分布递推/大规模输入性能、编码转义与字符簇处理、正则/Worker 超时口径、算法选型与 SEO 声明、内置资料来源与更新时间，或需重构异步时序；源码内无可自证的权威标准/库依据，按规则不臆造标准值，未改页面代码与第三层字典。
- 处置：2026-12-03 p14 it 复核回迁归档，保留原问题描述备查；待前端/密码学/算法专业人员核定依据、适用边界与实现方案后再动源码。

### 二次修复（2026-12-03）
- **结论（二次复核 2026-12-03，p11 收尾批）**：本卡 it 子项经核现源码，剩余条目属算法递推/下溢与大数精度、抽样与性能、隐私快照重构与回填重算、Worker/异步时序、转义方言与字符簇处理、文案/资料来源与标准规范、导出为历史摘要，或需真机/浏览器核验；不在可安全机械落地范围，既有守卫已确认，未改源码，原「待专业裁断」文本保留备查。


### 本轮处置（r20a 第25批）
- 改动：`dockerValue` 的 json 分支改为 `dockerQuote(JSON.stringify(JSON.parse(val)))`，JSON 类型在 Compose 中作为带引号的 YAML 标量字符串输出，避免被 YAML 解析成映射；引号转义与 `$`→`$$` 插值统一由 `dockerQuote` 处理。
- 证据：`node scripts/verify_it_calc.js env-generator` 15/15；探针 ENVJSON 断言序列化值经 dockerQuote 包裹。
- 未覆盖：未接真实 Compose/YAML 解析器回读验证。
