# design 第40批：SVG 压缩占位符/文本空格/CDATA、文字阴影三位色、动画呼吸预设

日期：2026-11-30
状态：已修复、已本地提交（未推送）

## 本批 5 个任务

1. SVG 压缩：内部占位符与用户文本冲突
2. SVG 压缩：删除有意义的文本节点空格
3. SVG 压缩：误删 CDATA 内的注释样式文本
4. CSS 文字阴影：预设简写颜色解析错误
5. CSS 动画生成：呼吸预设引用不存在的动画

## 修复内容

### 1–3：`tools/design/svg-minifier.html`

- 占位符改为按输入动态生成：从 `___TB_PRESERVE_` 起，只要输入中出现就追加下划线，确保不会与用户字面文本冲突；恢复按倒序还原嵌套保护块。
- 空白压缩前整段保护 `<text>`、`<style>` 与 `<![CDATA[...]]>`：`text` 与 `tspan` 之间的词间空格、`style` 内 CSS 空白、CDATA 原文全部保留；注释规则只作用于保护块之外的真正 XML 注释。
- 保留原有内部 DTD 子集保护，避免 `<!ENTITY x "A  B">` 的空白被折叠；压缩结果仍可被 XML 解析。
- 验证：用户字面 `___TB_PRESERVE_0___` 保持原样、多个 `xml:space="preserve"` 节点同时恢复、`<tspan>Hello</tspan> <tspan>world</tspan>` 词间空格保留、`style` 双空格保留、CDATA 内 `<!--b-->` 不被删除、真实 XML 注释仍移除。

### 4：`tools/design/css-text-shadow.html`

- 新增 `normalizeHex()`：统一识别 3 位与 6 位 HEX（可带 `#`）并展开为小写六位；`hexToRgb()` 改为先规范化，失败返回 `null`，不再静默变黑。
- `syncColor()` / `syncTextColor()` 接受三位输入，规范化后回填颜色选择器与文本输入。
- 预设应用时逐层规范化颜色，`#fff/#ccc/#bbb/#aaa/#333/#000` 全部正确展开；`layerToCss()` / `buildShadowStr()` 遇非法色返回空并在输出区显示“颜色格式无效”，而不是生成 `rgba(0,0,0)`；收藏入口也拒绝非法颜色。
- 验证：3D 立体输出 `rgba(204,204,204,1)`/`rgba(187,187,187,1)`/`rgba(170,170,170,1)`，浮雕白色为 `rgba(255,255,255,1)`，手动 `#abc` 回填 `#aabbcc`，非法色显示错误。

### 5：`tools/design/css-animation-generator.html`

- 动画字典新增 `breathing`（呼吸悬浮）：`0%/100% translateY(0) scale(1)`、`50% translateY(-6px) scale(1.04) opacity(.85)`。
- “呼吸悬浮”预设从不存在 `zoom-in-out` 改为 `breathing`。
- `selectAnim()` 先校验 `animations[name]`，未知键返回 `false` 且不改当前动画；预设处理器检查返回值，失败时提示并停止应用参数、不标记选中。
- `generatePlainCode()` 增加防御：未知动画返回注释代码，不再读取 `undefined.keyframes` 抛错。
- 验证：呼吸预设点击后预览 `animation-name=breathing`，代码包含 `@keyframes breathing` 与 `scale(1.04)`，未知动画被拒绝且当前动画不变，复制代码接口正常。

## 验证

- 真机 Puppeteer：15/15 PASS。
- `node scripts/verify_design_calc.js`：412/412。
- 英文探针：3 页 0 残留。
- `python3 _test_static.py`：0 失败 0 告警。
- 内联 JS：12019 个脚本全部语法正确。
- 死链：16831 文件 / 166816 内链，0 死链。
- 资产完整性：0 死链 / 0 `lang` 缺失 / 0 重复 id。
- 中文态 `data-zh` 还原：PASS。
- 加固标记：4940 页，替换区内违规 0。
- `python3 _build.py`：成功，构建产物随提交；构建后复查压缩监听、文字阴影规范化与动态占位符均存活。

## 备注

- SVG 压缩为保护文本语义，不再压缩 `<text>` / `<style>` 内部空白，整体压缩率会略低于纯全局折叠，但不会改变显示内容。
- 仍按用户偏好只做本地提交，不执行 `git push`，不跑全量 `run_gates.py`。

## 复核失败（静态核对，未实测）

- 文本空格：`tools/design/svg-minifier.html:300-303,318-323` 不保护命名空间前缀文本，启用空白压缩时合法输入 `<s:svg xmlns:s="http://www.w3.org/2000/svg"><s:text><s:tspan>Hello</s:tspan> <s:tspan>world</s:tspan></s:text></s:svg>` 的词间空格被删除。
- CDATA：`tools/design/svg-minifier.html:300-306,325-328` 对输入 `<svg xmlns="http://www.w3.org/2000/svg" xmlns:s="http://www.w3.org/2000/svg"><s:text><![CDATA[a<!--b--><text>]]></s:text><text>X</text></svg>` 先将 CDATA 内字面 `<text>` 跨越后续节点保护，导致完整 CDATA 无法匹配保护；启用移除注释时随后删除其中的 `<!--b-->`。

---

## 修复记录（2026-12-02）

### 原问题 1：命名空间前缀文本的词间空格被压缩
- **核验**：原文本块正则 `<text\b[^>]*>…</text>` 只匹配无前缀标签，`<s:text>/<s:tspan>` 不被保护；启用空白压缩后 `</s:tspan> <s:tspan>` 之间的词间空格被 `>\s+<` 折叠删除。
- **修复位点**：`tools/design/svg-minifier.html` 文本/样式块正则改为兼容可选命名空间前缀 `<(?:[A-Za-z_][\w.-]*:)?text\b…</(?:…:)?text>`，style 同理；前缀标签内部空格在压缩前整段占位、压缩后原样还原。
- **验证证据**：探针 `SVGNS OK` 同时断言前缀文本词间空格保留；node 独立复算 `<s:tspan>Hello</s:tspan> <s:tspan>world</s:tspan>` 输出空格未被折叠。分类门禁 469/469。

### 原问题 2：CDATA 内字面标签跨越匹配，注释被误删
- **核验**：原保护顺序为 text → style → CDATA。文本块正则会从 CDATA 内部的字面 `<text>` 起、贪婪匹配到后续真实 `</text>`，把 CDATA 切散；CDATA 正则随后无法整体占位，`<!--b-->` 落在保护块之外被注释移除规则删除。
- **修复位点**：保护顺序调整为 **CDATA 最先**，再保护 text、style；CDATA 内部字面标签在占位阶段即被整体封存，后续文本/样式正则无法跨越。
- **验证证据**：探针 `SVGNS OK` 断言 CDATA 内 `<!--b-->` 完整保留；node 独立复算该用例输出 CDATA 原文未被改动。既有 `P 1`（preserve 双空格）、`D 1`（DTD 实体保护）、注释/空白压缩字节数用例仍通过。

### 范围外核验
- 复核两条均指向 `svg-minifier.html`；`css-text-shadow.html` 三位色规范化、`css-animation-generator.html` 呼吸预设/未知动画拒绝本卡无新增复核点，既有相关用例仍通过，未改动其逻辑。

### 剩余限制
- 占位符冲突仍按输入动态追加下划线；极端嵌套保护块的还原顺序为倒序，已覆盖既有回归用例。
- 未跑全量门禁 `run_gates.py`、未 push（按用户偏好，待明确通知）。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->

## 复核发现（静态）
- SVG 删除注释：输入 `<svg xmlns="http://www.w3.org/2000/svg"><!-- <text> --><text>X</text></svg>` 时，`tools/design/svg-minifier.html:303-309` 从注释内的 `<text>` 跨至真实结束标签并整体保护，`:328-330` 恢复时保留真实注释，与本卡声称移除真实 XML 注释不符。未运行浏览器。
