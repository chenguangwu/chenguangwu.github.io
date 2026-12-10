# 2026-12-11 第319批：草坪历史草种、炒锅/土壤 pH 导出、成绩并列口径

## 原问题
- `tools/gardening/lawn-mowing.html`：旧历史记录缺少 `selectedGrass` 时仍沿用当前草种并渲染推荐，用户会把当前草种结果误认为历史记录；无草种时点「复制推荐」还会读 `grass.heights` 抛异常。
- `tools/chinese-cook/wok-heat.html`：导出明细读历史表格，而非当前所选火候的完整档案。
- `tools/gardening/soil-ph.html`：导出不含完整 `advice`，英文态调节剂仍取中文 `ADJUSTERS`。
- `tools/sports/stats-11.html`：已实现 1、1、3 竞赛排名，但结果区未说明口径，标准参考仍写「按次优成绩或抽签决胜」，与结果冲突。
- 线上回归：`zh-tw/tools/life/birthday-paradox.html` 点导出抛 `Can't find variable: csvCell`；首页「热门工具」在 `app.js` 未就绪时抛 `showHotTools` 未定义。

## 修复位点
- 草坪：抽出 `__lawnHistoryRestore(rec,rk)`；历史记录无有效草种时 `selectedGrass=''`，详情显示「请选择草种后查看推荐高度」，并 toast 提示该记录未保存草种；`copyResult()` 增加无草种守卫，不再读 `grass.heights`。
- 炒锅：`__wok_heatExport()` 改为按当前 `#heat` 档位导出 8 行完整档案（火候/燃气灶/电热源/温度/适用烹饪/代表菜品/特征/注意），中英按当前语言输出。
- 土壤 pH：`lastPhResult` 记录 `en`，调节剂列表按语言取 `ADJUSTERS_EN`；导出新增「完整建议 / Advice」列，中英表头、无需调节文案同步。
- 成绩统计：排名规则行改为「本工具采用竞赛排名（1、1、3），不加赛不抽签；正式赛事以规程为准」，结果区补「排名口径」说明。
- 生日悖论：导出增加页面本地 `cell` 兜底（共享层旧缓存未挂 `csvCell` 时仍可导出），`save` 回退 `ToolBox.util.downloadText`。
- 首页：确认 `index.html` 已有 `showHotTools/showRecentTools/showFavTools` 首屏占位与 `app.js` 消费 `__tbPendingView`；本轮保留并作为线上回归修复。

## 验证证据
- `node scripts/verify_gardening_calc.js` 74/74；`verify_chinese-cook_calc.js` 32/32；`verify_sports_calc.js` 457/457；`verify_life_calc.js` 803/803。
- Puppeteer 真机：草坪旧记录（仅 season）回放后 `selectedGrass===''`、结果区显示「请选择草种后查看推荐高度」；生日悖论删除 `window.csvCell` 后仍能生成含 23/365 的 CSV；首页 `#tabHot` 点击无 pageerror。
- `python _build.py` 完成，复查关键串均在（`__lawnHistoryRestore`、`wok-heat.csv`、`完整建议`、`排名口径`、`var cell=(typeof csvCell`）。

## 未覆盖 / 说明
- 土壤 pH 调节剂剂量与适用范围仍属园艺专业口径，未做剂量学核验；本次只保证导出完整、按语言输出。
- 生日悖论未新增 verify 用例（页面历史用例结构对新增 click 用例不兼容），以真机导出验证为准。
