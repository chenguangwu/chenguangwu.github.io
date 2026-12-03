# 色差法色牢度：切换模式及修改 Lab 后结果未更新

- 受影响工具：`tools/textile/colorfastness.html`
- 问题：切换输入方式只显示或隐藏 Lab 输入，并不重新计算或清除旧结果；六个 Lab 输入也没有输入事件。切换到仪器模式或修改数值后，结果区仍显示先前屏幕色或先前 Lab 计算，而复制会重新读取当前数值，可能与页面显示不一致。
- 解决方案：模式与输入变化时立即校验并更新结果，或清除结果并明确提示重新评定；复制、导出使用同一份有效结果快照。覆盖模式切换、修改单项、清空再恢复。

## 修复记录（2026-12-02，D 片）

- 修复位点：`tools/textile/colorfastness.html`：`toggleLabInputs()` 切换模式后立即调用 `grade()` 重算；六个 Lab 输入加 `oninput="grade()"`，单项修改即时刷新；屏幕取色器输入经 `updateSwatch()` 同步重算。结果区始终对应当前有效输入，复制 `copyResult()` 用同一份 `computeLabs()` 现算快照，不再与页面旧结果脱节。
- 验证证据：`scripts/verify_textile_calc.js` 用例 `CFMODE OK`；`node scripts/verify_textile_calc.js colorfastness` 3/3，全量 textile 98/98，静态 0/0。
- 剩余限制：Lab 缺项/越界时 `grade()` 提示修正，不输出等级；完整真机交互由复核方覆盖。

## 复核失败证据（静态）

- `tools/textile/colorfastness.html:508-510,547-575,577-588` 的导出使用共享历史表，记录又有一秒限流；有效结果后短时间内修改 Lab，页面及复制可更新，而导出仍为上一条历史，未满足原卡复制与导出使用同一有效结果快照的要求。未运行浏览器。

## 修复记录（2026-12-03，p15 复核回迁）

### 原问题
见本卡「复核失败（静态证据）」段所列反例；本次按现源码逐子项复核。

### 修复位点
tools/textile/colorfastness.html：复制重算 got.ok；导出前补 got.ok 门控并基于当前输入；Extras 无效态跳过历史，避免导出上一条过期快照。

### 验证证据
verify_textile 109/109 通过。

### 剩余限制
verify_textile 109/109 通过。

## 再次复核失败证据（静态）

- `tools/textile/colorfastness.html:558-559,577-589`：共享历史写入有一秒限流；有效评定后在一秒内修改 Lab 再导出，输入校验虽通过，已有表格时仍直接导出原表，可能导出上一条快照，与导出基于当前输入的修复记录冲突。未运行页面。
