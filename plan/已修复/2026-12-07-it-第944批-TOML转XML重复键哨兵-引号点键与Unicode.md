# IT 第944批：TOML 转 XML 重复键拒绝、带引号点键与 Unicode

- 日期：2026-12-07
- 目标页：`tools/it/toml-to-xml.html`
- 原卡：`plan/it/TOML转XML-重复键被静默覆盖.md`、`plan/it/TOML转XML-带引号键与Unicode转义解析错误.md`

## 修复

1. **复用第943批的严格 TOML 解析层**
   - 把 `toml-to-json` 已验证的 `tVal` / `tUnescape` / `tSplitTop` / `tDepth` / `tOpenTriple` / `tKeyName` / `parseToml` 移植到 XML 页；
   - 同表重复键、重复表头、点路径与已有标量/表/数组冲突均在解析阶段报错，不再后值覆盖前值；
   - 不同表同名键、数组表追加、先声明子表后补父表仍按规范允许；
   - 空值、尾随 junk、前导零、非法转义、`1e999` 等非法值统一拒绝。

2. **带引号点键与真正点路径分离**
   - 赋值键和表头都先用 `tSplitTop(key,'.')` 再 `tKeyName`；
   - `"a.b" = "x"` → `<a.b>x</a.b>`（一个键名，XML 名称允许点号）；
   - `a.b = "x"` → `<a><b>x</b></a>`（嵌套表）；
   - `["a.b"]` 表头同样保持单键。

3. **Unicode 与转义**
   - `tUnescape` 支持 `\uXXXX` / `\UXXXXXXXX`，非法长度/非法转义/未闭合字符串明确报错；
   - `name = "a\u0041"` 输出 `aA`。

4. **XML 名称不可逆映射提示**
   - 新增 `__xmlNameWarnings`：键名被 `xmlName` 清洗（如 `"a b"` → `a_b`）时，在结果上方列出“原键 → 映射名”，并提示原键名不可逆；
   - 点号、CJK 等 XML 合法字符保持不变，不产生多余警告。

5. **错误与结果语言**
   - `tIsEn/tMsg/tErr`：英文态错误为 `Parse failed: Line 2: duplicate key: name` 等；
   - 结果标题、空态提示同步为 `XML output` / `Please enter TOML text`；
   - `toml-to-json` 同步结果标题与空态英文（不改解析行为）。

## 验证

- `python3 _build.py` 成功。
- `node scripts/verify_it_calc.js it/toml-to-xml` **16/16 通过**（新增 5 条 N944 用例）。
- `node scripts/verify_it_calc.js it/toml-to-json` **23/23 通过**（标题/空态改动未回归）。
- `_en_i18n_probe --check/--smoke` 两页均为 0 残留 / 0 异常。
- Puppeteer 真机：
  - `name` 重复 → 第 2 行重复键；
  - `"a.b"` → `<a.b>` 且 `DOMParser` 无 `parsererror`；
  - `a.b` → 嵌套 `<a><b>`；
  - `"a\u0041"` → `aA`；
  - 重复 `[x]` → 第 3 行重复定义的表；
  - `[a]`、`[b]` 同名 k 正常输出 `<root>` 两段；
  - `["a.b"]` → `<a.b>`；
  - `"a b"` → 中文/英文均出现映射警告与 `<a_b>`；
  - 英文错误全英文、无 pageerror。

## 已知边界

- XML 名称清洗仍会改变含空格、数字开头等非法字符的键名；本次已显式警告，未改变既有清洗规则。
- 日期/时间与非有限浮点仍按字符串输出，沿用既有 TOML→XML 语义。

## 复核失败（2026-12-07）

- 复用的解析层在两个 `[[products]]` 元素分别声明 `[products.details]` 时，以全局路径判重误拒绝第二个子表；Python `tomllib` 接受该输入，JSON 页同样复现。
- 建议按数组元素对应容器维护表定义状态，并同时测试同元素内重复表仍拒绝、多层数组及 XML 完整输出。本次 Node 提取页面解析器验证，分类 verify 两页 39/39；未实测浏览器或 XML 最终序列化。

## 处置（2026-12-08，r20a 第46批）

- **已修残留**：与 943 同一解析层，重复表登记改为按父容器实例隔离（`WeakMap<parent, seenSet>`），跨数组元素的同名子表不再误判重复；同元素内重复普通表仍拒绝。
- **证据**：新增 N944ARR 用例（双 `[[products]]` 各带 `[products.details]`），断言无「重复定义/解析失败」且 `name`/`color` 落盘。分类 verify 3133/3133，inline 语法全过。
- **已知边界（保留）**：XML 名称清洗仍改变非法字符键名（已显式警告）；日期时间/非有限浮点按字符串；未做浏览器与序列化回读实测。
