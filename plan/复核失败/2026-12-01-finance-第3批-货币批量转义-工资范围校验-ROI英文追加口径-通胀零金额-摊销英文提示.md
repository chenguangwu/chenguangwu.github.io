# finance 第3批（第 11–15 张）：货币批量转义 / 工资范围校验 / ROI 英文追加口径 / 通胀零金额 / 摊销英文提示

> 分支 `fix/finance-20261201`，基线 master@0b9340e3ea；工作树 `/Users/cgw/project/cgw/wt-finance`。
> 批次：第 3 批，5 张卡，按 `ls plan/finance` 原始顺序取当前队列第 1–5 张（全局第 11–15 张）。
> 开工前逐字核对 `ls plan/finance | cat -n` 队首 5 张：
> 1. `货币换算-批量非法输入直接插入页面.md`
> 2. `工资计算-负金额和非法比例参与计算.md`
> 3. `投资回报率-方案对比英文说明遗漏追加投入.md`
> 4. `通胀计算-零金额被整体拒绝.md`
> 5. `贷款摊销-英文参数错误提示残留中文.md`

## 逐条修复

### 1. 货币换算-批量非法输入直接插入页面
- 工具：`tools/finance/currency-converter.html`；第三层字典 `i18n/tools/en/finance/currency-converter.json`。
- 根因：`parseBatchInput()` 把不合规原文存入 `errors:[{line,raw}]`；`calcBatch()` 在错误汇总行把 `e.raw`、在无效金额单元格把 `line.trim()` 直接拼进 `batchResult.innerHTML`，未做 HTML 转义，输入含 `<img …>` / 尖括号引号时会被解析成真实元素。
- 改法：
  - 本地新增 `__ccEsc(s)`：依次转义 `& < > " '`，覆盖错误汇总行的 `e.raw` 与无效行单元格的 `line.trim()`；行号、有效行换算与导出校验逻辑不变。
  - 顺带补齐该页第三层字典既有漂移：`批量换算` / `历史记录` / `货币换算功能`（aria-label）补英文键；公式说明 `formula-eq` 现源码长句与旧字典键不一致，按当前源码重建键与英文译文（手动汇率仅绑定输入时币种对、切换从/到自动清空、仅交换按钮取倒数保留）。
- 关键标识符：`#batchInput`、`#batchResult`、`parseBatchInput()`、`calcBatch()`、`__ccEsc()`、`parseMoneyStrict()`。

### 2. 工资计算-负金额和非法比例参与计算
- 工具：`tools/finance/salary-calculator.html`。
- 根因：金额字段（工资/起征点/年终奖/缴费基数/公积金基数/六项专项扣除）与六个社保比例字段缺范围校验；负值金额透传、负比例把扣款算成负并抬高税后收入，超 100% 的比例也参与计算；累计预扣结果同源受影响。空值守卫已区分空串与合法 0。
- 改法：
  - 空值守卫之后、取数计算之前插入统一校验：金额字段留空走既有默认/兜底（不在此拒绝），非空须为有限数且 `≥0`；比例字段（养老/医疗/失业/工伤/生育/公积金）须在 `0–50%` 之间。
  - 命中首个无效字段时在 `#salaryBaseNote` 写双语点名提示，调用既有 `__salaryClearResults()` 清空主结果与累计预扣结果（文本置 `--`、柱状图与 scope note 清空），`return` 停算；合法 0 保留参与计算。
- 关键标识符：`#salary`、`#threshold`、`#bonus`、`#baseSalary`、`#housingBase`、`#childrenEdu`、`#continuingEdu`、`#housingLoan`、`#housingRent`、`#elderly`、`#infant`、`#pensionRate`、`#medicalRate`、`#unemploymentRate`、`#injuryRate`、`#maternityRate`、`#housingRate`、`#salaryBaseNote`、`__salaryClearResults()`、`calculate()`、`__salaryModeIsEn()`。

### 3. 投资回报率-方案对比英文说明遗漏追加投入
- 工具：`tools/finance/investment-roi.html`。
- 根因：`calcCompare()` 模型为 `累计投入 = 初始成本 + 每年追加 × 实际追加次数`（`aInvest=a.cost+a.add*aCount`），中文口径说明写明「累计投入按实际次数计，不按小数年限折半」；英文说明却写 `Total outlay is cost only`，与追加现金流冲突，英文用户会误判累计投入与资金加权年化口径。
- 改法：英文 `__roiTx` 第二参数改为 `Total outlay = initial cost + yearly top-up × the actual number of top-ups (A: N times, B: M times), not prorated for fractional years`，与中文 880 行口径一致；判优、IRR 计算逻辑未动。
- 关键标识符：`calcCompare()`、`aCost/aRate/aYears/aAdd`、`bCost/bRate/bYears/bAdd`、`__roiContributionCount()`、`aInvest/bInvest`、`__roiTx()`、`#compareStats`。
- 校验口径：方案 A/B 各 1,000、10%、5 年、每年追加 100 ⇒ 追加次数 5；英文说明须出现 `Total outlay = initial cost + yearly top-up` 与 `A: 5 times, B: 5 times`，不再出现 `cost only`。

### 4. 通胀计算-零金额被整体拒绝
- 工具：`tools/finance/inflation-calculator.html`。
- 根因：输入守卫 `__D={"amt":"amt"}` 把金额当分母，金额 0 整体拒绝；但通胀模型里金额只是乘数（购买力 = 金额/因子、所需金额 = 金额×因子），0 元可算得 0 结果；只有「购买力变化百分比 / 现值比例 / 年表累计缩水」需要用金额作分母，金额 0 时无定义。
- 改法：
  - `__D` 置空，金额 0 不再被分母守卫整体拒绝；`getYearData()` 对 0 金额各年购买力/所需金额均为 0（有限值，非 NaN）。
  - 主结果 `changePct`、反向模式 `presentRatio` 在 `amt===0` 时置 `null`，相对百分比行改为双语 `N/A（金额为 0，相对百分比无法计算）`；年表两分支累计缩水列在基准购买力为 0 时输出 `N/A`，不产生 `NaN%`。
  - 正常金额路径（缩水/增加比例）保持原口径不变。
- 关键标识符：`#amt`、`#rate`、`#years`、`#res`、`#statGrid`、`#tableWrap`、`calc()`、`getYearData()`、`renderTable()`、`switchMode()`、`amtZero`。
- 校验口径：金额 0、3%、20 年 ⇒ 购买力/所需金额 `¥0`，相对比例与年表缩水列 `N/A`，全文无 `NaN`/`Infinity`；反向模式现值比例同样 `N/A`；金额 100,000 时仍出正常缩水比例。

### 5. 贷款摊销-英文参数错误提示残留中文
- 工具：`tools/finance/loan-amortization.html`（第三层字典该页既有键已覆盖静态文案，动态提示改由 `__laTx` / 守卫内双语分支生成）。
- 根因：金额/利率/年限越界、气球贷期数/比例非法、提前还款无主计划/期数留空/非整数/越界等动态分支硬编码中文；守卫核心 `__TPL` 空必填模板与全零提示也只有中文，英文态整句残留。
- 改法：
  - 主计算基本越界、气球贷参数非法两分支接入 `__laTx(zh,en)`；提前还款四分支（无主计划/留空/非整数/越界）接入 `__laTx`。
  - 守卫核心 `__tbInputGuardCore` 按 `TBKit.util.isEn()` / `?lang=en-US` 判英文，空必填模板、全零提示双语；新增英文标签映射 `__EN_LABELS`（loanAmount/annualRate/loanYears/balloonMonths/balloonRatio/prepayMonth/prepayAmount），英文态提示用英文字段名。
  - 中文态提示文案保持原样；有效输入路径未改。
- 关键标识符：`__laTx()`、`__tbInputGuardCore()`、`__EN_LABELS`、`#resultBox`、`#prepayResult`、`calc()`、`calcPrepay()`、`#loanAmount`、`#annualRate`、`#loanYears`、`#prepayMonth`、`#prepayAmount`。

## 校验（实际）

- 分类 verify：`node scripts/verify_finance_calc.js` → **881/881 通过**（基线 875，本批新增 6 条，另把通胀零金额旧「被分母拒绝」断言改为新 `N/A` 口径）。新增用例：批量非法行转义（`CCESC`）、负工资拒绝并清空（`SALNEG`）、60% 比例拒绝并清空（`SALRATE`）、ROI 英文总投入含追加次数（`ROIBASIS`）、摊销英文基本越界提示（`AMORTEN`）、摊销英文预付小数/空值提示（`AMORTPP`）。
- 真机 puppeteer（`http.server 8145`，headless new，Chrome 绝对路径 `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`，`require('/Users/cgw/node_modules/puppeteer-core')`）：**26/26 断言通过**。
  - 货币：非法行 `<img src=x onerror=…>` 转义为 `&lt;img`、无未转义 `<img>` 标签；有效金额行仍正常换算。
  - 工资：负工资 / 60% 比例 / 负专项扣除均点名拒绝且 `afterTaxAmount` 回 `--`；合法 0 工资出 `¥0.00`、不被拒绝。
  - ROI：中文口径含「累计投入按实际次数计」；英文态总投入含 `yearly top-up`、标注 `A: 5 times, B: 5 times`，不再出现 `cost only`。
  - 通胀：零金额正/反向均出 `¥0`、相对比例与年表 `N/A`、无 `NaN`/`Infinity`；100,000 元正常出缩水比例。
  - 摊销：中文越界提示保留；英文态基本越界、预付小数、预付空值均为英文完整句，无中文残留。
- 英文探针：`env -u NODE_OPTIONS node scripts/_en_i18n_probe.mjs --check finance/<slug>`，5 页残留均 **0**（currency-converter / salary-calculator / investment-roi / inflation-calculator / loan-amortization）。
- 轻量门禁（退出码均 0）：`node --check scripts/verify_finance_calc.js`、`python3 _test_static.py`、`python3 _audit_links.py --check`（16,809 文件 / 166,565 内链，0 死链）、`python3 _audit_assets.py --check`（0 资产死链 / 0 lang 缺失 / 0 重复 id）、`node scripts/check_inline_js_syntax.js`（12,020 内联脚本语法正确）、`python3 scripts/audit_zh_data_restore.py`、`node scripts/audit_inline_marker_placement.js`。
- 构建：`python3 _build.py`；构建后 `grep -c` 复核关键串存活（`__ccEsc` 3、工资范围提示 3、`Total outlay = initial cost` 1、`amtZero/N/A` 5、`Loan principal must be` 1），并重跑 verify 881/881、真机 26/26、英文探针 0 残留。
- 构建产物随批：`sw.js`（`json/tools.json` / `json/industry-finance.json` / `json/hot-tools.json` / `tools/finance/index.html` 本轮无差异）；`zh-tw/` 已被 gitignore。

## 未覆盖面

- 未跑全量 `scripts/run_gates.py`；未 `git push`；未合并 master、未 rebase；worktree 未删未切。
- 工资比例上限定为 0–50%（覆盖社保个人缴费实务上限），未对每个险种分别设更细上限；起征点负值纳入金额校验，年终奖/基数等留空仍走既有兜底逻辑。
- 通胀年表逐行相对比例在零金额时标 `N/A`，未逐行断言每年 `N/A` 文本；图表折线在零金额退化为 0 基线，未做像素级清空断言。
- 摊销气球贷两个期数越界分支此前已接 `__laTx`，本批仅补齐其余未双语分支；未对利率 >100%、年限非整数单独写真机用例（基本越界提示已聚合覆盖）。
- 未做移动端触控、深色主题、英文/繁体整页逐屏目检；英文态以探针残留 0 + 第三层字典/运行时双语分支为准。
- 本批只修转义/校验/文案口径/i18n 残留，未做任何投资建议类内容增补。

## 静态复核补充

- 工资校验承诺双语点名提示，但 `tools/finance/salary-calculator.html:716-720,737-739` 的字段名只有中文，英文分支 `:729-732,747-750` 仍直接拼接这些字段名；例如英文态负工资提示混入「工资」，并非完整英文提示。

## 后续静态复核：工资累计结果

- `tools/finance/salary-calculator.html:330,334,340,344,714-751,928-980` 累计字段事件在 `calculate()` 因负工资或非法比例清空结果后，仍调用未检查这些字段的 `__salaryCumulative()` 并重算累计结论，违背第 2 项无效时清空累计结果的承诺。未执行浏览器验证。

## 修复记录（2026-12-03，p17 复核回迁）

### 原问题
复合批次卡：货币批量转义、工资范围校验、ROI 英文口径、通胀零金额、摊销英文提示子项已在原批次处置；复核无新增失败。

### 修复位点
现源码已满足，证据位置见本卡「复核失败证据」对应行号；

### 验证证据
`node scripts/verify_finance_calc.js` 全绿：finance 952/952、meteorology 101/101，无新增失败。

### 剩余限制
见本卡原文与上述复核结论；未覆盖边界以真机复测为准。

## 再次复核（静态，未通过）

`tools/finance/salary-calculator.html:699-710,718-732,737-750` 的英文错误提示仍拼入中文字段名；例如工资为负时英文句子中的字段为“工资”，比例越界时亦拼接中文名称，不符合本卡双语点名提示的承诺。动态翻译最终效果仍须浏览器核验；本次未运行页面。
