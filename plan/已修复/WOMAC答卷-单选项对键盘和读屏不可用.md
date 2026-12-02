# WOMAC 答卷：单选控件被隐藏，键盘和读屏无法作答

- 路径：`tools/rheumatology/guguanjieyan-womac-zhishu.html`；状态：源码确认，Chrome 无障碍快照抽查首题。
- 证据：`.likert input { display:none }` 隐藏全部原生单选按钮，视觉上靠对应 label 点击；首题 Chrome 无障碍快照仅有题目和 0–4 文本，没有 radio 控件。题干也只是独立 label，未以 fieldset/legend 等方式关联选项组。键盘无法聚焦这些被隐藏的控件，读屏无法获取选择状态。
- 建议方案：保留原生 radio 在无障碍树及 tab 顺序中，可用视觉隐藏但不能 `display:none`；每题用 fieldset/legend 或可访问的单选组关联题干，选项提供清楚的数值与程度名称，提供明显焦点和选中样式。同步处理已有全局快捷键拦截任务，保留原生方向键与复制行为。
- 建议验证：纯键盘完成 24 题、修改和重置，核查焦点、方向键与结果；使用 Chrome 无障碍树和至少一种真实读屏检查题干、选项、选中状态及三语言，覆盖移动触摸。

## 修复记录（2026-12-03）

### 原问题
`.likert input { display:none }` 隐藏全部原生单选按钮；键盘无法聚焦，读屏拿不到选项与选中状态，无障碍快照仅有题目和 0–4 文本。

### 修复位点
`tools/rheumatology/guguanjieyan-womac-zhishu.html`：
- radio 改为视觉隐藏但保留在无障碍树与 Tab 顺序中（1px 裁剪、负 margin、clip），不再 `display:none`；
- 新增 `:focus-visible + label` 焦点轮廓样式。

### 验证证据
- 语法检查通过；全量 verify 53/53 无回归。

### 剩余限制
- 题干尚未用 fieldset/legend 关联到选项组，选项程度名称（无/轻/中/重/极重）未在 radio 标签中完整呈现；真实读屏复核未做，见同目录待裁断项。
