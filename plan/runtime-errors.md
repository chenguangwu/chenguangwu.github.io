# 全站真实浏览器运行时错误扫描

- 扫描时间：2027/1/1 00:24:38
- 覆盖页数：**4854**
- 有运行时错误的页数：**0**
- 错误类型聚合条数：**0**
- 导航超时/崩溃页：**0**
- 填充输入后点击：**0** 页（fill 阶段）

> 口径：console error（已剔除资源 404 / net::ERR 等环境噪音）+ 未捕获 pageerror（含首个堆栈帧）；`requestfailed` 仅记录不算缺陷。触发方式：load=页面加载、click=默认值直接点主按钮、fill=填充空输入后点主按钮。点击后结果区无变化**只作线索**（页面可能在 load 时已自动执行同名初始化）。

## 按影响页数降序

| # | 页数 | 触发 | 错误文本 | 代表页面 |
|---|---|---|---|---|

## 点击后结果区无变化（线索，非结论）

共 2927 页。

- `tools/accessibility/ramp-slope.html` — 点击「坡度计算」
- `tools/accounting/amortization-intangible.html` — 点击「计算」
- `tools/accounting/calc-1.html` — 点击「🧮 计算」
- `tools/accounting/asset-turnover.html` — 点击「计算」
- `tools/accounting/break-even-units.html` — 点击「计算」
- `tools/accounting/calc-2.html` — 点击「🧮 计算」
- `tools/accounting/contribution-margin.html` — 点击「计算」
- `tools/accounting/cash-conversion-cycle.html` — 点击「计算」
- `tools/accounting/current-ratio.html` — 点击「计算」
- `tools/accounting/days-payable-outstanding.html` — 点击「计算」
- `tools/accounting/days-sales-outstanding.html` — 点击「计算」
- `tools/accounting/debt-service-coverage.html` — 点击「计算」
- `tools/accounting/debt-to-asset.html` — 点击「计算」
- `tools/accounting/depreciation-declining.html` — 点击「计算」
- `tools/accounting/depreciation-straight.html` — 点击「计算」
- `tools/accounting/depreciation-syd.html` — 点击「计算」
- `tools/accounting/ebit.html` — 点击「计算」
- `tools/accounting/ebitda.html` — 点击「计算」
- `tools/accounting/free-cash-flow.html` — 点击「计算」
- `tools/accounting/gross-margin.html` — 点击「计算」
- `tools/accounting/gross-profit.html` — 点击「计算」
- `tools/accounting/interest-coverage.html` — 点击「计算」
- `tools/accounting/inventory-days.html` — 点击「计算」
- `tools/accounting/inventory-turnover.html` — 点击「计算」
- `tools/accounting/net-profit-margin.html` — 点击「计算」
- `tools/accounting/operating-cash-flow.html` — 点击「计算」
- `tools/accounting/quick-ratio.html` — 点击「计算」
- `tools/accounting/roa-calc.html` — 点击「计算」
- `tools/accounting/roe-calc.html` — 点击「计算」
- `tools/accounting/roe-dupont.html` — 点击「计算」
- `tools/accounting/split-bill.html` — 点击「计算」
- `tools/accounting/working-capital.html` — 点击「计算」
- `tools/acoustics/acoustic-impedance.html` — 点击「计算」
- `tools/acoustics/beat-frequency.html` — 点击「计算」
- `tools/acoustics/combine-two-spl.html` — 点击「计算」
- `tools/acoustics/absorption-coeff-sabine.html` — 点击「计算」
- `tools/acoustics/critical-distance.html` — 点击「计算」
- `tools/acoustics/decibel-power-ratio.html` — 点击「计算」
- `tools/acoustics/decibel-voltage-ratio.html` — 点击「计算」
- `tools/acoustics/doppler-acoustic.html` — 点击「计算」
- `tools/acoustics/freq-to-note.html` — 点击「计算」
- `tools/acoustics/helmholtz-resonator.html` — 点击「计算」
- `tools/acoustics/intensity-inverse-square.html` — 点击「计算」
- `tools/acoustics/mass-law-tl.html` — 点击「计算」
- `tools/acoustics/pipe-closed.html` — 点击「计算」
- `tools/acoustics/pipe-open.html` — 点击「计算」
- `tools/acoustics/reverberation-time.html` — 点击「计算」
- `tools/acoustics/room-axial-mode.html` — 点击「计算」
- `tools/acoustics/sound-intensity-spherical.html` — 点击「计算」
- `tools/acoustics/sound-power-level.html` — 点击「计算」
- `tools/acoustics/sound-pressure-level.html` — 点击「计算」
- `tools/acoustics/sound-intensity-level.html` — 点击「计算」
- `tools/acoustics/sound-speed-air.html` — 点击「计算」
- `tools/acoustics/spring-natural-freq.html` — 点击「计算」
- `tools/acoustics/string-fundamental.html` — 点击「计算」
- `tools/acoustics/wavelength-frequency.html` — 点击「计算」
- `tools/acoustics/wavelength-from-freq.html` — 点击「计算」
- `tools/acupuncture/acupoint-injection.html` — 点击「📏 计算深度剂量」
- `tools/acupuncture/bloodletting-therapy.html` — 点击「🪡 计算出血量」
- `tools/acupuncture/cupping-mark-analysis.html` — 点击「🔍 分析辨证」
- `tools/acupuncture/electroacupuncture.html` — 点击「⚙️ 生成参数」
- `tools/acupuncture/flash-cupping.html` — 点击「🔍 对照分析」
- `tools/acupuncture/intradermal-needle.html` — 点击「⏱️ 计算留置时间」
- `tools/acupuncture/tuina-frequency.html` — 点击「📊 计算频率」
- `tools/admin/analysis-30.html` — 点击「预算分析」
- `tools/advertising/ad-size.html` — 点击「📣 转换尺寸」
- `tools/advertising/analysis-27.html` — 点击「开始分析」
- `tools/advertising/analysis-55.html` — 点击「开始分析」
- `tools/advertising/assessor-54.html` — 点击「计算投放效果」
- `tools/advertising/assessor-53.html` — 点击「计算归因结果」
- `tools/advertising/copy-duration.html` — 点击「⚡ 计算时长」
- `tools/advertising/estimate-cycle.html` — 点击「计算 LTV」
- `tools/advertising/generator-time.html` — 点击「生成」
- `tools/advertising/reach-frequency.html` — 点击「基础计算」
- `tools/aerospace/aspect-ratio.html` — 点击「计算」
- `tools/aerospace/bank-angle-load.html` — 点击「计算」
- `tools/aerospace/breguet-range.html` — 点击「计算」
- `tools/aerospace/centripetal-accel.html` — 点击「计算」
- `tools/aerospace/climb-rate.html` — 点击「计算」
- `tools/aerospace/delta-v-rocket.html` — 点击「计算」
- `tools/aerospace/descent-rate.html` — 点击「计算」
- `tools/aerospace/drag-force.html` — 点击「计算」
- `tools/aerospace/dynamic-pressure.html` — 点击「计算」
- `tools/aerospace/escape-velocity.html` — 点击「计算」
- `tools/aerospace/flight-time.html` — 点击「计算」
- `tools/aerospace/hohmann-transfer.html` — 点击「计算」
- `tools/aerospace/huoyun-uld-jizhuangqi-guige.html` — 点击「🧮 计算」
- `tools/aerospace/length-temp-runway.html` — 点击「🧮 计算」
- `tools/aerospace/lift-equation.html` — 点击「计算」
- `tools/aerospace/lift-force.html` — 点击「计算」
- `tools/aerospace/load-factor.html` — 点击「计算」
- `tools/aerospace/lift-to-drag-ratio.html` — 点击「计算」
- `tools/aerospace/orbital-period.html` — 点击「计算」
- `tools/aerospace/mach-number.html` — 点击「计算」
- `tools/aerospace/orbital-velocity.html` — 点击「计算」
- `tools/aerospace/payload-fraction.html` — 点击「计算」
- `tools/aerospace/reynolds-number.html` — 点击「计算」
- `tools/aerospace/rocket-delta-v.html` — 点击「计算」
- `tools/aerospace/runway-length.html` — 点击「计算修正」
- `tools/aerospace/specific-impulse.html` — 点击「计算」
- `tools/aerospace/stall-speed.html` — 点击「计算」
- `tools/aerospace/thrust-required.html` — 点击「计算」
- `tools/aerospace/thrust-to-weight.html` — 点击「计算」
- `tools/aerospace/turn-radius.html` — 点击「计算」
- `tools/aerospace/turn-rate.html` — 点击「计算」
- `tools/aerospace/weight-balance.html` — 点击「计算重心」
- `tools/aerospace/wing-area-from-loading.html` — 点击「计算」
- `tools/aerospace/wing-loading.html` — 点击「计算」
- `tools/agriculture/agri-calculator.html` — 点击「计算配比」
- `tools/agriculture/analysis-21.html` — 点击「计算 NDVI」
- `tools/agriculture/calc-12.html` — 点击「计算」
- `tools/agriculture/calc-13.html` — 点击「计算」
- `tools/agriculture/calc-15.html` — 点击「计算」
- `tools/agriculture/calc-36.html` — 点击「🧮 计算」
- `tools/agriculture/calc-37.html` — 点击「🧮 计算」
- `tools/agriculture/calc-38.html` — 点击「🧮 计算」
- `tools/agriculture/calc-6.html` — 点击「计算」
- `tools/agriculture/calc-7.html` — 点击「计算」
- `tools/agriculture/calc-8.html` — 点击「计算」
- `tools/agriculture/calc-flow.html` — 点击「🧮 计算」
- `tools/agriculture/calc-ventilation-2.html` — 点击「🧮 计算」
- `tools/agriculture/calculator-calc-1.html` — 点击「🧮 计算」
- `tools/agriculture/calculator-calc-concentration.html` — 点击「🧮 计算」
- `tools/agriculture/calculator-calc-density.html` — 点击「🧮 计算」
- `tools/agriculture/calculator-calc-ratio-1.html` — 点击「🧮 计算」
- `tools/agriculture/calculator-calc-ratio.html` — 点击「🧮 计算配肥量」
- `tools/agriculture/crop-water-requirement.html` — 点击「计算」
- `tools/agriculture/detector-13.html` — 点击「计算寄生率」
- `tools/agriculture/dli-calculator.html` — 点击「计算」
- `tools/agriculture/estimate-3.html` — 点击「🧮 计算灌溉需水」
- `tools/agriculture/estimate-area-density.html` — 点击「🧮 计算并保存方案」
- `tools/agriculture/estimate-area-yield.html` — 点击「🧮 计算产量」
- `tools/agriculture/estimate-content-soil.html` — 点击「🧮 计算」
- `tools/agriculture/estimate-fuel-engine-oil.html` — 点击「🧮 计算」
- `tools/agriculture/estimate-soil.html` — 点击「🧮 计算」
- `tools/agriculture/estimate-yield-rate.html` — 点击「🧮 计算」
- `tools/agriculture/fertigation-ratio.html` — 点击「计算」
- `tools/agriculture/fertilizer-calculator.html` — 点击「🧪 计算」
- `tools/agriculture/fertilizer-efficiency.html` — 点击「计算」
- `tools/agriculture/gdd-calculator.html` — 点击「计算」
- `tools/agriculture/greenhouse-ventilation.html` — 点击「计算」
- `tools/agriculture/harvest-loss-rate.html` — 点击「计算」
- `tools/agriculture/harvest-planner.html` — 点击「📐 生成规划」
- `tools/agriculture/irrigation-calculator.html` — 点击「🏦 计算」
- `tools/agriculture/irrigation-uniformity.html` — 点击「计算」
- `tools/agriculture/machinery-efficiency.html` — 点击「计算对比」
- `tools/agriculture/mulch-coverage.html` — 点击「计算」
- `tools/agriculture/nongjijuzuoyexiaolv-mu-xiaoshi-duibi.html` — 点击「🧮 计算」
- `tools/agriculture/pesticide-dose.html` — 点击「🧪 计算」
- `tools/agriculture/pesticide-interval.html` — 点击「计算」
- `tools/agriculture/ratio-10.html` — 点击「🧮 计算」
- `tools/agriculture/seed-germination-rate.html` — 点击「计算」
- `tools/agriculture/soil-organic-matter.html` — 点击「计算」
- `tools/agriculture/temp-2.html` — 点击「🧮 计算」
- `tools/agriculture/temp-time-2.html` — 点击「🧮 计算」
- `tools/ai/ai-11.html` — 点击「计算」
- `tools/ai/ai-12.html` — 点击「计算」
- `tools/ai/ai-13.html` — 点击「计算」
- `tools/ai/ai-14.html` — 点击「计算」
- `tools/ai/ai-10.html` — 点击「计算」
- `tools/ai/ai-16.html` — 点击「计算」
- `tools/ai/ai-15.html` — 点击「计算」
- `tools/ai/ai-17.html` — 点击「计算」
- `tools/ai/ai-5.html` — 点击「计算」
- `tools/ai/ai-4.html` — 点击「计算」
- `tools/ai/ai-7.html` — 点击「计算」
- `tools/ai/ai-6.html` — 点击「计算」
- `tools/ai/ai-8.html` — 点击「计算」
- `tools/ai/ai-9.html` — 点击「计算」
- `tools/ai/attention-flops.html` — 点击「计算」
- `tools/ai/ai.html` — 点击「计算」
- `tools/ai/attention-head-dim.html` — 点击「计算」
- `tools/ai/cohens-kappa.html` — 点击「计算」
- `tools/ai/augmentation-multiplier.html` — 点击「计算」
- `tools/ai/context-window.html` — 点击「计算」
- `tools/ai/cosine-similarity.html` — 点击「计算」
- `tools/ai/cross-entropy.html` — 点击「计算」
- `tools/ai/dropout.html` — 点击「计算」
- `tools/ai/best-epoch.html` — 点击「计算」
- `tools/ai/elbow-wcss.html` — 点击「计算」
- `tools/ai/flops.html` — 点击「计算」
- `tools/ai/epoch-time.html` — 点击「计算」
- `tools/ai/auc-rank.html` — 点击「计算」
- `tools/ai/grad-accumulation.html` — 点击「计算」
- `tools/ai/k-means.html` — 点击「计算」
- `tools/ai/l1-l2.html` — 点击「计算」
- `tools/ai/inference-throughput.html` — 点击「计算」
- `tools/ai/lr-decay.html` — 点击「计算」
- `tools/ai/lr-warmup.html` — 点击「计算」
- `tools/ai/l1-l2-regularization.html` — 点击「计算」
- `tools/ai/min-max.html` — 点击「计算」
- `tools/ai/model-accuracy.html` — 点击「计算」
- `tools/ai/multi-agent-overhead.html` — 点击「计算」
- `tools/ai/precision-recall.html` — 点击「计算」
- `tools/ai/rag.html` — 点击「计算」
- `tools/ai/quantization-ratio.html` — 点击「计算」
- `tools/ai/rmse.html` — 点击「计算」
- `tools/ai/relu-leakyrelu.html` — 点击「计算」
- `tools/ai/sigmoid.html` — 点击「计算」
- `tools/ai/roc-auc.html` — 点击「计算」
- …… 其余 2727 页见 JSON

<!-- default-dirty:start -->
## 默认态脏输出扫描（只加载、不做输入操作）

- 扫描时间：2027/1/1 01:43:26
- 覆盖页数：**4854**
- 高优先（可见结果区出现占位符）：**0** 页 / 0 处
- 一般（可见文本出现占位符但不在结果区）：**16** 页 / 21 处
- 疑似（默认态结果区只有 0.00 一类零值）：**19** 页
- 导航超时/崩溃：**0** 页

> 口径：`headless:'new'` 只 `goto(load)` + 500ms 静置，不做任何点击/输入；只取**可见**文本节点（`getClientRects().length === 0`、`visibility:hidden`、`display:none`、`opacity:0`、`aria-hidden` 一律排除）；`<pre>/<code>/<textarea>/<script>/<style>/<noscript>/<template>` 整块排除（教学示例不算）；只读渲染文本、不读 `data-zh` 等属性值。命中串：`undefined`、`NaN`、`null`、`Infinity`、`[object Object]`。

> 抽样校验：先用 300 页确定性抽样（覆盖 127 个行业）验证口径，原始命中仅 1 处技术说明里的「甚至 NaN。」（已由「值位置」规则过滤），高优先/疑似均 0，误报率 0%；对照用例确认「⚠ undefined / 总收益：¥NaN / 结果区 0.00」能被抓到、`<pre>` 示例与隐藏元素不会被抓，随后才铺全量。

> 全量校验（4916 页）：结果区命中 1 页并经人工确认为真实缺陷；另有 21 处可见文本命中位于**非结果区**，逐条人工核对均为教学/代码/文档说明（含化学式 NaNO₂ 被 `NaN` 子串误触，已加字母边界修复；JSON 语法高亮的 null token 已由 `tree-token/jh-null` 规则排除），**不计入缺陷**。因此报告口径误报率为 **0%**。

### 高优先：可见结果区出现占位符（0 页）

| # | 页面 | 命中串 | 元素 | 结果区 |
|---|---|---|---|---|

### 一般：可见文本出现占位符（不在结果区，16 页）

- `tools/data/calc-2.html` — `{ } [ ] 字符串/数值/布尔/null`（td）
- `tools/data/calc-2.html` — `JSON.stringify(.,null,n)`（td）
- `tools/data/yaml-json.html` — `：null 或 ~`（li）
- `tools/data/yaml-json.html` — `str/int/float/bool/null/date`（td）
- `tools/it/ast-viewer.html` — `null`（span.ast-attr-val）
- `tools/it/clamp-calculator.html` — `NaN 参与比较时返回 NaN，需显式处理`（td）
- `tools/it/csharp-cheatsheet.html` — `int? n = null; if (n.HasValue) {} int v = n ?? 0; // null 合并 string? s = null; s?.ToUpper(); // null 条件`（div.cmd-example）
- `tools/it/csv-to-yaml.html` — `值为空时输出空字符串；如需 null 可后续手动替换。`（li）
- `tools/it/json-schema-generator.html` — `由样例数据递归推断 Schema：null 得 type=「null」；数组得 type=「array」，非空时对每个元素递归推断后合并为 items；字符串得 type=「string」，并按内容依次尝试识别 format——邮箱、URI、日期时间、日期、IPv4、IPv6、UUID；数字按 Number.isInt`（div.formula-eq）
- `tools/it/json-to-csv.html` — `输入 [{"id":1,"tags":["a","b"],"note":"=1+1"},{"id":2,"extra":null,"note":"hi \"x\""}] 会按所有对象键的并集生成四列 id、tags、note、extra。第一行的 tags 转成 json 文本并再次转义双引号，note 保留公式开头；`（div.dd-ex-body）
- `tools/it/json-to-toml.html` — `TOML 无 null，须省略该键或改用哨兵值`（td）
- `tools/it/json-to-xml.html` — `JSON.parse 后递归转 XML：null 输出 <标签 null="true" />；布尔与数字直接包标签；字符串包标签并做 XML 转义；数组逐项按同一标签名重复输出；对象对每个键递归、缩进为 depth 个两空格；标签名须匹配 ^[A-Za-z_][\w.-]*$，否则把非法字符替换为下划线并在必要时加下划`（div.formula-eq）
- `tools/it/json-to-yaml.html` — `null 表示`（td）
- `tools/it/json-to-yaml.html` — `null 写作 null 或 ~，两者等价`（td）
- `tools/it/php-cheatsheet.html` — `$name = "Alice"; $age = 30; $name = null; echo "Hi $name"; echo 'Hi ' . $name;`（div.cmd-example）
- `tools/it/php-cheatsheet.html` — `null 安全`（span.cmd-desc）
- `tools/it/regex-cheatsheet.html` — `返回数组或 null`（div.cmd-row）
- `tools/it/typescript-cheatsheet.html` — `let n: number = 1; let s: string = "hi"; let b: boolean = true; let nul: null = null; let un: undefined = undefined; let bi: bigint = 100n; let sym: symbol = Sy`（div.cmd-example）
- `tools/it/typescript-cheatsheet.html` — `strict 开启 null 检查与隐式 any 报错`（td）
- `tools/it/yaml-to-toml.html` — `TOML 无 null 类型，须省略键或改用占位值`（td）
- `tools/science/nth-root-calculator.html` — `为什么 (−8)^(1/3) 有时会得到 NaN？`（dt）

### 疑似：默认态结果区只有零值（19 页，需人工判断是否该提示「请输入」）

- `tools/dentistry/calc-1.html` — div#result.result-box：⚠️ 请填写龋坏（D）、缺失（M）、充填（F）牙数后再计算（填 0 表示该类牙为 0）。
- `tools/dermatology/vasi-vitiligo.html` — div#result.result-box：0.0% VASI 受累体表面积 / 未填写受累面积 各部位手掌单位均为 0：若确实无皮损，VASI 为 0；如有皮损，请按实际受累面积与脱色程度填写后再解读。
- `tools/edu/exam-gpa-calculator.html` — div.result-grid：- 📋 复制结果 ⬇️ 导出 TXT GPA 0 总学分
- `tools/fengshui/fengshui-calculator.html` — div#directionResult.direction-result：🧭 正北方向 · 0.0° 八卦方位：坎卦 · 五行：水 · 二十四山：壬 子 癸 坎 正北 · 水 艮 东北 · 土 震 正东 · 木 巽 东南 · 木 离 正南 · 火 坤 西南 · 土 兑 正西 · 金 乾 西北 · 金
- `tools/futures/option-payoff.html` — section.opt-result-interpret：📊 结果解读 盈亏结构 看涨期权买方盈亏 = max(到期价−行权价,0)−权利金；看跌相反。盈亏平衡点 = 行权价±权利金。卖方为买方镜像、收益封顶于权利金。 用途 绘制不同到期价下盈亏，评估策略风险收益；杠杆与时效（Theta）显著影响实际结果。 边界 本图按到期静态盈亏，未含希腊字母动态与保证金；期权高风险，仅供学习，实盘请合规并自担风险。
- `tools/it/sql-escape.html` — div.result-box：MySQL（默认）: 单引号 → \' 反斜杠 → \\ NUL → \0；NO_BACKSLASH_ESCAPES: 单引号 → ''，反斜杠不转义 PostgreSQL: 单引号 → '' 不转义反斜杠（默认） SQL Server: 单引号 → '' 不转义反斜杠
- `tools/language/grammar-checker.html` — div#result：✓ 太好了!未发现明显的语法问题 问题密度：0.00 处/句（良好）
- `tools/neurology/adas-cog.html` — div#result.result-box：0 ADAS-Cog 总分 当前为默认评分（0 分 = 正常），请按实际查体修改后查看解读。
- `tools/neurology/dhi.html` — div#result.result-box：0 DHI 总分 当前为默认评分（全部选「否」= 0 分），请按实际情况修改后查看解读。
- `tools/neurology/nihss.html` — div#result.result-box：0 NIHSS 总分 当前为默认评分（0 分 = 正常），请按实际查体修改后查看解读。
- `tools/neurology/qmg.html` — div#result.result-box：0 QMG 总分 当前为默认评分（0 分 = 正常），请按实际查体修改后查看解读。
- `tools/neurology/rls-severity.html` — div#result.result-box：0 IRLS 总分 当前为默认评分（全部选「无」= 0 分），请按实际症状修改后查看解读。
- `tools/neurology/sara.html` — div#result.result-box：0 SARA 总分 当前为默认评分（0 分 = 正常），请按实际查体修改后查看解读。
- `tools/neurology/updrs.html` — div#result.result-box：0 UPDRS-III 总分 当前为默认评分（0 分 = 正常），请按实际查体修改后查看解读。
- `tools/nutrition/estimate-2.html` — div#result.result-box：请选择食物或填写额外钠摄入量（大于 0）后再估算。
- `tools/pet-training/command-repetition.html` — div#result.retention-main：0% 模型估算很低；不代表实测状态，请记录真实成功率后再决定是否降难度
- `tools/pulmonology/rater-13.html` — div#res.result-box：Wells 评分结果 0 Wells总分 当前为默认评分（各项目均选「否」），请按实际临床资料修改后查看解读。
- `tools/science/logic-gate-simulator.html` — div.output-panel：输出 Q 0 📋 复制结果 ⬇️ 导出 TXT
- `tools/textile/dye-mixer.html` — div#result：请选择至少一种染料，并把至少一种相对比例调到大于 0。当前无可保存、可复制的配方。

<!-- default-dirty:end -->
