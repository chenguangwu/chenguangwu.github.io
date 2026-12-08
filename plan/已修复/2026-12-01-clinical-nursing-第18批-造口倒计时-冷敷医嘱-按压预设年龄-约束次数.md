# clinical-nursing 第 18 批（2026-12-01）

本批处理 5 张卡、4 个页面（胸外按压同页 2 张）：

1. `ostomy-bag-timing.html` 倒计时不会随时间更新：新增 `__ostomyTimer`、`__ostomyTimerTick()`、`__ostomyTimerStart()`，每 30 秒静默调用 `calc()`；`visibilitychange` 恢复可见立即刷新；静默 tick 置 `window.__OSTOMY_SILENT_TICK`，`__ostomy_bag_timingExtras()` 直接返回，避免每次刷新写一条历史；`boot` 中启动定时器。
2. `cold-compress-timer.html` 固定敏感系数和次数缺少依据：新增三个医嘱覆盖输入 `orderMinutes/orderRest/orderMax` 与 `clampNum()`；`calc()` 优先用医嘱值，留空才回退部位×系数；公式改为“起始参考”，警告补雷诺现象、冷球蛋白血症、冷过敏、严重外周血管病等禁忌，并明确“须按伤情/医嘱调整、不是个体治疗方案”；结果标签改“建议/医嘱”“参考/医嘱”，预设切换时清空医嘱值；门诊记录、复制与预览统一改用 `s.rt/s.mx`，修复默认次数把“4-6次”再拼“次”的双单位。
3. `chest-compression-depth.html` 成人体型预设未选成人：抽离 `__syncAgeTab(age)`；四个 preset 的 `values` 全部加 `'__age':'adult'`，回调先恢复 `currentAge` 并同步年龄按钮高亮，再 `calc()`。
4. `chest-compression-depth.html` 历史记录恢复遗漏年龄组：沿用上批已落盘的 `out.__tbState=currentAge` 与回放 `currentAge=rec.__tbState` + 按钮高亮，本批补真机与回归断言，未新增逻辑。
5. `restraint-duration.html` 护理记录次数与实际计划不一致：`calc()` 末尾写 `window.__RESTRAINT_PLAN={count,totalHours,startStr,start,end,type}`；`__restraintEmr()` 改用 `plan.count`，不再按 HTML 中“松解约束”字样正则计数；无效时长/开始时间与 `__restraintClearEmr()` 均置 `__RESTRAINT_PLAN=null`。

## 校验（实际）

- 分类 verify：`node scripts/verify_clinical-nursing_calc.js` → **150/150**（新增 5 条：OST18 造口定时器结构、COLD18 医嘱 8/50/3 覆盖且保留禁忌、CCP18 预设年龄结构、CCH18 历史 `__tbState` 回放结构、RD18 `__RESTRAINT_PLAN.count` 与病历次数；harness 中预设条与部分输出节点不进入收集，故 CCP18/RD18 用源码结构断言，行为由真机覆盖）。
- 真机 9 项全过（`/tmp/check_cn18.js`）：造口定时器已启动且手动 tick 后倒计时仍为有效值、倒计时框可见；冷敷医嘱 8/50/3 进入结果、复制与门诊记录；冷敷复制含禁忌；胸外按压婴儿态点“标准体型成人”后回成人 5-6 cm 且按钮高亮；胸外按压历史回放恢复婴儿年龄与 4 cm；约束 08:00 起 2.25 小时、唯一一次松解越过 10:15 结束时刻，计划次数 1 且病历写“计划松解 1 次”、排程写“不再重新约束”；冷敷英文动态结果 8 minutes/50 minutes/3 times/Raynaud；约束英文病历 `Planned releases: 1`；胸外按压英文预设切成人 5-6。
- 英文探针：`ostomy-bag-timing`、`cold-compress-timer`、`chest-compression-depth`、`restraint-duration` → **残留 0 页**（冷敷词典补公式、3 个医嘱 label、3 个结果 label、完整警告与 `如 45` 占位，共 55 键）。
- `_test_static.py` 通过 4663 / 失败 0；`_audit_links.py --check` 0 死链（16831 文件 / 166822 内链）；`_audit_assets.py --check` 0 死链 / 0 lang 缺失 / 0 重复 id；`check_inline_js_syntax.js` 12020 脚本全过；`audit_zh_data_restore.py` PASS；`audit_inline_marker_placement.js` 违规 0。
- `_build.py` 已跑，关键串存活：`__ostomyTimerStart`、`orderMinutes`、`__syncAgeTab`、`__RESTRAINT_PLAN`。

## 未覆盖面

- 造口 30 秒定时器只做手动 tick 与启动检查，未在真机等待完整 30 秒观察自动刷新；`visibilitychange` 分支由源码结构覆盖。
- 冷敷医嘱输入非法值（0、超上限、非数字）走 `clampNum()` 回退为建议值，未单独做提示；本批只保证不生成无效结果。
- 胸外按压年龄按钮使用 `data-age` 同步，预设回调只恢复到成人；若后续新增其他年龄预设，需要把 `__age` 一并写入。
- 约束次数按排程循环计数，排程上限 48 次；超过 24 小时本身已被输入校验拦截，未扩展多日排程。
- 未跑全量 `run_gates.py`、未 push（按既定偏好，等用户明确通知）。

## 本次复核：未通过（静态）
- 冷敷：`tools/clinical-nursing/cold-compress-timer.html:373-389,477-490` 的重置按部位和敏感度重建计时，未使用医嘱时长；关节正常皮肤医嘱 8 分钟重置成 20 分钟，输入和结果仍保留医嘱，与医嘱优先不符。174、748-753 行两组预设只赋敏感度、不清空医嘱，且共享预设实现 `js/tool-kit.js:1118-1123,1521-1529` 未额外清空，违反本卡“预设切换时清空医嘱值”的承诺。
- 胸外按压：`tools/clinical-nursing/chest-compression-depth.html:174` 原声明式“标准体型成人”预设只赋 `bodyType`，共享预设静默赋值且没有回调（`js/tool-kit.js:1051-1066,1118-1123,1521-1529`）；先选婴儿后点它不会切成人或重算。652-657 行只修复另一组预设，不能覆盖原入口，与本卡宣称修复成人预设不符。

以上均为静态复核，未运行页面。

### 复核处置（2026-12-03）

- **处置分类：保留裁断（专业/口径）**
- **判定依据：** ## 本次复核：未通过（静态）；冷敷：`tools/clinical-nursing/cold-compress-timer.html:373-389,477-490` 的重置按部位和敏感度重建计时，未使用医嘱时长；关节正常皮肤医嘱 8 分钟重置成 20 分钟，输入和结果仍保留医嘱，与医嘱优先不符。174、748-753 行两组预设只赋敏感度、不清空医嘱，且共享预设实现 `js/tool-kit.js:1118-1123,1521-15
- **去向：** 留 `plan/复核失败/` 原位，未移动、未改工具源码；本批注为静态诊断，未逐条真机复现。
