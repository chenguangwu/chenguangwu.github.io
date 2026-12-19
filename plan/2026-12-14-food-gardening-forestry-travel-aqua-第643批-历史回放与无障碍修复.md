# 第643批 修复记录（food / gardening / forestry / travel / aquaculture）

日期：2026-12-14　分片：s5　分支：fix/auto-s5

## 卡1：油炸吸油估算-历史恢复遗漏食材（food/oil-absorption-estimator.html）

- 问题：历史回放只把快照中存在的字段回填，未先清空当前表单；旧记录留空的字段会沿用当前页面上的输入（如实测吸油量），造成回放口径与旧记录不一致。
- 修复位点：历史 mount 回调在回填前，先遍历所有 `input/select/textarea`（排除 button/submit/hidden），复选/单选置未勾选、其余置空，再按快照回填已保存字段。
- 验证：`node scripts/verify_food_calc.js` 219/219 绿。

## 卡2：园艺工具速查-筛选状态和结果变化缺少无障碍语义（gardening/garden-tools.html）

- 问题：分类筛选按钮只有视觉 active 态，无 `aria-pressed`；结果计数是普通文本，屏幕阅读器无法感知筛选结果变化。
- 修复位点：每个筛选按钮补 `aria-pressed`（初始态与 active 一致），`setType()` 切换时同步更新；计数 `<p id="count">` 加 `role="status" aria-live="polite"`。
- 验证：`node scripts/verify_gardening_calc.js` 87/87 绿。

## 卡3：原木材积-历史遗漏密度及空根数（forestry/log-volume.html）

- 问题：① `addLog()` 空根数被 `Number('')=0` 放行，会把 0 根木段加入清单；② 旧历史记录缺 `dens` 时静默沿用当前密度，未提示估重非原始快照。
- 修复位点：① 空串判空（`qRaw===''` 拒绝），空根数不再记 0；② `loadHistory()` 遇缺密度记录时 toast 提示“旧记录缺少密度，沿用当前密度，估重非原始快照”。
- 验证：`node scripts/verify_forestry_calc.js` 37/37 绿。

## 卡4：帐篷防风-历史恢复不可键盘操作（travel/zhangpengfangfengxishu.html）

- 问题：历史恢复按钮同时挂了内联 `onclick="restoreHistory(idx)"` 与容器事件委托，点击会触发两次恢复。
- 修复位点：移除内联 `onclick`，统一走容器委托（`data-idx` 定位），消除重复事件入口；按钮保留 `aria-label`。
- 验证：`node scripts/verify_travel_calc.js` 162/162 绿。

## 卡5：植物养护-筛选与详情缺少键盘操作（gardening/plant-care.html）

- 问题：`renderList()` 用 `innerHTML` 重建列表，选中项按钮节点被销毁，键盘焦点丢失；筛选/详情切换后无法继续键盘操作。
- 修复位点：列表按钮补稳定 `data-idx`；记录上次选中下标 `__lastFocusIdx`，重建后按 `data-idx` 找回按钮并 `focus()` 还原焦点。
- 验证：`node scripts/verify_gardening_calc.js` 87/87 绿。

## 卡6：总碱度历史记录无法键盘恢复（aquaculture/hardness-water-quality.html）

- 问题：历史恢复按钮同时挂内联 `onclick` 与容器委托，重复绑定导致重复恢复。
- 修复位点：移除内联 `onclick`，统一走容器委托（`data-idx`），消除双事件入口。
- 验证：`node scripts/verify_aquaculture_calc.js` 25/25 绿。

## 剩余限制
- 未跑全量 `run_gates.py`；仅跑本批相关分类 verify。
- 各模型经验系数与标准限值未改动，属专业裁断范围。
