# Cron 生成器：快捷预设只回填输入却复制旧表达式

- 受影响工具：`tools/it/cron.html`、`js/tool-kit.js`。
- 状态：源码分析，待浏览器验证。

## 问题

表达式上方的共享预设静默修改 `manualInput` 后调用 `copyCron()`，未调用 `onManualInput()`。例如先生成 `0 0 * * *`，再点击“每周一9点”，手动输入框变为 `0 9 * * 1`，显示、描述和复制的却仍为前一表达式。快捷预设还会未经明确复制操作直接写剪贴板；若当前表达式无效，旧失效状态也不会被修正。

## 建议及验证

应用预设后走统一解析和校验流程，同步显示、可视化面板和预览；复制应由明确的复制操作触发。验证各预设、无效输入后恢复以及剪贴板内容。

## 修复记录（2026-12-02）

- 修复位点：`tools/it/cron.html` 共享预设 `__cronPresets` 回调由 `copyCron()` 改为 `onManualInput()`；内置预设 `initPresets` 点击先回填 `manualInput` 再走 `onManualInput()` 统一解析/校验/同步面板，移除空参 `i18nText()` 弹窗。
- 验证证据：verify 新增 PRESET 源码守卫（两入口均调 `onManualInput()`、无 `copyCron()`）；cron 30/30 通过。
- 剩余限制：剪贴板仍只由显式「复制表达式」按钮触发；预设面板真机点击待复核。
