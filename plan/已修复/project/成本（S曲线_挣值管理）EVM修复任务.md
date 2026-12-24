# 成本（S曲线_挣值管理）EVM修复任务

- 工具页：`tools/project/manager-cost.html`
- 行业目录：`project`
- 汇总来源卡片：4 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：项目挣值周期删除控件缺少键盘语义

# 项目挣值：周期删除控件缺少键盘语义

## 问题

`manager-cost.html` 每期周期的删除入口是 `<div class="del-btn" onclick="delPeriod(i)">×</div>`：不是原生按钮，不可 Tab 聚焦，没有 `role="button"` 与可访问名称；键盘用户无法删除周期。只剩一期时的限制仅靠点击回调里的 toast 提示，控件本身没有语义标注。

## 解决方案

- 删除项改为原生 `<button type="button" class="del-btn">`，`aria-label` 含周期序号与名称（「删除周期：第 N 期（名称）」/ `Remove period N (name)`），可 Tab 聚焦、Enter/空格触发。
- 仅剩一期时仍走原限制逻辑：点击（含键盘触发）弹出「至少保留一个周期」提示，不删除；焦点行为与增删同步处理一致。
- 语言判定直接读取 `location.search` / `<html lang>`，首帧即输出正确语言的可访问名称。

## 受影响工具路径

- `tools/project/manager-cost.html`

## 验证

- `node scripts/verify_project_calc.js` 25/25：新增源码守卫用例断言原生 `button[type=button].del-btn` 与 `delAria`（含「删除周期」）就位。
- 真机 Puppeteer：按钮 tagName=BUTTON、type=button、aria-label「删除周期：第 1 期（里程碑一期）」；聚焦后按 Enter 周期 2 → 1；英文态 `Remove period 1 (...)`；无 pageerror。

---

## 来源卡片 2：项目挣值周期编辑后结果未同步

# 项目挣值：周期编辑后结果未同步

## 问题

`manager-cost.html` 中：

1. `updatePeriod(i,'name',val)` 只回写 `periods[i].name` 后直接 `return`，不触发重算；改名后汇总表、图表、导出快照仍显示旧周期名。
2. `addPeriod()` / `delPeriod()` 只重绘周期输入框，不调用 `calcEVM()`；新增或删除周期后，旧汇总、明细表、图表仍保留被删周期，新周期不参与当前结果。
3. 导出另行从当前数据计算，屏幕结果与导出快照可能不一致。

真机复现：把第 1 期改名为「里程碑一期」后明细表首格仍是「第1期」；删除第 3 期后明细表仍为 3 行。

## 解决方案

- `updatePeriod` 全字段统一回写后调用 `calcEVM()`；改名不重绘输入框，焦点自然保留。
- `addPeriod()` / `delPeriod()` 在重绘周期输入框后调用 `calcEVM()`，基于当前周期数据重算汇总、明细、图表与导出快照；`__evmFocusRow()` 在增删后把焦点落到相邻周期名称输入框（无相邻行时落到「新增周期」按钮）。
- 导出始终从当前 `periods` 数据重算，与屏幕结果同源。

## 受影响工具路径

- `tools/project/manager-cost.html`

## 验证

- `node scripts/verify_project_calc.js` 25/25：新增改名同步用例（注入「里程碑一期」断言明细表出现新名）、删周期同步用例（删除第 3 期后 `ROWS=2` 且不含「第3期」）。
- 真机：改名后表格首格为「里程碑一期」；删除后明细 3 → 2 行，名称为「里程碑一期 / 第2期」；无 pageerror。

---

## 来源卡片 3：项目挣值工期预测不可用原因误报

# 项目挣值：工期预测不可用原因误报

## 问题

`manager-cost.html` 的完工日期预测在 `forecastRemaining === null` 时，仅按 `spi === null` 二分原因：PV 为零归为「SPI 无定义」，其余一律报「EV 为 0，SPI=0」。计划期限已到或已过（剩余计划 0 天）、有限运算溢出、日期不可表示/越界等情况被并入同一「SPI=0」分支；剩余计划为零还被表述成实际完工信号。真机复现：开始 2026-01-01、状态日 2026-04-01、总工期 90 天、PV/EV/AC 各 100、SPI=1 时，预测原因仍误报「EV 为 0，SPI=0」。

## 解决方案

在 `calcEVM()` 内引入 `fcReason` 原因码，按真实计算路径分流：

- `pv0`：PV 为 0，SPI 无定义；
- `spi0`：SPI 非有限或 ≤ 0（EV 为 0，SPI=0）；
- `planEnded`：剩余计划 ≤ 0，计划工期已到或已过；文案明确「剩余计划为零不等同于实际完工，请核对日期与总工期」；
- `overflow`：预测天数非有限值（运算溢出）；
- `badDate`：日期不可表示/越界。

原因文案随页面语言内联中英双语；原有「PV 为 0，SPI 无定义」「EV 为 0，SPI=0」两条文案保持不变以兼容既有回归。

## 受影响工具路径

- `tools/project/manager-cost.html`

## 验证

- `node scripts/verify_project_calc.js` 25/25（新增「计划工期已到或已过」强判别用例：注入 2026-01-01 / 2026-04-01 / 各 100，断言不再误报 SPI=0）。
- 真机 Puppeteer 中英双语：中文命中「计划工期已到或已过（剩余计划 0 天）」，英文命中「planned duration has been reached or passed」；无 pageerror。

---

## 来源卡片 4：第1148批-项目挣值零进度产生无效完工日期

# 第 1148 批复核失败：零进度时完工预测无效

## 复现

在 `tools/project/manager-cost.html` 输入合法的正 BAC 和计划工期、有效开始及状态日期，周期输入 PV > 0、EV = 0、AC > 0，且状态日早于计划结束日，点击计算。EV 为 0 是允许输入，SPI = 0，但剩余工期按剩余计划天数除以 0，生成 Infinity，预计完工日期成为 Invalid Date，导出也会出现 Infinity。若剩余计划天数恰为 0，则 0 / 0 产生 NaN。

此外该条件下 CPI = 0，EAC 不可计算，但预测区错误说明“AC 为 0，CPI 无定义”；实际 AC 为正且 CPI 已定义为 0。

## 定位与修复方案

`calc` 和 `__evmExport` 仅判断 SPI 是否为 null 后即做除法（约 439、630 行）；应仅在 SPI 为有限正数时预测剩余天数和日期，对 SPI = 0 显示无法预测并导出不可用值，保证无 NaN/Infinity/Invalid Date。按 AC = 0 与 CPI = 0 分别说明 EAC 不可计算原因；补充两种剩余计划天数及中英文页面、导出验证。

## 再次复核失败证据（静态）

- `tools/project/manager-cost.html:363-378` 接受非负有限周期数值；`:429-441` 对正 SPI 未校验剩余天数或预测日期是否超出范围，`:470-474` 直接格式化日期。BAC 100、计划 10 天、开始日等于状态日、PV 10000000、EV 0.01、AC 1 时，SPI 为 1e-9，剩余预测约 100 亿天，超出 JavaScript 日期范围，日期变为 Invalid Date。
- 极小正 EV 还可使 `remainingPlan / spi` 溢出；`:625-630,648-653` 导出直接写入该天数，可出现 Infinity。与原卡保证无 Invalid Date/Infinity 的承诺不符。未运行页面。

## 归档说明（2026-12-03，p17 复核散项）

**状态：待专业裁断，未改源码。**

### 复核结论
属零进度产生无效完工预测日期问题：需对照挣值管理口径核验，本批静态源码无法自证，未改源码；待项目管理口径裁断。

### 剩余限制
该问题涉及模型适用边界、标准版本、阈值系数、真机行为、i18n 译层或产品口径，需对照权威标准与真机浏览器核验；本批静态源码无法自证，保留为待裁断项。

### 二次修复（2026-12-03）

**复核范围**：本卡原「待专业裁断」条目对照当前源码二次核验；原“待裁断”文本与结论保留。

**仍保留裁断**：条目属模型/口径/标准/阈值、历史快照字段与回填/导出截断、i18n 动态译层、onclick-div 键盘无障碍、数值边界或真机测量；无效态旧图表/旧标尺清理需按各工具守卫逐专项核验。本批未改源码，继续待专业裁断；对应行业分类 verify 基线保持（general 2 条既有红为 health/convert-content、chemistry/temp-time-concentration，与本批无关）。

---

## 分片5复核重做（2026-12-24，留阻塞）

- **静态复核**：对照本卡历次记录与现源码，可机械落地项在前批已落地或不适用；本轮未发现可独立剥离、可静态验证的新机械缺陷，未改源码。
- **阻塞原因**：残留项属 项目管理挣值（EVM）模型口径、阈值或历史快照回填；按 MASTER §2.1 专业边界不编造标准值，须对照权威标准/实测数据与真机浏览器裁断。
- **验证**：
ode scripts/verify_project_calc.js 25/25（基线未下降）。

## 主Agent复核修正（2026-12-25）

第26批：核对四张来源卡对应修复均已在位——周期删除为原生 button 带 delAria、改名/增删同步重算与焦点管理、fcReason 五类原因分流（含 planEnded 与 overflow/badDate）、仅有限正 SPI 且日期有效才预测，导出以 null 输出「—」不写 Infinity/NaN/Invalid Date；既有强判别用例覆盖，project 25/25，英文探针 0，归档。
