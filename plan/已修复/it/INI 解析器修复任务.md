# INI 解析器修复任务

- 工具页：`tools/it/ini-parser.html`
- 行业目录：`it`
- 汇总来源卡片：4 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-14-it-第604批-INI不可无损键名

# INI 转换：键名/节名不可无损往返时仍被静默改写结构

- 卡名：`INI解析-JSON字段含换行或分隔符导致结构变化`
- 工具：`tools/it/ini-parser.html`

## 复核定位
`checkName()` 只拦 `\r \n = [ ] :`，四类名称仍会被静默改写：
1. 以 `;` 或 `#` 开头 → 写回后整行被当注释丢弃；
2. 首尾有空白 → 回读时被 `trim()` 裁掉，键名对不上；
3. 空名 → 输出 `[]`/` = v`，回读结构错位。
（值含换行已由 `checkValue` 拦截。）

## 修复位点
`toIni()` 的 `checkName()` 扩展：空名、首尾空白、`^[;#]` 开头都直接抛错并给出原因；保留原有结构字符拦截。说明区 `formula-desc` 增补「只接受可无损往返的名称，否则报错而非静默改写」。

## 验证证据
- 新增 `INIKEY`：`{"#a":1," b ":2}` 走 `jsonToIni()`，`#err` 必须含「注释符开头」或「首尾空白」（旧实现静默生成 `#a = 1` / `b = 2` ⇒ BAD）。
- `node scripts/verify_it_calc.js ini-parser`：13/13 通过。

## 剩余限制
- 值里含 `;`/`#` 不会被误判（值不参与注释解析），故未拦；多行值仍走 `checkValue` 拒绝。

---

## 来源卡片 2：2026-12-14-it-第604批-INI失败清空与复制锁

# INI 转换：失败后旧结果仍留在输出区且可复制

- 卡名：`INI解析-转换失败后旧结果仍可复制`
- 工具：`tools/it/ini-parser.html`

## 复核定位
- `iniToJson()` / `doBeautify()` / `doMinify()` 的 catch 只 `setErr`，不清 `#output`，失败时页面仍显示上一次的转换结果；
- 复制按钮硬编码 `ToolBox.copyText(document.getElementById('output').textContent)`，无论是否成功都能复制。

## 修复位点
- 新增 `__iniOutValid`：`setOut()` 统一维护，只有非空且不是「等待…」提示时为 true。
- 三个 catch 分支补 `setOut('')`。
- 复制按钮改为 `onclick="copyOut()"`，`copyOut()` 在无效时给 toast 提示、不写剪贴板。

## 验证证据
- 新增 `INICOPY`：注入 `not json` 后 `jsonToIni()`，断言 `#output` 为空、`copyOut()` 未调用 `ToolBox.copyText`、`__iniOutValid===false`（旧实现三者皆不成立 ⇒ BAD）。
- `node scripts/verify_it_calc.js ini-parser`：13/13 通过。

## 剩余限制
- toast 在 harness 桩内为 no-op，未断言提示文案；真机未测。

---

## 来源卡片 3：2026-12-14-it-第604批-INI空节名

# INI 转换：顶层字段仍会落入前一节（空节名场景）

- 卡名：`INI解析-转换顶层字段落入前一节`
- 工具：`tools/it/ini-parser.html`

## 复核定位
`toIni()` 已把顶层标量先输出（避免跟在某节标题后被回读成该节成员），但空节名 `{"":{"x":1}}` 会输出 `[]` 再跟 `x = 1`，回读时「`[]`」被当作空节名、`x` 落到顶层 —— 结构变化且无任何错误。

## 修复位点
由 `checkName()` 的空名拦截覆盖：空节名在 `sections` 分支调用 `checkName(k)` 时直接抛「键名或节名不能为空」，转换中止并清空输出，不会再生成 `[]`。
（标量前置的既有逻辑保持不变，继续保证正常对象不会把顶层字段写进前一节。）

## 验证证据
- 新增 `INIEMPTYSEC`：注入 `{"":{"x":1}}`，断言 `#err` 含「不能为空」且 `#output` 为空（旧实现输出 `[]\n\nx = 1` ⇒ BAD）。
- `node scripts/verify_it_calc.js ini-parser`：13/13 通过。

## 剩余限制
- 未覆盖「数组元素为对象」时的节名推导（数组走索引键分支，不产生节名）。

---

## 来源卡片 4：2026-12-14-it-第604批-INI顶层重复键

# INI 解析：顶层重复键与同名节冲突静默丢失

- 卡名：`INI解析-重复键和节名冲突静默丢失`
- 工具：`tools/it/ini-parser.html`

## 复核定位
`assignKey()` 在节内重复键会给警告，但顶层分支只处理「顶层键与同名节冲突」，顶层标量重复（`a=1` 后 `a=2`）直接覆盖且 `parseIni.warnings` 为空 —— 用户看不到任何提示。

## 修复位点
顶层 else 分支增加 `hasOwnProperty` 判断：非对象同键已存在 → 追加「顶层重复键“k”：后值覆盖前值」（英文对应 `Duplicate top-level key`），由既有 `iniMsg()` 汇总到 `#err`。

## 验证证据
- 新增 `INIDUP`：输入 `a=1 / a=2 / [s] x = 1`，`iniToJson()` 后 `#err` 必须含「顶层重复键」（旧实现无警告 ⇒ BAD）。
- `node scripts/verify_it_calc.js ini-parser`：**13/13 通过**（4 条第604批新增全绿）。

## 剩余限制
- 警告粒度是键名，不带行号（解析器只做 `trim` 后逐行扫描，未保留行索引）。

---

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/ini-parser` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
