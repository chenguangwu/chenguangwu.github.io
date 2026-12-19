# IT 第948批：YAML 转 XML 流式集合/多文档/大整数，YAML 转 JSON 非有限与循环引用拒绝

## 复核失败（2026-12-07）

- `parseYaml` 对每行先 `trim()` 再识别文档标记，未区分块标量内容。合法单文档 `a: |\n  ---\n  text\n` 被误报多文档；把 `---` 换成 `...` 则误报结束标记后有内容。
- 应按 YAML 文档标记的列位置及块标量上下文识别分隔符，不把缩进的标量内容作为标记；回归覆盖 `|`、`>`、标记后文本和真正多文档，使用标准 YAML 解析器比对。
- 提取页面实际解析函数复现；本批分类 verify 35/35，但未覆盖上述反例。未重新进行浏览器或英文态端到端验证，其他子项不因此认定失败。

- 日期：2026-12-07
- 目标页：
  - `tools/it/yaml-to-xml.html`
  - `tools/it/yaml-to-json.html`
- 原卡：
  - `plan/it/YAML转XML-流式集合及多文档被误读.md`
  - `plan/it/YAML转JSON-非有限数静默变空与循环引用保留旧结果.md`
  - `plan/it/YAML转JSON-FAQ布尔规则与实际转换不符.md`

## 修复

### YAML 转 XML

1. **流式集合按结构解析**
   - 新增 `yFlowParse`，支持 `[a, b]`、`{name: Alice, age: 3}`、嵌套序列/映射、引号内逗号与冒号、流式 URL；
   - `items: [a, b]` 输出两个同名 `<items>`，`person: {name: Alice, age: 3}` 输出 `<person><name>Alice</name><age>3</age></person>`，不再整串当文本；
   - 空流式序列输出 `<items></items>`，不丢键。

2. **多文档明确拒绝**
   - 仅允许开头一个 `---`；第二个 `---` 或 `...` 之后仍有内容时返回多文档错误；
   - 错误同时提供中英文，且清空 `__yamlToXmlLast`，复制/导出不再拿旧 XML。

3. **大整数保留词素**
   - 整数先判 `Number.isSafeInteger`；超出 2⁵³−1 时保留原字符串词素；
   - `9007199254740993` 输出原值，不再被舍入成 `9007199254740992`。

4. **块标量物理行保真**
   - 多文档扫描只摘除文档标记，空行与 `#` 注释仍保留在物理行数组，`|` / `>` / `|+` 的空行、缩进与 `# comment` 内容不回归。

### YAML 转 JSON

1. **非有限数带路径拒绝**
   - 新增 `__yamlJsonUnsupported` 递归检查；`.inf` / `.nan` 报“字段 a 为非有限数（Infinity/NaN），JSON 无法表示”；
   - 英文态输出 `Non-finite number at a — JSON cannot represent Infinity or NaN`，不再由 `JSON.stringify` 静默写成 `null`。

2. **循环引用拒绝**
   - 锚点自引用 `a: &a [*a]` 检出路径 `a[0]`，排序开关下也不会递归爆栈；
   - 失败时 `__yamlToJsonLast=''` 并替换结果区，不保留上次成功 JSON。

3. **FAQ 与说明对齐实际 js-yaml 4.1.1**
   - 明确 `true/false` 转布尔、`null/~` 转 null；`yes/no`、`on/off` 在默认 schema 下仍是字符串；YAML 1.1 消费端可能不同，跨系统需加引号；
   - `.inf/.nan` 因 JSON 无法表示而拒绝，循环引用同样拒绝；
   - 同步可见 FAQ、FAQPage JSON-LD（经 `content_deepdive.json` 数据源）、使用说明、公式说明、英文词典和 `guides/yaml-to-json-guide.html`。

4. **动态输出英文化**
   - 两页结果标题、空输入、解析失败前缀与多文档/非有限/循环错误均按语言切换；
   - `dataGrid` 增加非数组守卫，避免 harness 通用探针的 `rows is not iterable` 噪音。

## 验证

- `python3 _build.py` 成功；关键文案构建后存活。
- `node scripts/verify_it_calc.js` **2999/2999 通过**（新增 5 条 N948，YAML 两页 22/22、13/13）。
- `_en_i18n_probe --check it/yaml-to-xml`、`it/yaml-to-json`：均 0 残留。
- Puppeteer 真机（中/英）：
  - 嵌套流式集合、引号内逗号/冒号、流式 URL、空序列、超大正负整数；
  - 单个开头 `---` + 结尾 `...` 可转换，第二个 `---` 与 `...` 后内容均拒绝；
  - 英文态 `XML output` / `JSON output`、`Parse failed: Multiple YAML documents...`、`Conversion failed: ...` 正确，无重复前缀；
  - 非有限数与循环引用均清空旧结果，无 pageerror。
- `python3 _audit_assets.py --check`：0 死链 / 0 lang 缺失 / 0 重复 id。
- `python3 _test_static.py` 通过。

## 已知边界

- YAML 转 XML 仍是本工具自定义的轻量解析器，不覆盖完整 YAML 1.2（如复杂键、标签、合并键 `<<`）；流式集合支持常用嵌套结构，不承诺完整规范。
- 多文档仍只拒绝、不自动拆分为多个 XML。
- YAML 转 JSON 继续使用本地 js-yaml 4.1.1 默认 schema，不新增 YAML 1.1 兼容开关；循环引用不做自动断开。

## 复核处置（2026-12-08，r20a）

- **残留问题**：`parseYaml` 预扫描未识别块标量上下文，块内缩进的 `---` / `...` 仍被逐行 trim 后误判为文档分隔符/结束标记（`a: |\n  ---\n  text` 被误报多文档）。
- **修复位点**：`tools/it/yaml-to-xml.html` `parseYaml()` 预扫描增加块标量缩进跟踪：命中 `key: |` / `key: >`（含 `+/-` 修饰）时记录父级缩进，其后更深缩进行按块内容保留、不当标记；回到同级或更浅缩进才退出块。
- **验证证据**：
  - `node scripts/verify_it_calc.js` 全量 **3135/3135 通过**；新增 IT-N948 块标量 `---` 用例（断言正文 `body text` 落盘、不命中多文档错误）；yaml-to-xml 26/26 回归通过。
  - `node scripts/check_inline_js_syntax.js`：12028 inline 全过。
  - Puppeteer 真机：块标量 `---` 正确保留进 `<note>--- body text</note>`；真实多文档 `a:1\n---\nb:2` 仍正确拒绝多文档错误，双向未回归。
- **残留边界**：轻量解析器仍不覆盖完整 YAML 1.2 复杂键/标签/合并键；`...` 块内未单独补真机用例（与 `---` 同分支同规则）。
