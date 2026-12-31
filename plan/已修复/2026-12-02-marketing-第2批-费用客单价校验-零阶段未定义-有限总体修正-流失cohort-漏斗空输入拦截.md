# marketing 第2批（5 张）：费用/客单价校验 / 零阶段转化率未定义 / 有限总体修正 / 流失 cohort 拆分 / 漏斗空输入拦截

> 分支 `fix/marketing-20261201b`，工作树 `/Users/cgw/project/cgw/wt-marketing`。
> 批次：5 张卡，按 `ls -1 plan/marketing/*.md | head -5` 取前 5。
> 目标工具：`marketing-conversion-rate-calculator`（转化分析）、`marketing-sales-funnel`（销售漏斗）、`estimate-sample-size-confidence`（样本量）、`marketing-churn-rate`（流失率）、`funnel-calculator`（漏斗计算器）。

## 逐条修复

### 1. 转化分析费用及客单价未校验
- 根因：花费、客单价字段用 `parseFloat(...)||0` 取值，空值 / 0 / 负数混为一谈；负花费、0 花费、0 客单价、非有限值被静默按 0 代入，CPA / ROI 出现无意义或误导性结果。
- 改法：
  - 新增 `__convErr(v)` 统一校验：访客须有限且 >0；转化须有限、≥0 且 ≤访客；总花费留空合法，非空时须有限、≥0、≠0（0 花费拦截并提示留空跳过）；客单价留空合法，非空时须有限、≥0、≠0。
  - `calc()` 用原始字符串区分空串与零；CPA 仅在有花费且转化 >0 时计算；ROI 仅在有花费且有客单价时计算，否则 `roi=null` 显示「—」。
  - `saveHistory()` 复用同一校验，无效态不入历史、不导出；record 中空花费/客单价存空串。
- 关键标识符：`__convErr`、`costRaw`、`aovRaw`、`roi=null`、「总花费不能为负数 / 总花费为 0」「客单价为 0」。
- 独立复算：1000 访问 / 50 转化 / 花费 5000 / 客单价 200 → CVR 5.00%、CPA ¥100.00、ROI +100.0%；花费 −2000、花费 0、客单价 0 三种均拦截给原因。

### 2. 销售漏斗零阶段导致无定义转化率
- 根因：guard 把任一阶段人数为 0 当作分母死刑整体拦截；上一阶段为 0 时该级转化率未被单独识别，易输出 0.00% / Infinity；人数还允许小数输入。
- 改法：
  - 人数 0 合法；上一阶段为 0 时该级转化率记 `prevPct=null`，显示「—」并附原因「上一阶段人数为 0，该级转化率不可计算」。
  - 五阶段均须有限、≥0、`Number.isInteger`（小数拦截「非负整数，不允许小数」）；首阶段 >0；后阶段人数 > 前阶段给倒挂提示。五个 number input 加 `min="0" step="1"`。
- 关键标识符：`prevPct=null`、「上一阶段人数为 0」、`Number.isInteger`、「非负整数」。
- 独立复算：10000 / 2000 / 800 / 300 / 120 → 逐级 20.0% / 40.0% / 37.5% / 40.0%，整体 1.200%；五阶段全 0 → 除首阶段外各级「—」+原因，无 NaN / Infinity。

### 3. 样本量有限总体被静默当作无限
- 根因：总体规模 N 为 0 / 留空 / 非正数 / ≥100 万都被静默当作无限总体，FPC 修正被 100 万阈值悄悄绕过，用户无法表达「这是有限总体」。
- 改法：
  - 新增 checkbox `finitePop`（默认不勾，明示按无限总体估算、未启用有限总体修正）；勾选后 N 必填、须为正整数，否则拦截提示；FPC 仅在勾选后启用，去掉 100 万静默阈值。
  - `toggleN()` 控制 N 输入框 disabled；历史回填后调 `toggleN()`；`resetAll()` 取消勾选并清空 N。FPC 沿用 `n = n0/(1+(n0-1)/N)`，保留 `n > N` 防御拦截。
- 关键标识符：`finitePop`、`toggleN()`、`FPC`、`sqrt((N-n)/(N-1))`、「无限总体」「正整数」。
- 独立复算：N=10000、90% Z=1.645 → n₀≈271、FPC n=264；95% Z=1.96 → n₀=385、FPC n=370；勾选后 N 空 → 拦截「正整数」。

### 4. 客户流失与留存无法从汇总人数准确区分
- 根因：只用期初 / 期末 / 新增三个汇总数，流失与新增混在净变动里，旧逻辑直接按 `(期初+新增−期末)/期初` 算流失率，把净减少当成流失。
- 改法：
  - 新增可选输入 `existingLost`（期初客户本期流失人数，cohort 口径）；非空时须有限、≥0、≤期初。
  - **cohort 模式**（填了 existingLost）：流失=existingLost/期初，留存=100−流失，生命周期 / LTV / 月损失按 cohort 流失数算；表头改名「期初客户流失数（cohort）」，口径说明补生命周期恒定假设与 LTV 毛收入口径。
  - **汇总模式**（留空）：只输出「总人数净变动（汇总口径，不等同流失）」，流失率 / 留存率行显示「—（不可由汇总人数拆分）」，不输出流失率 / 留存率 / 生命周期 / LTV / 收入损失结论，提示需填期初流失人数或按 cohort 拆分。
  - `saveHistory` 记录 `cohortMode` / `existingLost` / `churnRate`（汇总模式 `churnRate=null`）；`renderHistory` 兼容 null；`loadHistory` 回填 existingLost；`resetForm` 清空它。
- 关键标识符：`existingLost`、`cohortMode`、`CHURNNET`、「净变动（汇总口径，不等同流失）」、「期初客户流失数（cohort）」。
- 独立复算：期初 1000 / 期末 900 / 新增 100 / ARPU 50 / 流失 200 → 流失率 20.00%、留存 80.00%、生命周期 5.0 月；只给汇总数 → 净减 50 人、流失率「—（不可由汇总人数拆分）」。

### 5. 漏斗空输入被当作零并参与分析
- 根因：步骤人数取值 `parseFloat||0`，未填写的步骤被当成 0 直接参与逐级转化率与可视化，空输入 ≠ 0 没有被单独拦截。
- 改法：
  - steps 值由数字改为原始字符串；新增 `parseStepCount(raw)` 返回 `{empty, num, invalid}`。`renderEditor` 不再 `parseFloat||0`；`addStep` 新步骤值为空串。
  - `calc()` 先收集 missing / invalid 列表：有未填或非法时只渲染拦截警告、清空表格与可视化，不生成分析；合法 0 仍走原除零未定义逻辑（上一阶段 ≤0 → null →「—」）。
  - `saveHistory` / `exportFunnel` 在阻塞态拦截不导出；`__fnChartDraw` 阻塞态清空图表宿主。
- 关键标识符：`parseStepCount`、`missing`、`invalid`、「留空不等于 0」、`FNLEMPTY`。
- 校验口径：第二级留空 → 「第 2 级人数未填写：留空不等于 0」；无 NaN / Infinity；合法 0 与非法字符串分别走除零未定义 / 拦截分支。

## 校验（实际）

- 分类 verify：`node scripts/verify_marketing_calc.js` → **215/215 通过**（基线 206，净增 9 条判别用例；改写 3 条旧用例并全部更换旧锚点）。
  - 探针标签：`SSNFPC`（勾选有限总体 + N=10000 → 264/370）、`SSNEMPTY`（勾选后 N 空拦截）、`SFZERO`（零阶段「—」+原因、无 NaN/Infinity）、`CHURNNET`（汇总口径净变动、不含流失率分母行）、`FNLEMPTY`（空输入拦截不回退 0）。
  - 改写：旧 churn 汇总用例与补强用例改为显式注入 existingLost；旧 sample-size 用例改为先勾选有限总体再填 N；旧 conversion 客单价 0 期望 ROI -100.0% 改为拦截锚点。
  - 新增：负花费拦截、花费 0 拦截、客单价负拦截、漏斗小数拦截等。
- 真机 Puppeteer（Chrome `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`，`puppeteer-core` 经 `createRequire('/Users/cgw/node_modules/')`，端口 **8255**，headless new）：临时探针 `/tmp/probe_marketing_b2.mjs` **13/13 PASS**，5 页均无 pageerror。
  - 转化：负花费 / 花费 0 / 客单价 0 三种拦截各给原因；合法值 CVR 5.00%、CPA ¥100.00、ROI +100.0%。
  - 销售漏斗：小数拦截；五阶段全 0 → 「—」+「上一阶段人数为 0」，无 NaN/Infinity；合法递减 20.0%/40.0%/37.5%/40.0%、整体 1.200%。
  - 样本量：默认明示无限总体、未启用 FPC；勾选后 N 空拦截；N=10000 → 264/370。
  - 流失：汇总口径「净变动（不等同流失）」；cohort 模式 20.00% / 80.00% / 5.0 月。
  - 漏斗计算器：第二级留空 → 「未填写：留空不等于 0」。
- 英文探针：`node scripts/_en_i18n_probe.mjs --check marketing/<slug>` 5 页全部 **0 残留**。
  - `--smoke --en` 下各页仅报 jsdom 桩未加载 `ToolBox is not defined`（未改动的 `marketing-ctr-calculator` 基线同样报错 2 次，属既有桩环境问题；真机 Chrome 无 pageerror）。
- 轻量门禁：`python3 _build.py` exit 0；`_test_static.py` 4663 通过 / 0 失败 / 0 告警；`_audit_links.py --check` 0 死链；`_audit_assets.py --check` 0 资产死链 / 0 lang 缺失 / 0 重复 id。构建后 grep 复查 5 处关键改动均存活。

## 未覆盖 / 遗留

- 未跑全量 `scripts/run_gates.py`、未 push、未合并 master（按偏好等明确通知）。
- `funnel-calculator` 在 verify 桩内仍属动态结构难注入类，合法路径数值断言仅由真机探针覆盖；其合法递减路径的桩内用例沿用既有跳过约定。
- 英文态运行时注入的结果区文案（各卡错误提示、cohort / 净变动卡片标签）未逐条补第三层字典；探针只扫静态 DOM，当前 0 残留，与同站其他页面既有处理惯例一致。
- `plan/marketing/` 剩余 10 张卡（AB 检验、CPC 预算 CPA、盈亏平衡 ROAS、ROI 期限、UTM 生成器 6 张等）。

## 本次静态复核（2026-12-02）

客户流失汇总模式 `tools/marketing/marketing-churn-rate.html:401-412,503-526,550-554` 主结果以期末减期初表示净变动，历史标题却标“净变动”并显示期初加新增减期末的差额。期初 1000、期末 900、新增 100 时，主结果净减 100 人，历史标题旁为差额 200 人，口径不一致。

## 补充复核：有限总体预设

`tools/marketing/estimate-sample-size-confidence.html:224-238,402-407` 的有限总体 1 万预设未设置有限总体勾选状态；默认未勾选时仍采用无限总体计算。详见原卡，静态推导。

### 复核处置（2026-12-03）

- **处置分类：保留裁断（专业/口径）**
- **判定依据：** ## 本次静态复核（2026-12-02）；客户流失汇总模式 `tools/marketing/marketing-churn-rate.html:401-412,503-526,550-554` 主结果以期末减期初表示净变动，历史标题却标“净变动”并显示期初加新增减期末的差额。期初 1000、期末 900、新增 100 时，主结果净减 100 人，历史标题旁为差额 200 人，口径不一致。；## 补充复核：有限总体预设；`tools/
- **去向：** 留 `plan/复核失败/` 原位，未移动、未改工具源码；本批注为静态诊断，未逐条真机复现。

## 再次静态复核（2026-12-04）

有限总体历史回填未恢复未勾选状态：`tools/marketing/estimate-sample-size-confidence.html:289-297` 快照不保存未勾选的复选框，`:333-345` 回填只处理记录中存在的键，并直接调用 `toggleN()` 和 `calc()`。先保存无限总体记录，再勾选有限总体并载入该记录时，勾选状态仍沿用当前页面，计算模式与记录不一致，可能按有限总体计算或提示总体规模无效。未运行页面，统计口径需专业核验。
