# TOML 转 JSON 转换器修复任务

- 工具页：`tools/it/toml-to-json.html`
- 行业目录：`it`
- 汇总来源卡片：2 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-07-it-第943批-TOML转JSON非法输入拒绝-重复表与溢出

# IT 第943批：TOML 转 JSON 非法输入拒绝、重复表与浮点溢出

- 日期：2026-12-07
- 目标页：`tools/it/toml-to-json.html`
- 原卡：`plan/it/TOML转JSON-非法输入被接受并丢失内容.md`、`plan/it/TOML转JSON-浮点溢出静默变空及错误语言混杂.md`

## 修复

1. **整段值校验，不再只匹配前缀**
   - `a = "hello" junk` 报“第 1 行：值后存在多余内容”；
   - `a =` 报“值不能为空”，不再把缺失值输出为空串；
   - 单行/多行字符串、字面量串、数组、内联表均校验闭合符之后无尾随内容；
   - `truex`、`1junk` 等不再被前缀式解析接受。

2. **数字与 TOML 词法边界**
   - 十进制整数拒绝前导零：`01`/`09`/`+01` 报错；合法 `0`、`0x`、`0o`、`0b` 与 `0.1` 不受影响；
   - `1e999` 解析为 `Infinity` 时在解析阶段报“浮点数超出可表示范围”，不再由 `JSON.stringify` 静默变 `null`；
   - 保留安全整数外的原始字符串策略与 `__tomlBigInt` 警告。

3. **重复表定义**
   - 新增 `seenTables` 路径集合：同一普通表头 `[x]` 重复定义报错，不再合并覆盖；
   - `[[x]]` 数组表重复追加、先声明子表后补父表仍按 TOML 规范允许。

4. **Unicode 转义与转义字符**
   - `tUnescape` 支持 `\uXXXX` / `\UXXXXXXXX`，并校验长度与十六进制；
   - 非法转义、未完成反斜杠、未闭合字符串均明确报错，不再静默丢弃反斜杠。

5. **错误语言**
   - 新增 `tIsEn/tMsg/tErr`，解析错误前缀、行号与原因在英文态统一为英文（如 `TOML Parse failed: Line 3: duplicate table definition: x`）；
   - 中文态保留原中文提示；繁体页由构建转换。

## 验证

- `python3 _build.py` 成功。
- `node scripts/verify_it_calc.js it/toml-to-json` **23/23 通过**（新增 7 条 N943 用例）。
- `node scripts/_en_i18n_probe.mjs --check it/toml-to-json`：1 页，残留 0。
- `node scripts/_en_i18n_probe.mjs --smoke it/toml-to-json`：异常 0。
- Puppeteer 真机覆盖：
  - `a = "hello" junk` → 第 1 行值后多余内容；
  - `a =` → 值不能为空；
  - `a = 01` → 前导零拒绝；
  - 重复 `[x]` → 第 3 行重复定义的表；
  - `1e999` → 浮点超出范围；
  - `0xdead` / `9007199254740993` 正常输出 `57005` 与字符串大整数；
  - `"a\u0041"` → `aA`；
  - 英文态上述 5 类错误均为英文，无中文残留；
  - 无 pageerror。
- IT 全量：**2968/2973**，5 条失败为既有 `email-validator`、`msisdn-lookup`、`slugify`、`text-truncate`、`morse` 用例，与本次页面无关（已逐条核对记录）。

## 已知边界

- 合法 TOML 的 `inf`/`nan` 在 JSON 无对应类型，仍按原字符串输出；本卡只要求溢出数值不得静默变 `null`。
- 日期/时间仍按原字符串输出（JSON 无原生日期类型），与既有行为一致。

## 复核失败（2026-12-07）

- 普通表的重复检测未区分数组表各元素：`[[products]]`、`[products.details]` 后再创建第二个 `[[products]]` 并定义其 `[products.details]`，在第 7 行误报重复表；Python `tomllib` 正常解析两个子表。
- 建议以所属数组元素/容器身份隔离重复表登记，同时保留同一元素内及普通表重复拒绝；增加双元素嵌套表、深层数组表及非法重复的反向用例。Node 提取页面解析器实测该路径；两页分类 verify 39/39，未覆盖此合法情形，未做浏览器验证。

## 处置（2026-12-08，r20a 第46批）

- **已修残留**：重复表登记由全局路径键（`seenTables[完整路径]`）改为按父容器实例隔离（`WeakMap<parent, seenSet>`）。两个数组表元素各自的 `[products.details]` 属不同父容器，不再误判重复；同一元素内真正重复定义普通表仍拒绝。
- **证据**：新增 N943ARR 用例（双 `[[products]]` 各带 `[products.details]`），断言无「重复定义/解析失败」且 `name`/`color` 落盘；既有 N943DUP 同元素 `[x]` 两次仍报「重复定义的表」保持通过。分类 verify 3133/3133，inline 语法 12028 全过。
- **已知边界（保留）**：`inf`/`nan`、日期时间按原字符串输出；未做浏览器与导出实测。

---

## 来源卡片 2：TOML数组表嵌套字段被静默丢弃

# TOML 数组表的嵌套字段被静默丢弃

## 问题

解析嵌套表头时未进入数组表的当前元素。例如 `[[products]]` 下定义 `name = "A"`，随后用 `[products.details]` 定义 `color = "red"`，details 被挂在 JavaScript 数组的非索引属性上，JSON 序列化时消失。

## 解决方案

采用符合规范的本地 TOML 解析器，或正确定位数组表的当前元素；验证多个数组元素、嵌套表及嵌套数组表，确保结果完整且非法语法有明确提示。

## 受影响工具路径

- `tools/it/toml-to-json.html`
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- `parseToml()` 表头路径导航循环、普通键路径导航循环。
- 路径分段取值时，若该段已是数组表（`instanceof Array`），定位到其最后一个元素继续下钻；空数组报明确错误（「数组表为空，无法定位嵌套表/嵌套键」），不再把嵌套表/键挂到数组非索引属性上。

### 验证证据
- `node scripts/verify_it_calc.js it/toml-to-json` 16/16 通过（含新增 TOMLARR 探针断言数组末元素下钻在位）。

### 剩余限制
- 多元素数组下的多层嵌套表在桩内未逐项实跑；非法语法仍沿用既有 `lineErr` 抛错路径。

## 复核失败（2026-12-07）

- 两个元素各自定义同名子表的合法输入被拒绝：`[[products]]\nname="A"\n[products.details]\ncolor="red"\n[[products]]\nname="B"\n[products.details]\ncolor="blue"`，当前 JSON 与 XML 解析器均在第 7 行报重复表；Python `tomllib` 接受并返回两个各有 details 的元素。
- `parseToml()` 的 `seenTables` 仅以完整路径为键，没有区分所属数组元素，导致跨元素误判。建议按当前数组元素身份或对应容器维护已定义表状态，仍拒绝同一个元素内真正重复定义；同时覆盖多层数组表、普通表重复及特殊键。
- 本次提取两个页面的解析函数做 Node 样例对照，分类 verify 两页 39/39；未验证真实浏览器与导出。

## 处置（2026-12-08，r20a 第46批）

- **已修残留**：`seenTables` 全局路径键改为按父容器实例隔离登记（WeakMap），跨数组元素的同名子表放行；同元素内真正重复普通表仍拒绝。
- **证据**：N943ARR / N944ARR 双元素各带 `[products.details]` 用例通过；分类 verify 3133/3133，inline 语法全过。
- **已知边界（保留）**：多元素数组下多层嵌套表未逐项实跑；非法语法沿用既有 lineErr 抛错路径；未做浏览器/导出实测。

---
