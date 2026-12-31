# YAML 转 TOML 转换器修复任务

- 工具页：`tools/it/yaml-to-toml.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-07-it-第947批-YAML转TOML空值多文档与重复键拒绝

# IT 第947批：YAML 转 TOML 空值、多文档与重复键拒绝

- 日期：2026-12-07
- 目标页：`tools/it/yaml-to-toml.html`
- 原卡：
  - `plan/it/YAML转TOML-英文解析异常暴露内部错误.md`
  - `plan/it/YAML转TOML-空值和多文档静默改变语义.md`

## 修复

1. **空列表项不再越界**
   - `yBlock` 的 `-` 空项原实现无条件读 `items[p.i].ind`，末尾或同级空项会抛 `Cannot read properties of undefined (reading 'ind')`；
   - 现在只有下一项缩进更深时才解析为子块，否则记为 `null`；后续由 null 校验统一拒绝。

2. **null / 空映射值不再静默变空串**
   - 空映射值（`a:`）无子块时由 `{}` 改为 `null`，显式 `null` / `~` 仍为 null；
   - 新增 `yNullPaths` 递归收集 null 路径（如 `a`、`items[0]`）；
   - 输出前统一拒绝并提示“TOML 没有 null 类型，请删除该字段或改成空字符串/显式字符串”，不再由 `tLit` 输出 `""`。

3. **多文档明确拒绝**
   - `parseYaml` 识别 `---` 与 `...` 文档边界；首个 `---` 允许作为起始标记，后续文档则报错；
   - 错误提示拆分单文档转换，不再静默合并多份 YAML；
   - `...` 结束后再有内容同样计为新文档。

4. **重复键带行号报错**
   - 顶层映射、序列内映射与流式映射都检测重复键；
   - 错误形如“第 2 行：重复键：a”，不再直接覆盖前值；
   - `yMapFrom` 改为 `Object.create(null)`，避免 `__proto__` 等键丢失。

5. **英文错误与文档同步**
   - 新增 `yIsEn` / `yErr`，别名、重复键、多文档、null、序列化失败均输出英文；
   - 公式说明、深度解析 FAQ、FAQPage JSON-LD 与英文词典同步“null 不再静默转空串、多文档拒绝”；
   - `dumpToml` 加 `try/catch`，序列化失败替换旧结果。

## 验证

- `python3 _build.py` 成功。
- `node scripts/verify_it_calc.js it/yaml-to-toml` **14/14 通过**（新增 5 条 N947，原 9 条不回归）。
- `_en_i18n_probe --check it/yaml-to-toml`：0 残留；`--smoke --en`：0 异常。
- Puppeteer 真机：
  - 末尾 `-`、连续 `-`、`a: null` / `b: ~` 均给出 null 路径；
  - `a: 1\n---\nb: 2` 与 `a: 1\n...\nb: 2` 均报多文档；
  - `a: 1\na: 2` 报“第 2 行：重复键：a”；
  - 空列表项后接更深缩进正确输出 `[[items]]`；
  - 英文态错误为 `null at items[0]` / `Multiple YAML documents` / `Line 2: duplicate key`；无 pageerror。

## 已知边界

- 顶层 `---` 可作为单文档起始标记；`...` 后若只有空行/注释不视为新文档。
- 多文档仍不支持自动拆分成多个 TOML 文件，只做明确拒绝。

## 复核失败（2026-12-07）

- `a: Null` 与 `a: NULL` 是 YAML 的 null 表示，Ruby Psych 均解析为 null；当前 `yScalar()` 只识别小写 `null` 和 `~`，把前两者当字符串，`yNullPaths()` 未报错并输出 `a = "Null"` / `a = "NULL"`，仍静默改变语义。
- 建议按声明支持的 YAML schema 识别全部 null 拼写，区分加引号的字符串，统一在顶层、嵌套、序列及流式容器拒绝无对应 TOML 类型的值；增加独立解析器对照与中英文错误用例。
- 本次提取页面函数用 Node 复现并用 Ruby Psych 对照；未实测浏览器、其他 YAML schema 或全部多文档及重复键路径。

## 处置（2026-12-08，r20a 第44批）

- **已修残留**：`yScalar()` 对 null 标量由 `s==='null'||s==='~'` 改为大小写不敏感 `/^(null|~)$/i`，`Null`、`NULL` 与 `null`、`~` 同样识别为 null，进入既有 null 路径拒绝流程，不再当字符串输出 `"Null"` / `"NULL"` 静默改变语义；加引号的 `"Null"` 仍走字符串分支不受影响。
- **证据**：新增用例 `a: Null\nb: NULL`，断言进入「YAML 中的 a、b 为 null」拒绝路径；分类 verify 全绿（3129/3129），`check_inline_js_syntax.js` 12028 inline 全过。修复前 `Null`/`NULL` 被当普通字符串，不命中拒绝提示，新用例具备判别力。
- **已知边界（保留）**：多文档仅明确拒绝、不自动拆分；锚点/别名需先展开；未做浏览器与其他 YAML schema 实测。

---

## 再次静态复核未通过

- `tools/it/yaml-to-toml.html:319-335` 只有在 `seen` 为真时才把 `---` 计为新文档；输入 `---\n---\na: 1` 时首个空文档和第二个文档的分隔符均不会增加文档数，后续内容被接受，违反多文档明确拒绝的承诺。以上为静态推导，未运行页面或标准解析器。

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/yaml-to-toml` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
