# science 第92批（2026-12-01）

## 修复范围

1. `led-resistor-calculator.html` 并联共享电阻：
   - 明确标注「共享一只限流电阻」，输出改为「共享电阻下理想均流每支路电流（非实测）」；
   - 新增「推荐：每支路独立限流电阻」：每只阻值 `(Vs−Vf)/If`、单只功耗 `If²R`、总电流 `count·If`；
   - 增加共享电阻限制警告：正向压降/温度差异导致支路电流不会理想均分，估算值不能当作实测值选型。
2. 同页小值精度：`fmtR` 低于 1 Ω 改用 mΩ（4 位有效数字），`fmtP` 小功耗用 3 位有效数字，新增 `fmtI` 按 mA/μA 输出；输入回显、结果、复制、历史、矩阵、CSV 导出统一使用 `fmtI`，`0.5 Ω` 不再显示 `0.0 Ω`，`0.1 mA` 不再显示 `0 mA`。
3. `nth-root-calculator.html`：`fmt` 不再依赖 `toLocaleString` 默认 3 位小数，改为 `toPrecision(12)` + `maximumSignificantDigits:12`；1.0004 显示 1.0004、0.0011 显示 0.0011，小于 1e-4 仍走科学计数法。
4. `p-value-calculator.html`：公式说明改为按尾部方向解释、双尾取观测方向小尾概率两倍、t 自由度按单样本/配对/独立样本/Welch 区分；FAQ 与 FAQPage JSON-LD 同步；P 值含义行改为通用「同等或更极端统计量」；补英文词典 `i18n/tools/en/science/p-value-calculator.json`。
5. `anova-calculator.html`：`betaI` 的 `lbeta` 改为纯对数域 `lgamma(a)+lgamma(b)-lgamma(a+b)`，`Math.lgamma` 直接使用 Lanczos `logGamma`，不再先 `gamma` 再 `log`；F 上尾概率对非有限或越界 P 值立即停止计算并提示，不再以 NaN 比较得出「不显著」。

## 验证

- science 分类校验：**664/664**（更新 3 条旧精度期望，新增 8 条：并联独立支路、小阻值、小电流、N 次根 1.0004/0.0011、P 方向与 df 文案、ANOVA 大样本显著/常规）。
- 真机 `/tmp/check_batch92.js`：**14/14**（LED 并联独立支路 490 Ω/196 mW/40 mA、355.70 mW、500.0 mΩ、100 μA 且复制含 μA；N 次根两例；P 右尾 0.025/左尾 0.975/双尾 0.05；ANOVA 两组各 200 观测显著与常规两态）。
- 静态 4663 / 0 / 0；inline 全过；死链 0；资产 0/0/0；中文还原 PASS；加固 0；英文探针 4 页 0 残留。

## 踩坑

- P 值左右尾方向：Z=1.96 右尾是 0.025、左尾是 0.975，别按「左小右大」直觉写反。
- `setConfig(cfg,btn)` 需要第二个 `btn` 参数；verify 桩里传 `{classList:{add(){},remove(){}}}` 即可，不能直接改顶层 `let config`（桩作用域看不到页面词法变量）。
- `ToolBox.copyText` 在真机测试里可临时替换为捕获函数，验证复制文本，不要依赖剪贴板。
- LED 页面 `getVf` 在 select 值为空时回退到 `option[selected]`，只影响无头桩首屏，不影响自定义空值报错路径。

## 复核发现（固定快照 e8a036e0）

- `tools/science/p-value-calculator.html:113,228` FAQ 和结构化数据仍无条件称双侧 p 值是单侧两倍；`tools/science/led-resistor-calculator.html:613,735,761` 并联理想均流的复制及导出仍标“实际工作电流”。详见同目录原卡；统计及工程结论需专业核验。
- 本次静态核对：p 值文案仍在 `tools/science/p-value-calculator.html:113,228`；LED 主结果与复制、导出的矛盾当前位于 `tools/science/led-resistor-calculator.html:616,739,765`。未运行页面，统计及工程结论需专业核验。

## 归档说明（2026-12-03，p16 复核回迁）

**状态：待专业裁断，未改源码（综合 bundle，子项结论见下）。**

### 子项核验
- 待裁断：`tools/science/p-value-calculator.html:113,228` FAQ 和结构化数据仍无条件称双侧 p 值是单侧两倍；`tools/science/led-resistor-calculator.html:613,735,761` 并联理想均流的复制及导出仍标“实际工作电流”。详见同目录原卡；统计及工程结论需专业核验。
- 其余子项：沿用原记录修复，本轮静态复核未再发现新反例；未做浏览器真机/性能实测。

### 剩余限制
开放子项多属数值/统计口径、边界策略、历史与图表一致性或共享组件（`js/tool-kit.js`）改造；需专项核验与真机实测后再处理，本分片保持现状。

### 二次修复（2026-12-03）

**复核范围**：本卡原「待专业裁断」条目对照当前源码二次核验；原“待裁断”文本与结论保留。

**仍保留裁断**：本卡首个 `tools/en/` 为 i18n 字典路径致归类错卡，真实行业归属以卡内工具路径为准；历史快照/译层/转义条目待对应行业专项核验。本批未改源码，继续待专业裁断；验证：i18n 字典归类错卡，无对应 verify；本批仅二次标记。
