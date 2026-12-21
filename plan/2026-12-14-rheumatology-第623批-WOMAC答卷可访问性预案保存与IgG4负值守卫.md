# 2026-12-14 rheumatology 第623批：WOMAC 答卷可访问性/预案保存/语言重建，IgG4 补体负值守卫

## 处置卡
- `IgG4-零值被替换及零分母显示零比值.md`（card 19，igg4-level）
- `WOMAC-语言切换未更新动态答卷与结果.md`（card 33，womac）
- `WOMAC答卷-单选组缺少题干和程度名称.md`（card 34，guguanjieyan-womac-zhishu）
- `WOMAC答卷-预设未保存且缺少存储提示.md`（card 35，guguanjieyan-womac-zhishu）

## 问题与修复位点

### 1. igg4-level 补体 C3 负值守卫（card 19）
- 问题：C3 校验仅判非有限数（`!isFinite`），负值（如 -1.3）可通过并进入下游判读；零分母显示零比值的既有口径保持。
- 修复：C3 非法条件改为 `!isFinite(c3)||c3<0`，提示「C3 必须为不小于 0 的有效数值，或留空」；英文分支同步。
- 位点：`tools/rheumatology/igg4-level.html` 计算函数校验段。

### 2. womac 语言切换重建（card 33）
- 问题：24 项下拉、结果、图表、导出仅在初始化按一种语言生成；切换 `?lang=en-US` 后已选分值与动态文案不刷新。
- 修复：新增 `rebuildWomacSelects()`：先保存各下拉当前值，按当前语言重建三组下拉，回填已选分值后重算；注册 `toolbox:langchange` 监听。
- 位点：`tools/rheumatology/womac.html` 下拉模板生成段之后。

### 3. guguanjieyan-womac-zhishu 单选组可访问性（card 34）
- 问题：题干与选项为独立 `<label>`，未与单选组关联；选项只显示 0–4 分值，无程度名称。
- 修复：每组改为 `<fieldset class="question-row" role="radiogroup" aria-label="题干">`，`<legend>` 承载题干；选项标签显示「分值 + 程度名」（无/轻度/中度/重度/极重度，英文态 None/Mild/Moderate/Severe/Extreme，按当前语言取词）。CSS 同步由 flex 行改为 fieldset/legend 样式。
- 位点：`tools/rheumatology/guguanjieyan-womac-zhishu.html` 的 `renderQuestions()` 与样式块。

### 4. guguanjieyan-womac-zhishu 预案保存与存储提示（card 35）
- 问题：`applyWomacPreset()` 直接置 `checked` 后只调 `calc()`，不派发 `change`、不写 localStorage，刷新后预案答卷丢失或恢复旧答案；存储异常被静默吞掉，页面未说明答卷保存范围与清除方式。
- 修复：
  - 预案置位后对每个单选派发 `change` 事件并调用 `__womacSave()`（与 change 监听、底部 per-id 存储层一致）；
  - `__womacSave()` 捕获到存储异常时弹出 warning 提示；
  - 说明框补注：答卷仅保存在本机浏览器 localStorage、不上传服务器，「重置」或清除本站点浏览器数据即可删除；
  - 注册 `toolbox:langchange` 调用 `__womacRebuild()`（保留已选答案重建）。
- 位点：同页面预案函数、`__womacSave()`、说明框、DOMContentLoaded 段。

## 验证证据
- `node scripts/verify_rheumatology_calc.js`：99/99 全绿（基线 96，新增：igg4 C3 负值拦截用例；WOMAC 可访问性/预案保存/语言重建源码探针 `WOMACACC OK`、`WOMACLANG OK`）。
- 构建后 `Select-String` 复查：`role="radiogroup"`、`rebuildWomacSelects`、`__womacSave()`、`toolbox:langchange` 均存活。
- 未覆盖：未跑真机浏览器；24 项题面英文译文缺口、两页 WOMAC 分级口径一致性（cards 31/32）属专业/产品口径，另移待裁断。
