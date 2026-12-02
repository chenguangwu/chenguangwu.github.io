# 倒计时：事件名称包含 NaN 或 Infinity 阻断初始化

## 问题

`tools/life/countdown.html` 的 `showResult()` 将事件名称和目标时间拼接后，对整个 HTML 文本查找 `Infinity` 或独立的 `NaN`，当用户事件名为 `NaN` 或含 `Infinity` 时误判为无效计算并提前返回。`setTarget()` 在此之前已保存新目标，但此分支位于清除旧定时器与启动新定时器之前：首次设置时不启动倒计时，已有目标时旧定时器可能继续按照新状态运行而目标区显示错误，刷新也会重复该问题。

源码分析，实际交互待浏览器复核；主工作区实现一致。

## 解决方案及验证

仅验证日期和数值，而不是搜索用户名称拼接后的文本；保证无效状态不会遗留旧定时器。覆盖事件名 `NaN`、`Infinity`、普通名称，以及首次设置、替换目标和刷新。
## 修复记录（2026-12-02）

### 原问题
- `showResult()` 把事件名与目标时间拼接后对整段 HTML 文本搜 `Infinity`/独立 `NaN`，事件名叫 NaN 或含 Infinity 时被误判无效并提前返回；该分支在清旧定时器/启新定时器之前，导致首设不启动、旧定时器按新状态残留。

### 修复位点
- `tools/life/countdown.html` `showResult()` 移除对拼接结果的 NaN/Infinity 正则拦截；日期/时间有效性已在 `setTarget()` 用 `isNaN(dt.getTime())` 校验，渲染只做转义（`ToolBox.escHtml`）后输出，随后正常清旧定时器并启动新定时器。

### 验证证据
- `scripts/verify_life_calc.js` 新增 CDNAME 守卫断言 showResult 段不再搜 NaN/Infinity；全量 life 748/748。

### 剩余限制
- 事件名 NaN/Infinity、普通名称在首次设置、替换目标与刷新场景真机复核。
