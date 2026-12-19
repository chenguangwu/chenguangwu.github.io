# clinical-nursing 第6批（2026-12-01）

## 修复卡（5 张）

1. `造口袋更换-预设触发中间状态写入历史.md`
   - `ostomy-bag-timing.html` 历史记录改为 550ms 防抖提交：每次变更只暂存最新快照，静默后提交一次，预设逐字段应用不再写入中间组合。
   - 新增 `__ostomy_bag_timingCommit`，回放/导出读取最终稳定快照。

2. `输液滴速-快速输入后历史未保存最终值.md`
   - `iv-drip-rate.html` 同样改为 550ms 防抖提交，连续改液量/时间/滴系数后只保存最终有效值，不再被 1 秒硬节流丢弃。

3. `气切换药-复制计划未列出各次时间.md`
   - `tracheostomy-dressing.html` 复制计划按当前分泌物等级生成 24 小时每次日期、时间、序号与等级；首次时间无效时阻止复制并提示；中英双语输出。
   - 中等量 6 小时档、08:00 首次真机输出 4 条跨日计划。

4. `跌倒流程演练-损伤转移描述缺少必要条件.md`
   - `fall-emergency-flow.html` 步骤与复制文本明确疑似脊柱/髋部损伤先原位制动、呼叫受训人员、按机构流程固定与平移；无资质者不得单人拖拽、扶坐或轴线翻身；转移前列出现场评估、人员设备与医嘱前提。

5. `冷敷敏感计时-运行中更换敏感度不更新计时.md`
   - `cold-compress-timer.html` 启动计时时锁定敏感度选择并展示“本次计时方案：部位 · 敏感度 · 分钟数”；运行中程序化改敏感度会回退并提示；停止/重置后解锁。

## 校验

- 分类 verify：`node scripts/verify_clinical-nursing_calc.js` → **96/96**
- 新增 5 条：造口/输液防抖源守卫、气切完整计划、跌倒转移前提、冷敷运行锁定
- 真机 5/5：造口三字段 900ms 后历史为最终 `ileostomy/liquid/leak`；输液四字段最终 `250/2/0/20`；气切中文 4 条计划 + 英文 `?lang=en-US` 4 条；跌倒复制含“原位制动/无资质者不得单人拖拽”；冷敷运行中敏感度回退 normal、选择器禁用、总时长不变、方案文案正确
- 静态、死链 16831 文件/166822 内链、资产、内联 JS、中文还原、加固标记全部通过
- 英文探针 5 页 0 残留

## 未覆盖面

- 造口/输液只验证 900ms 后落盘，未穷举 500ms 边界抖动。
- 气切计划按当前本地日期生成，未验证跨月/闰日边界；日期由 `Date` 运算，无手工拼接。
- 冷敷锁定只在无头浏览器验证，未覆盖真实移动端触控与后台恢复。

## 提交

本地提交（不推送，遵守用户偏好）。

## 静态复核失败补充

`tools/clinical-nursing/ostomy-bag-timing.html:686-717` 和 `tools/clinical-nursing/iv-drip-rate.html:574-606` 延迟保存期间直接导出已有历史表，未先提交待保存快照，可能导出旧值。

## 静态复核失败补充

- `tools/clinical-nursing/tracheostomy-dressing.html:309-321,393-405` 页面和复制分别按各自执行时的当天生成日期；跨午夜后复制可与页面计划相差一天。

### 复核处置（2026-12-03）

- **处置分类：待源码核（机械候选）**
- **判定依据：** ## 静态复核失败补充；`tools/clinical-nursing/ostomy-bag-timing.html:686-717` 和 `tools/clinical-nursing/iv-drip-rate.html:574-606` 延迟保存期间直接导出已有历史表，未先提交待保存快照，可能导出旧值。；## 静态复核失败补充；`tools/clinical-nursing/tracheostomy-dressing.html:30
- **去向：** 留 `plan/复核失败/` 原位，未移动、未改工具源码；本批注为静态诊断，未逐条真机复现。

#### 本轮实修（2026-12-03 续）

- **复核结论（延迟保存导出旧表，三页同型核对）**：现源码在导出/复制前均已先提交待存快照或从实时 DOM 重读，未再直接读旧历史表——
  - `tools/clinical-nursing/ostomy-bag-timing.html`：导出经 `__ostomy_bag_timingFlush()` 提交 pending 快照 → `Render` 刷新表 → 再 `exportTable` 读 DOM；
  - `tools/clinical-nursing/iv-drip-rate.html`：导出前 flush pending 并 `__iv_drip_rateCommit`，再从 `TBKit.history.list()` 取已提交记录；
  - `tools/clinical-nursing/tracheostomy-dressing.html`：导出前清尾随定时器、`last=0` 重跑 `Extras`，从实时输入重新提交后再渲染表。
- **本轮未改三页源码**（既有守卫在位）；`node scripts/verify_clinical-nursing_calc.js` 298/298 全绿（本地工作树脚本版本）。
- **去向**：卡仍留 `plan/复核失败/` 原位；本项机械子项经复核已在位，卡内临床日期/跨午夜/医嘱等口径子项仍留专业核定。
