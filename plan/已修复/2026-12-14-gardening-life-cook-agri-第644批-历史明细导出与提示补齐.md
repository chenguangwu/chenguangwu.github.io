# 第644批 修复记录（gardening / life / chinese-cook / agriculture）

日期：2026-12-14　分片：s5　分支：fix/auto-s5

## 卡1：园艺月历-历史组件误用辨证文案（gardening/garden-calendar.html）

- 问题：浏览历史表与 CSV 只存/显截断摘要，未输出已保存的地区与月份；摘要去重会合并不同选择；无恢复入口。
- 修复位点：
  - 历史表行补充“地区 / 月份”两列；导出 CSV 同步包含。
  - 历史记录保留 `zone/month`；表下追加“恢复”按钮，点击按记录 `setZone` + `setMonth` 回填并重新渲染。
  - 英文标签补 `Zone/Month/Restore`。
- 限制：任务名/描述本身只有中文数据，英文态正文未翻译，归 i18n 专项（见待裁断卡 #18）。
- 验证：`node scripts/verify_gardening_calc.js` 87/87 绿。

## 卡2：正倒计时-运行中预设与后台提醒（life/countdown-1.html）

- 问题：① 页面多处把显示精度写成“毫秒级/毫秒精度”，实际显示 MM:SS.cs（百分秒）；② 后台到期没有补播/回前台提示，宣传自动声音提醒未限定条件。
- 修复位点：
  - 文案统一改为“百分秒显示/百分秒精度”，公式说明按分、秒、百分秒逐级取余。
  - 新增 `state.finished` 标记；`visibilitychange` 回前台时若已结束且未在运行，补 toast + 兜底播放提示音；reset 时清除标记。
  - 既有高风险预设不重置的问题在前序批次已修，本批未改动。
- 验证：`node scripts/verify_life_calc.js` 810/810 绿。

## 卡3：中餐三工具-明细导出读取限频历史（chinese-cook sauce-ratio / cutting-sizes / oil-temp.html）

- 问题：导出先做结果有效性检查，但导出内容仍是 extras 限频历史表；有效结果与历史明细可能混用。
- 修复位点：三个工具的导出函数在有效性守卫通过后，直接按当前已校验的选择项与当前结果构建 CSV（`TBKit.export.csv`），不再回读/回填历史表；输入非法/结果无效时 toast 拦截、不导出。
  - sauce-ratio：酱汁、基准勺数、每勺容量 + 各配料比例/用量/约毫升。
  - cutting-sizes：切法、参考尺寸、形状、适用场景、代表菜品。
  - oil-temp：档位、温度范围、油面特征、适用烹饪、代表菜品。
- 验证：`node scripts/verify_chinese-cook_calc.js` 32/32 绿（无效结果用例仍只 toast、不调导出表）。

## 卡4：作物轮作-清空面积后仍可导出旧方案（agriculture/crop-rotation.html）

- 问题：CSV 导出函数 `__crop_rotationExport()` 独立于方案守卫，直接导出 extras 历史表；面积/参数清空或改动后仍可导出旧方案。
- 修复位点：导出前复用与文本导出一致的校验（`lastPlanState` 存在、面积有效、与当前面积/季节/模式一致），不通过即 toast 拦截；通过后导出当前方案表 `#rotationTable`，不再读历史表。
- 验证：`node scripts/verify_agriculture_calc.js` 252/252 绿。

## 剩余限制
- 未跑全量 `run_gates.py`；仅跑本批相关分类 verify。
- 各模型经验系数、标准限值与产品边界未改动，属专业裁断范围。
