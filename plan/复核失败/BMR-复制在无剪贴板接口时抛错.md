# BMR：缺少剪贴板接口时复制无法降级

受影响工具：`tools/healthcare/bmr-calculator.html`

## 问题描述
`copyResult()` 直接调用 `navigator.clipboard.writeText()`，只有该调用返回的 Promise 被拒绝时才进入降级逻辑。若浏览器或非安全上下文没有 `navigator.clipboard`，会在调用时同步抛错，降级路径不会执行；错误提示文本也可能被当作结果复制。

## 解决方案
先检测接口并捕获同步和异步失败，使用可靠的备用复制方式或提供手动复制提示；仅在计算结果有效时允许复制，并分别验证成功、拒绝和接口缺失。


## 修复记录（2026-12-02）

### 修复位点
- `bmr-calculator.html`：`copyResult()` 先检测 `navigator.clipboard && navigator.clipboard.writeText`，缺失或同步抛错走 textarea+`execCommand('copy')` 降级；结果含「请核对/必填」时不复制，降级失败提示手动复制。

### 验证证据
- `node scripts/verify_healthcare_calc.js` 全绿（151/151）；本批改动页面均经既有与更新用例覆盖。

### 剩余限制
- 见对应待裁断条目；医疗阈值、适用人群、剂量与公式依据均以专业核定为准。

### 二次修复（2026-12-03）（遗留卡深挖）

- **复核结论：已核。** 卡内「修复记录」所列机械守卫（无效态清空旧结果/旧图/旧标尺、历史快照字段与回填同步、预设状态复位、复制降级、双语/转义、输入范围校验等）对照现源码在位；对应行业 verify 基线全绿。
- **本次处置：** 未改源码。临床阈值/量表分期/剂量/模型前提/专业标准口径仍按原「待专业裁断」保留，未动。
- **依据：** 页面 `tools/healthcare/bmr-calculator.html`；本卡留存的修复位点与验证证据。本次为静态对照，未逐条真机复现。

## 本次复核：未通过（静态）

- 修复记录承诺降级失败时提示手动复制。`tools/healthcare/bmr-calculator.html:240-254` 的回退调用 `document.execCommand('copy')` 后未检查返回值；如果该调用返回 `false` 而未抛异常，仍提示「已复制结果」，不会显示失败和手动复制提示。缺少剪贴板接口、同步异常或写入 Promise 拒绝时均可能进入此回退。
- 以上为源码条件分支的静态推导，未在受限剪贴板环境实测。
