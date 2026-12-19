# finance 第2批（第 6–10 张）：折旧空残值 / ROI 旧图残留 / 车贷落地口径 / 摊销无效残留 / 复利零投入

> 分支 `fix/finance-20261201`，基线 master@0b9340e3ea；工作树 `/Users/cgw/project/cgw/wt-finance`。
> 批次：第 2 批，5 张卡，按 `ls plan/finance` 原始顺序取第 6–10 张。

## 逐条修复

### 1. 折旧计算-空残值静默按零计算
- 工具：`tools/finance/depreciation-calculator.html`
- 根因：`calc()` 与 `exportCSV()` 残值都用 `parseFloat(...) || 0`，留空被当成明确的 0 参与折旧；未填写与合法零值无法区分，空值仍会出表、出 CSV。
- 改法：
  - 先取 `salvageRaw` 去空白；留空 → `salvage = NaN`（未填写），非空才 `parseFloat`。
  - 校验分支把 `salvageEmpty` / `!isFinite(salvage)` 纳入拒绝条件；留空走专属提示「残值未填写：请填写残值；若预计无残值请填 0，留空不会默认按 0 计算」，并清空 `#compareTable`、`__depClearChart()`；填 0 视为无残值合法输入。
  - `exportCSV()` 同口径：留空/非有限值拒绝导出并提示，不再默认按 0。
- 关键标识符：`#cost`、`#salvage`、`#life`、`#stats`、`#compareTable`、`#chart`、`calc()`、`exportCSV()`、`__depClearChart()`、`fmt()`（`maximumFractionDigits:2`，整数不补 `.00`）。
- 校验口径：原值 10,000、5 年、残值 0 ⇒ 直线首年折旧 `(10000−0)/5 = 2,000`（整数输出 `2,000`，非 `2,000.00`）。

### 2. 投资回报率-非法输入后图表仍显示旧方案
- 工具：`tools/finance/investment-roi.html`
- 根因：简单 ROI / 定投在输入留空或非法时，分支只替换数字结果区即 `return`，未清对应 `<canvas>`；切回标签重绘早退，旧方案曲线与错误提示同屏残留。
- 改法：
  - 新增 `__roiClearCanvas(id)`：`getContext('2d').clearRect(0,0,w,h)`，整体 try/catch。
  - `calcSimple()`：成本/回报/年限/折现率留空分支、非有限/非正数分支、年均现金回流非法分支，补 `__roiClearCanvas('simpleChart')`。
  - `calcRegular()`：每期投入/收益率/期限留空分支、非有限/非正数分支、期限超 50 年分支，补 `__roiClearCanvas('regularChart')`；收益率越界分支原本已内联清画布，保持不变。
- 关键标识符：`#simpleChart`、`#regularChart`、`#simpleStats`、`#regularStats`、`calcSimple()`、`calcRegular()`、`__roiClearCanvas()`、`switchTab()`。

### 3. 车贷计算-首付支出被称为落地总价
- 工具：`tools/finance/car-loan-calculator.html`；行业层 `i18n/tools/finance.json`；第三层字典 `i18n/tools/en/finance/car-loan-calculator.json`。
- 根因：结果区把首付 + 税费 + 多年保险/车船税 + 上牌统称为「落地总价」，口径混了首付（车价的一部分）、税费与多年保险车船税，且不含贷款本金，标签含义含混；保险/车船税年数未在标签注明。
- 改法（结果区分三档，标签运行时按 en/zh 与所选保险年数更新）：
  - 初期支付 `#landingLabel`：首付 + 税费 + 所选年数保险 + 车船税 + 上牌，**不含贷款本息**。
  - 车辆全价 + 税费保险上牌（不含贷款利息）`#grandLabel`：车价 + 税费 + 保险 + 车船税 + 上牌。
  - 含利息总支出 `#totalCostLabel`：首付 + 贷款总还款 + 税费保险。
  - 保险标签 `#insuranceLabel`、车船税标签 `#vehTaxLabel` 随 `insYears` 显示「首年 / N 年」；新增多年保险/车船税估算假设说明（未计后续保费上涨与资金折现）。
  - 同步改正可见简介段与费用非法提示中的含混「落地总价」措辞；第三层字典替换旧「落地总价 / 购车总支出 / 贷款期总花费」死键，新增三档与假设说明英文键。
- 关键标识符：`#landingLabel`、`#insuranceLabel`、`#vehTaxLabel`、`#grandLabel`、`#totalCostLabel`、`#landingCost`、`#grandTotal`、`#totalCost`、`#totalInsurance`、`#vehTaxDisplay`、`calculateCosts()`、`calculate()`、`resetDisplay()`。
- 独立复算（node 实跑，price 150,000、首付 30%、保险 2 年）：首付 45,000.00；购置税 `150000/1.13×10% = 13,274.34`；保险 `(950+5,000)×2 = 11,900.00`；车船税 `420×2 = 840.00`；上牌 500。

### 4. 贷款摊销-提前还款无效时旧明细残留
- 工具：`tools/finance/loan-amortization.html`
- 根因：提前还款期数留空/非整数/越界、金额非正等无效分支只写错误提示就 `return`，`scheduleData`、明细表、折线/饼图与导出 CSV 仍挂着上一次提前还款方案，错误提示与旧计划同屏。
- 改法：
  - 新增模块级 `__laOrigAmount`、`__laOrigInterest`，主贷款 `calc()` 成功时记录原始本金与总利息；`originalScheduleData` 保留原始计划快照。
  - 新增 `__laRestoreOriginal()`：深拷贝 `originalScheduleData` 回 `scheduleData`，重渲染明细 `renderSchedule()`、折线图 `drawLineChart(scheduleData)`，并用原始本金/利息重绘饼图。
  - `calcPrepay()` 四个无效分支（期数留空 / 非整数 / 越界 / 金额非正）在提示后调用 `__laRestoreOriginal()`；`exportCSV()` 读 `scheduleData`，恢复后导出口径同步回到原始计划。
- 关键标识符：`scheduleData`、`originalScheduleData`、`__laOrigAmount`、`__laOrigInterest`、`__laRestoreOriginal()`、`calcPrepay()`、`renderSchedule()`、`renderYearly()`、`drawLineChart()`、`drawPieChart()`、`exportCSV()`、`#prepayResult`、`#scheduleTable`。
- 复算：1,200 元、0%、12 期等额本息 ⇒ 月供 100.00，第 1 期后余额 1,100.00；第 1 期后部分提前还 500 为有效方案；金额改 0 拒绝后恢复原始 12 期。

### 5. 复利计算器-零投入曲线除零与颜色混淆
- 工具：`tools/finance/compound-interest.html`
- 根因：① 本金 + 定投全 0 时 `maxVal = minVal = 0`，纵轴刻度与曲线坐标以 `(maxVal−minVal)` 为分母 ⇒ 除零得 NaN；② 总资产曲线把 `var(--primary)` 直接赋给 Canvas `strokeStyle`，CSS 变量不被 Canvas 解析，沿用上一条线颜色。
- 改法：
  - 新增 `const range = (maxVal - minVal) || 1;`，纵轴刻度与两条曲线的 y 坐标分母统一改用 `range`；全零时曲线退化为 0 基线，不产生 NaN。
  - 总资产曲线 `strokeStyle` 改 `resolveCanvasColor('var(--primary)','#FF6B35')`（与页内既有边框/文字色解析口径一致，全局函数来自 `common.js`）。
- 关键标识符：`#principal`、`#annual`、`#totalFV`、`#totalInvested`、`#totalInterest`、`#yearTableBody`、`#chart`、`calc()`、`drawChart()`、`fmtShort()`（<1000 走 `toFixed(0)`，0 输出 `0`）。
- 校验口径：本金 0、定投 0、5%、10 年 ⇒ 总资产 `0`、累计投入 `0`，年表与结果区无 `NaN` / `Infinity`。

## 校验（实际）

- 分类 verify：`node scripts/verify_finance_calc.js` → **875/875 通过**。本批新增 7 条用例：折旧留空拒绝、折旧填 0 合法、ROI 简单缺成本清画布（桩断言提示）、ROI 定投缺期限清画布（桩断言提示）、车贷多年保险/车船税三档标签与金额、摊销无效提前还款恢复原始计划、复利双零无 NaN。
- 真机 puppeteer（`http.server 8145`，headless new，Chrome 绝对路径）：**25/25 断言通过**，5 页无 pageerror。
  - 折旧：残值留空 → 提示「残值未填写…」、对比表清空、画布非零像素 0；改填 0 → 直线法首年折旧 `2,000`。
  - ROI：简单/定投先各画出旧曲线（非零像素 58,428 / 55,694），再清空成本/期限 → 报错提示出现、对应画布非零像素归 0。
  - 车贷：150,000 / 首付 30% / 保险 2 年 → 三档标签齐全，保险 `11,900.00`、车船税 `840.00`，正文不再出现「落地总价」。
  - 摊销：有效预付 500 → 表内出现「提前还款」行；金额改 0 → 提示「大于 0」、表内无预付行、首期后余额 `1,100.00`。
  - 复利：本金/定投双 0 → 总资产 `0`、累计投入 `0`，结果区与年表无 `NaN`/`Infinity`。
- 英文探针：`env -u NODE_OPTIONS node scripts/_en_i18n_probe.mjs --check finance/<slug>`，5 页残留均 **0**（depreciation-calculator / investment-roi / car-loan-calculator / loan-amortization / compound-interest）。补第三层字典：ROI 静态回收期碎片、`aria-label` 视图切换、车贷新简介句。
- 轻量门禁（退出码均 0）：`node --check scripts/verify_finance_calc.js`、`python3 _test_static.py`（4663 通过 / 0 失败）、`python3 _audit_links.py --check`（16,809 文件 / 166,565 内链，0 死链）、`python3 _audit_assets.py --check`（0 资产死链 / 0 lang 缺失 / 0 重复 id）、`node scripts/check_inline_js_syntax.js`（12,020 内联脚本语法正确）、`python3 scripts/audit_zh_data_restore.py`、`node scripts/audit_inline_marker_placement.js`。
- 构建：`python3 _build.py`；构建后 `grep -c` 复核 5 页手改关键串存活（`残值未填写` 1、`__roiClearCanvas` 9、`初期支付` 8、`__laRestoreOriginal` 5、`range = (maxVal - minVal) || 1` 1），并重跑 verify 875/875、英文探针 0 残留、真机 25/25。
- 构建产物随批：`json/tools.json`、`json/industry-finance.json`、`json/hot-tools.json`、`sw.js`、`tools/finance/index.html`（`zh-tw/` 已被 gitignore）。

## 未覆盖面

- 未跑全量 `scripts/run_gates.py`；未 `git push`；未合并 master、未 rebase；worktree 未删未切。
- harness 桩化环境读不到 Canvas 像素：ROI 两页「旧曲线被清空」由真机像素断言覆盖；摊销「无预付行 / 图表与导出一致性」在桩内只断言错误提示与原始余额行，明细/图表/导出恢复由真机复核。
- 车贷三档金额中「含利息总支出」的月供利息部分未在本批断言具体数值；仅核对初期支付、车辆全价档标签与保险/车船税金额。
- meta description / og / JSON-LD 描述由构建从 `i18n/tools/finance.json` intro 派生；源 intro 已同步改为「初期支付 / 含利息总支出」口径，本批 `_build.py` 后页面 head 已无「落地总价」字样。
- 未做移动端触控、深色主题、英文/繁体整页逐屏目检；英文态仅以探针残留 0 + 第三层字典为准。
- 本批只修计算/校验/文案/历史一致性问题，未做任何投资建议类内容增补。

## 复核发现

贷款摊销无效提前还款输入会恢复原始明细，但没有明确标注恢复状态；详见对应复核失败原卡及 `tools/finance/loan-amortization.html:853-859,879-896`。未运行验证。

## 修复记录（2026-12-03，p17 复核回迁）

### 原问题
复合批次卡：折旧空残值、ROI 旧图清画布、摊销无效残留、复利零投入等子项已在原批次处置；复核无新增失败。

### 修复位点
现源码已满足，证据位置见本卡「复核失败证据」对应行号；

### 验证证据
`node scripts/verify_finance_calc.js` 全绿：finance 952/952、meteorology 101/101，无新增失败。

### 剩余限制
见本卡原文与上述复核结论；未覆盖边界以真机复测为准。

## 再次复核（静态，未通过）

`tools/finance/investment-roi.html:437-440` 对 −100% 折现率显示错误并清画布，但 `:370-381,482-490,994-997` 的切换标签和窗口调整会调用未校验折现率的绘图函数；其他参数有效时可重新出现曲线，与错误提示同屏。原卡已记录此反例，本综合卡仍称 ROI 旧图问题已处置且无新增失败，现补充该遗漏。未运行页面。

## 复核失败（2026-12-08）

- 简单 ROI 的折现率绘图守卫现已补齐，但定投的 `drawRegularChart()` 仍将空收益率当作 0 且不检查收益率范围或期限上限；主计算拒绝并清图后，切换标签或调整窗口仍可重画曲线。定投金额、期限无效时重绘也只返回而不清图。
- 建议计算和重绘共享校验并在无效态清画布；覆盖空值、收益率越界、超长期限、标签切换和窗口调整。详情见同目录投资回报率无效输入复核卡。
- 本轮静态复核该子项，`investment-roi` 分类校验 28/28；本综合卡其余子项未逐一重测，未做浏览器验证。

## 修复记录（2026-12-09，第134批）

`tools/finance/investment-roi.html`：① 抽出 `__roiRegularParse()`，`drawRegularChart()` 与主计算共用空值/非数/金额与期限非正/收益率 ≤−100% 或 >1000%/期限 >50 年/不足 1 期的校验，任何拒绝态先清画布，切标签、窗口 resize 重绘不再绕过；② 预设改为只写目标面板（股票→简单、定投→定投、项目→对比），回调切到对应标签后统一重算，不再静默覆盖其他面板草稿；③ 「每年追加（元，可选，留空按 0）」补齐英文键 `Annual contribution (CNY, optional; blank = 0)`。Puppeteer：有效曲线非空；清空收益率后主结果报错且切标签/resize 重绘后画布 alpha 全 0；收益率 −150 同样清空；选股票预设后定投面板的 777/周投草稿保持不变，选定投预设才切到定投并写入 3000；英文态两个追加标签均为英文。`verify_finance_calc.js` 978/978，页面无报错。
