# 第259批（clinical-nursing 片）：冷敷敏感计时 5 卡

日期：2026-12-10　行业：clinical-nursing　批次：259　修复卡 5 张
页面：`tools/clinical-nursing/cold-compress-timer.html`
补丁脚本：`scripts/apply_cold_batch259.py`（幂等，标记 COLD-B259）

## 一、逐卡改法与验证

### 卡1：方案文案语言在运行中不跟随切换

- 现状：`__coldPlanText()` 用启动时写入的 `__coldPlan.en` 判断语言；运行中切到英文，方案行仍是中文。`calc()` 的「敏感度已锁定」提示同样读 `__coldPlan.en`。
- 改法：两处都改为当前语言 `__coldIsEn()`；`toolbox:langchange` 监听已存在的重绘逻辑即可生效。
- 验证：`COLDLANG` 构造中文启动的 `__coldPlan` 后把语言切英文，断言方案行为 `Current timer plan: … 20 min` 且不含汉字。
- **仍待专业核验**：经验敏感系数、固定间隔/次数与「感觉减退人群」适用性，本批未改数值与阈值；页面已有「参考、医嘱优先」限定，需临床审定后再定是否调整系数与文案。

### 卡2：间隔与检查频率并非定时提醒

- 现状：介绍里写「间隔提醒」，实际定时逻辑只处理单次冷敷与末段提示，既无休息间隔倒计时，也无按频率的皮肤复查提醒。
- 改法（按原卡允许的降级路径）：介绍项改为「间隔与检查频率静态参考」，结果区下方新增 `#coldStaticNote` 明示——间隔休息与检查频率是按部位/敏感度的静态参考，本页只在单次冷敷进行中与最后 1 分钟提示，不单独定时提醒休息或复查，需另用科室计时器，并说明后台标签页、锁屏、节流会延迟页面提醒。
- 验证：`COLDSNOTE` 断言 `<li>间隔提醒</li>` 已移除、`不单独定时提醒` 与 `#coldStaticNote` 在位。

### 卡3：历史回放直接中止进行中计时

- 现状：`TBKit.history.mount` 回调一进来就 `stopTimer()`，随后才 toast 提示重新开始；运行态与暂停态都不确认，也不展示原方案与已用时。
- 改法：回放前若计时进行中或暂停，先弹确认框，内容含「已冷敷 X 分 Y 秒 + 当前方案（部位·敏感度·分钟）」，说明载入会停止并重置；取消则直接 `return`，不改动当前计时；确认后才停止、恢复字段并重算。
- 验证：`COLDREPLAY` 断言源码中 `window.confirm(__msg)` 出现在 `if(__wasRunning) stopTimer();` 之前，且提示含「载入该历史记录会停止并重置当前计时」。

### 卡4：预设取消后字段未完整回滚

- 现状：`TBKit.preset.bar` 先静默写入 `sensitivity` 再执行回调；`__coldApplyPreset()` 在暂停态取消确认时直接 `return`，已写入的敏感度残留，与仍在跑的方案不一致。运行中回调还会清空医嘱三个输入框。
- 改法：新增 `__coldSensCommitted` 记录最近一次生效的敏感度（`calc()` 非运行态刷新）；预设取消时把 `#sensitivity` 回滚到该值并重算。运行中点预设：直接拒绝，把敏感度还原为当前 `__coldPlan.sens`，提示「计时运行中不能切换预设」，不再清空医嘱字段。
- 验证：`COLDPRESET` 在暂停态把敏感度改成 `sensitive` 后注入 `confirm=false` 调用预设，断言回滚为 `normal`。

### 卡5：运行中改医嘱与计时不一致

- 现状：运行中只锁敏感度与部位，医嘱时长/休息/次数仍可改，`__coldOrderChange()` 直接 `calc()` 刷新建议与护理记录，但计时仍按原时长走。
- 改法：`startTimer()` 禁用三个医嘱输入，`stopTimer()` 恢复；`__coldOrderChange()` 在运行中兜底回滚到 `__coldOrderPrev` 并提示「计时运行中已锁定医嘱时长、休息与每日次数，请先暂停或重置」；暂停态仍走原有确认重置流程。
- 验证：`COLDRUNLOCK` 在 `isRunning=true` 下把 `orderMinutes` 改成 8 再触发变更，断言回滚为 20。

## 二、门禁与回归

- `node scripts/verify_clinical-nursing_calc.js`：**329/329 通过**（本页 22/22，含本批新增 5 条）。
- `node scripts/selfcheck_false_pass.js scripts`：`all_default=34` / `no_inputs=13`，基线未破。
- `python _build.py` 已跑，构建后复查「间隔与检查频率静态参考」「不单独定时提醒」「#coldStaticNote」「window.confirm(__msg)」均存活。
- 未覆盖：未做真机计时/通知/语言切换实测（桩环境无真实定时器与 Notification）；间隔与复查提醒未实现，仍为静态参考（原卡允许的降级）；临床系数与适用人群待专业审定。

删除复核失败卡 5 张：`冷敷敏感计时-方案语言及临床口径待核验`、`冷敷敏感计时-间隔与检查频率非定时提醒`、`冷敷敏感计时-历史回放直接中止进行中计时`、`冷敷敏感计时-预设取消与运行状态未确认`、`冷敷敏感计时-运行中更改医嘱与计时不一致`。
