# CSS 压缩_格式化_美化工具修复任务

- 工具页：`tools/it/css-minifier.html`
- 行业目录：`it`
- 汇总来源卡片：3 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：CSS压缩-扩展历史只记录美化并按美化恢复

# CSS 压缩：扩展历史只记录美化并按美化恢复

## 问题
`tools/it/css-minifier.html` 仅包装 `beautify()` 调用 `__css_minifierExtras()`，未包装 `minify()`；压缩操作不会进入扩展数据表、历史与 CSV 导出。扩展历史回填回调固定执行 `beautify()`，历史快照没有操作类型，无法恢复压缩结果。页面另有原生历史，其保存并恢复了操作类型；不与扩展历史混为一谈。

## 修复记录（2026-12-02）

- **问题**：扩展历史只埋点美化方向；回填回调写死 `beautify()`，压缩记录无法还原。
- **修复位点**：`tools/it/css-minifier.html`
  - 新增 `__cssLastOp`，包装 `minify()`（`__css_minifier_f1`）与 `beautify()` 同样在执行后调 `__css_minifierExtras()`；
  - 扩展记录写入 `rec.__tbOp`；回填回调按 `rec.__tbOp` 选择 `minify()` / `beautify()`，不再固定美化。
- **验证证据**：`scripts/verify_it_calc.js` 新增 `it/css-minifier` 源码形态用例 `CSSHIST`：断言 minify 已被包装、`__tbOp` 已记录、回填按操作分支；css-minifier 套件 18/18 通过。
- **剩余限制**：CSV 导出表的美化/压缩双记录在浏览器真机导出时复核；原生历史与扩展历史未做重复记录校验。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->

---

## 来源卡片 2：CSS压缩-规则条件中的calc加号空白被删除

# CSS 压缩：规则条件中的 calc 加号空白被删除

## 问题
`tools/it/css-minifier.html` 的 `minifyCssAll()` 把每个左大括号前的规则前导文本交给 `__cssSelector()`；后者无条件移除加号两侧空白。`@supports (width: calc(100% + 1px)){...}` 中的 `calc(100% + 1px)` 会变成 `calc(100%+1px)`，破坏 CSS calc 加法要求的空白，可能使条件规则失效；页面同时声称保留 calc 中的空白。
## 修复记录（2026-12-02）

### 原问题
- `__cssSelector()` 在选择器层面对整串做组合器/逗号空白压缩，未区分括号内表达式，连带删除了 `calc()`/媒体/条件表达式里必要的加减号空白。

### 修复位点
- `tools/it/css-minifier.html` `__cssSelector()`：先把括号片段摘出占位（`\u0001n\u0002`），只在括号外压缩 `,` `>` `+` `~` 两侧空白，最后还原括号片段；`@media`/`@supports`/`@container` 条件与选择器函数内表达式空白得以保留。

### 验证证据
- `scripts/verify_it_calc.js` 新增 `it/css-minifier` 行为用例：输入 `@supports (width: calc(100% + 1px)){.a{color:red}}`，压缩后断言仍含 `calc(100% + 1px)`；css-minifier 套件 18/18 通过。既有嵌套规则 calc 声明用例保持通过。

### 剩余限制
- 浏览器真机验证条件规则实际生效；多层嵌套括号与 `var()` 表达式的空白保留以单级括号正则为准。

---

## 来源卡片 3：CSS压缩-零单位替换破坏声明中的标识符

# CSS 压缩：零单位替换破坏声明中的标识符

## 问题
`tools/it/css-minifier.html` 的 `__cssDecls()` 对声明值用正则替换 `0px` 等，前缀只排除数字和小数点，未区分 CSS 标识符与数值 token。`@keyframes slide0px{...}.a{animation-name:slide0px}` 中动画名引用被压为 `slide0`，而 keyframes 名保持 `slide0px`，导致引用不匹配。
## 修复记录（2026-12-02）

### 原问题
- 零单位正则前置边界仅 `(^|[^0-9.])`，字母后接 `0px`（如 `slide0px`）也会被命中截断。

### 修复位点
- `tools/it/css-minifier.html` `__cssDecls()`：前置边界改为 `(^|[\s,;:(=\-+*/])`，即只在空白/分隔符/括号/操作符/负号边界替换；标识符内部的 `0px`/`0em`/`0rem`/`0pt` 原样保留。正常 `0px`、负数、自定义属性与函数参数保护口径不变。

### 验证证据
- `scripts/verify_it_calc.js` 新增 `it/css-minifier` 行为用例：输入含 `@keyframes slide0px` 与 `animation-name:slide0px`，压缩后断言 `animation-name:slide0px` 原样保留；css-minifier 套件 18/18 通过。

### 剩余限制
- 动画真机表现待浏览器复核；自定义属性（`--`）与 `calc()`/`var()` 内单位既有保护未改动。

---

## 再次静态复核未通过

- `tools/it/css-minifier.html:419-435` 将连字符视为零单位的合法前界，因此 `@keyframes slide-0px{from{opacity:0}to{opacity:1}}.a{animation-name:slide-0px}` 的声明值会被压成 `slide-0`，而关键帧名仍为 `slide-0px`，动画引用不再匹配；这违反标识符内部零单位原样保留的承诺。仅按正则静态推导，未运行页面。

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/css-minifier` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
