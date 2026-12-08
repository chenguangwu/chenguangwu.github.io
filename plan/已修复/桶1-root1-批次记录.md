# 桶1（root1）批次记录 — fix/auto-root1

基线 commit `ed81893559`。仅本地提交，不 push。

## 批次 1：packaging（卡片 1、2）

**卡片**
- `包装工具明细导出使用节流历史.md`
- `包装工具错误态复制校验提示.md`

**涉及页面**：`tools/packaging/calc-66.html`、`strength-11.html`、`strength-12.html`、`shousuomo-shousuolv-refeng-canshu.html`

**修复口径**
- 新增页面级有效态标志 `__tbOk`：`calc()` 起始置 `false`，成功渲染后置 `true`；各非法早退路径保持 `false`。
- `copyRes()`：`__tbOk=false` 时不写剪贴板，按当前语言弹 warning 提示先完成有效计算；不再把错误提示当结果复制。
- TBKit 历史包装器 `__XxxExtras()`：补 `__tbScore===0` 门禁，校验失败不写入历史记录（strength-11 原有门禁保留）。
- 导出函数 `__XxxExport()`：`__tbOk=false` 时拦截并提示，不再导出节流历史表冒充当前结果；有效态改为由当前快照（label/值）+ 当前结果文本生成当前明细 CSV（`TBKit.util.exportCsv`），不再读取历史渲染表。

**verify**：packaging 27/27 → 35/35（新增 8 条：4 非法态 `__tbOk=false` + 错误提示点名，4 有效态 `__tbOk=true`）。
**英文探针**：4 页 `_en_i18n_probe.mjs --check` 残留 0。
**真机用例**：未跑 Puppeteer（harness 桩内 `TBKit` 不加载，历史写入路径在桩内不可观测）；剪贴板/CSV 实际下载留未覆盖面。
**未覆盖面**：历史摘要独立导出入口未单独建；CSV 列名为页面 label 文本，未做逐字段单位结构化；三语言实际下载未真机核对。

## 批次 2：glass（卡片 25、26）

**卡片**
- `玻璃工具明细导出使用节流历史.md`
- `玻璃工具错误态复制占位及厚度信息缺失.md`

**涉及页面**：`tools/glass/annealing-curve.html`、`snell-refraction.html`、`thickness-selection.html`、`cutting-score.html`、`thermal-bend.html`

**修复口径**
- 复制：annealing/snell/thickness 三页原先在找不到 `.big-result` 时回退复制固定中文占位（「玻璃退火曲线结果/折射率计算结果/玻璃厚度推荐结果」）。改为无有效结果时弹当前语言 warning、不写剪贴板；有效时复制整段 `#result` 文本（厚度页补齐面积、跨度、场景与设计限制，不再只取主结果节点）。
- 导出：五页原先导出由 `TBKit.history.list().slice(0,10)` 渲染的历史表。改为有效态才导出，由当前快照（label/值）+ 当前结果文本生成当前明细 CSV；无效态拦截并提示。cutting 沿用既有 `__cut_valid` 标志，thermal 沿用 `__thermalValid` 并在 calc 入口清空（避免非法态保留旧有效结果）。
- 历史包装器 `__XxxExtras()` 五页补 `__tbScore===0` 门禁，校验失败不写历史。

**verify**：glass 12/12 → 17/17（新增 5 条非法态用例，断言错误提示在位且有效结果标记缺失）。
**英文探针**：5 页残留 0。
**真机用例**：未跑 Puppeteer；桩环境 `querySelector` 为桩件，回归用例走文本断言。
**未覆盖面**：CSV 未做逐字段单位结构化；三语言下载、剪贴板真机未核对。

## 批次 3：jewelry（卡片 27）

**卡片**：`珠宝工具错误态复制占位文字.md`

**涉及页面**：`tools/jewelry/diamond-carat.html`、`gold-purity.html`、`pearl-grading.html`

**修复口径**：三页 `copyResult()` 原先在结果节点缺失时回退复制固定中文占位（「钻石克拉估算结果/黄金纯度换算结果/珍珠分级结果」）。改为无有效结果节点（`.big-result`/`.grade-result`）时弹当前语言 warning、不写剪贴板；有效时复制整段 `#result` 文本。

**verify**：jewelry 15/15 → 18/18（新增 3 条非法态用例：错误提示在位且有效结果标记缺失）。
**英文探针**：3 页残留 0。
**未覆盖面**：剪贴板真机未核对；珠宝页导出历史表行为本卡未要求，未改。

## 批次 4：transport / aquaculture / railway（卡片 8、29）

**卡片**
- `明细CSV导出历史摘要而非当前结果.md`
- `铁路工具明细CSV导出限量历史摘要.md`

**涉及页面**：`tools/transport/calculator-calc-depreciation.html`、`tools/aquaculture/hardness-water-quality.html`、`tools/railway/power-5.html`、`tools/railway/diaoche-zuoye-xiaolv-youhua.html`

**修复口径**
- 导出：四页原先导出 `history.list().slice(0,10)` 渲染的历史表。改为有效态才导出，由当前快照（label/值）+ 当前结果文本生成当前明细 CSV；无效态拦截并清空历史表、提示重算。transport/railway power-5 新增 `__tbOk` 有效态标志；aquaculture 沿用 `__aqValid`；railway diaoche 沿用 `__diaoche_valid`。
- 复制：transport/railway power-5 补 `__tbOk` 守卫；diaoche 补 `__diaoche_valid` 守卫；aquaculture 既有守卫保留。
- 历史包装器：transport/aquaculture 补 `__tbScore===0` 门禁（railway 两页原有门禁保留）。

**verify**：transport 42→44、aquaculture 19→20、railway 8→10（新增非法态/有效态用例；aquaculture 初次回归发现导出函数多留一个 `}` 导致初始化失败，已修复）。
**英文探针**：4 页残留 0。
**未覆盖面**：CSV 未做逐字段单位结构化；下载真机未核对。

## 批次 5：nuclear（卡片 10/11/14/15/18/21/22/23 已修复；16/17/20 部分；9/12/13/19 未覆盖）

**已修复卡片（归档）**
- `核物理工具-半衰期非正值仍产生无效结果.md`
- `核物理工具-历史比较使用固定物理常数.md`
- `核物理工具-平均寿命情景表比值分母错误.md`
- `核物理工具-微小衰变概率计算与显示精度.md`
- `核物理工具-活度计算允许负核数与负衰变参数.md`
- `核物理工具-衰变历史比较固定质子质量.md`
- `核物理工具-质量亏损和反应Q值历史比较固定常数.md`
- `核物理工具-零衰变常数显示有限半衰期.md`

**涉及页面**：`tools/nuclear/mean-life.html`、`mean-life-from-halflife.html`、`decay-constant.html`、`activity.html`、`activity-decay.html`、`nuclear-radius.html`、`specific-activity.html`、`radioactive-decay.html`、`mass-defect.html`、`binding-energy-per-nucleon.html`、`decay-fraction.html`、`dose-equivalent.html`、`activity-from-halflife.html`；`survival-probability.html` 复核既有校验未改。

**修复口径**
- 非正值拦截：mean-life / mean-life-from-halflife / decay-constant 补 `th<=0` 正数校验；activity 拒绝负 λ/负 N；activity-decay 拒绝负 a0/负 λ/负 t；空态守卫仅判空串/有限性，0 作为合法值保留。
- 历史比较去固定常数：nuclear-radius 记实际半径 `Rfm`、specific-activity 记 `a`、radioactive-decay 记剩余核数 `n`、mass-defect 记 `dm`、activity 记 `A`、binding-energy-per-nucleon 记 `bea`；对应 `diffBox` 比较实际结果键，不再记录/比较质子质量常数 MP。q-value(→Q)、reaction-rate(→R)、activity-decay(→A) 既有实际结果比较，复核保留。
- 平均寿命比值：mean-life / mean-life-from-halflife sweep 比值行由 `τ/th0`（默认半衰期）改为 `τ/th`（本行半衰期），恒等于 1/ln2。
- 微小衰变概率：decay-fraction 用 `-Math.expm1(-λt)` 替代 `1-exp(-λt)`，|x|<1e-4 走 toExponential；λ=0 显示「无有限半衰期」。
- 情景失真：decay-constant / activity-from-halflife sweep 图表序列保留原始值（去掉 `Math.round(*1e6)/1e6` 取整）；sweep 返回 null 时 chart/table 清空旧 DOM。
- 英文双语：dose-equivalent 主区四张结果卡 + 明细表、activity-decay 主区/明细标签改 `TBKit.util.isEn()` 内联双语。

**verify**：nuclear 89/89 → 96/96（新增 7 条：activity 负 λ、activity-decay 负 λ、decay-constant 负 th、mean-life 负 th，及既有 decay-fraction 三条；无回退）。
**英文探针**：dose-equivalent / activity-decay / activity / activity-from-halflife / decay-constant / mean-life / mean-life-from-halflife / nuclear-radius / specific-activity / radioactive-decay / mass-defect / binding-energy-per-nucleon 残留均 0。
**部分覆盖（未归档，留在 plan 根目录）**
- 卡16 无效后旧情景图：仅 decay-fraction/mean-life/mean-life-from-halflife/decay-constant/activity-from-halflife 补清旧图；half-life-from-lambda、gamma-attenuation、absorbed-dose、effective-halflife 等未逐一核对。
- 卡17 活度旧数据/微小值：activity-from-halflife sweep 原始值+清旧图、activity/activity-decay 负值拦截；其余活度页未全量核。
- 卡20 英文动态结果中文：仅 dose-equivalent、activity-decay 改双语；其余 nuclear 页动态中文残留未全量排查。
**未覆盖面（未归档，留在 plan 根目录）**
- 卡9 半衰期输入失效时情景与图表精度（half-life-from-lambda 等）未改。
- 卡12 反应率与比结合能情景失真：reaction-rate sweep 未核（BE/A 历史已修）。
- 卡13 射线衰减/吸收剂量情景未同步：gamma-attenuation、absorbed-dose 未改。
- 卡19 短半衰期情景值显示为零：effective-halflife、half-life-from-activity-nuclei 未改。
- 剪贴板/下载/多语言真机未核对；历史记录与 diffBox 在桩 harness 内无 TBKit，未做运行时探针。

## 批次 6：urban / photo / chinese / tunnel / music / 无障碍（卡片 4/5/6/7/24/28/30/31/32/33/34；卡 3 部分）

**已修复卡片（归档）**
- `城市规划-无效输入可能记录为通用历史.md`
- `城市规划-日照与停车无效结果可能写入通用历史.md`
- `城市规划工具历史回放遗漏计算模式.md`
- `摄影计算工具-闪光星空视角等明细导出历史表.md`
- `汉字工具-辅助平面字符可能被截断.md`
- `通用结果页签-控件与内容缺少无障碍关联.md`
- `隧道工具-无效结果可能写入通用历史.md`
- `隧道工具-衬砌及通风默认预设未恢复完整状态.md`
- `隧道工具-默认预设遗漏计算字段.md`
- `音乐工具-全局空格拦截控件与重复计拍.md`
- `音乐工具-试听时切换音阶仍播放旧音.md`

**涉及页面与修复口径**
- urban 历史门控：building-height / population-density / land-use / calc-spacing / parking-ratio 的通用历史包装器补 `if(!window._lastResult) return;`（calc-spacing 用独立标志 `__calcSpacingOk`），校验失败不写记录、不重建历史表；有效但未达标结论仍保留（不以通过/未达标文案推断失败）。
- urban 模式回放：building-height / population-density 快照记录 `__mode`，回放先 `__applyMode()` 切回原模式页签与分区，再恢复控件并计算；`setMode` 拆出可脱离按钮参数的 `__applyMode`。
- photo 导出：photo-3..7 新增有效态标志（`__pNok`），无效态拦截提示并清空历史表；有效态由当前快照 label/值 + 当前结果文本生成当前明细 CSV（`TBKit.util.exportCsv`），不再导出节流历史表；历史包装器同样只在有效态记录。
- chinese 代理对：radical-lookup 改 `Array.from(...)[0]` 取码点；character / stroke 输入移除 `maxlength="1"`（原生长度按 UTF-16 单元截断代理对），读取仍走 `Array.from`。
- 无障碍页签：nd-filter / table-turnover / fertilizer-ppm 的本地 `tabify()` 为每个页签补 `role=tab`、唯一 `id`、`aria-controls`（对应面板 id 集合），面板补 `role=tabpanel` + `aria-labelledby`；`show()` 同步 `aria-selected`、`tabindex`、`hidden`。
- tunnel 历史门控：advance-rate / support-design / lining-thickness / ventilation-calc 包装器补 `if(!window._lastResult) return;`。
- tunnel 预设补全：advance-rate 默认预设补 `inHours/inDays/inTarget`；support-design 补 `inShape`；lining-thickness 补 `inH/inShape/inRange`；ventilation-calc 补 `inLv/inFans/inStandby/inMargin`，与 HTML 默认值一致。
- music 空格：detector / random-training-rhythm 全局空格处理排除 INPUT/TEXTAREA/SELECT/BUTTON/A/contenteditable、忽略 `e.repeat` 与修饰键组合，保留原生控件空格/回车行为。
- music 旧音清理：sheet-music `setKey`、music-theory `setRoot/renderScale/renderChord` 切换音高设置前先 `stopAll()` 停止已排程旧节点。

**verify（改前 → 改后，无回退）**：urban 31→31、photo 131→131、chinese 24→24、tunnel 13→13、music 96→96、restaurant 39→39、gardening2 13→13。
**英文探针**：23 个改动页残留均 0。
**部分覆盖（未归档，留在 plan 根目录）**
- 卡3 `城市规划-多模式预设未作用当前模式`：已补模式持久化与回放（卡6），但辅助预设（小规模/大规模/极端工况）仍只作用日照/密度模式字段；跨模式完整案例阈值待专业核验，未为航空/楼层/容量模式编造参数。
**未覆盖面**
- 历史记录、diffBox、预设栏、CSV 导出在桩 harness 内无 TBKit，未做运行时探针；未补对应 verify 用例（无可达的强判别节点）。
- 无障碍树/读屏、键盘方向键、空格长按、音频实际听音、CSV 下载真机未核对。
- tunnel 通风切换模式时预设不主动切模式（两模式字段均已填默认）；未实现按模式分组的完整快照。

---

## 批次7 nuclear 情景同步 / 小值精度 / 残留中文补扫（2026-12-08）

**归档卡片（7 张，git mv 至 plan/已修复/）**
- `核物理工具-半衰期输入失效时情景与图表精度.md`
- `核物理工具-反应率与比结合能情景失真.md`
- `核物理工具-射线衰减和吸收剂量情景未同步.md`
- `核物理工具-无效输入后保留旧衰变情景图.md`
- `核物理工具-活度情景旧数据及微小值失真.md`
- `核物理工具-短半衰期情景值显示为零.md`
- `核物理工具-英文动态结果和明细仍显示中文.md`

**涉及页面与修复口径**
- 情景旧图清理：gamma-attenuation / absorbed-dose / half-life-from-lambda / binding-energy-per-nucleon / specific-activity / reaction-rate 的 chart/table 在 sweep 返回 null（非法或非正输入）时清空旧 DOM，不再 `if(!s)return` 保留上一次情景；主区、情景、导出共用既有校验。
- 图表数据去取整：reaction-rate 图 R 不再 `Math.round`（小反应率 1e-8 不再画成 0）；binding-energy-per-nucleon 图 per 保留原始值；specific-activity 图 a 保留原始值；activity-from-halflife 图 A 已为原始值，Ci 行与横轴半衰期改科学计数；decay-constant 图 λ/剩余百分比保留原始值；mean-life-from-halflife / effective-halflife / half-life-from-activity-nuclei 图数据不再乘千取整。
- 小值自适应精度：mean-life-from-halflife、binding-energy-per-nucleon、effective-halflife、half-life-from-lambda（仅情景表）、half-life-from-activity-nuclei 对 |x|<1 的非零值用 `toExponential(3)`，≥1 用固定小数，避免短半衰期/小结合能/小剂量被固定格式显示为 0；half-life-from-activity-nuclei 复用既有 `__hlanFmt`。
- 校验口径对齐：gamma/absorbed/reaction-rate/specific-activity/activity-from-halflife sweep 门控由 `<=0` 放宽到 `<0`（0 在主模型合法，按零值/平坦情景处理）；λ=0 稳定核素路径清空情景图与表。
- 英文：dose-equivalent / activity-decay 主区与明细行内联 isEn 双语（批次5已改），本批 en 探针复核 0 残留。

**verify（改前 → 改后，无回退）**：nuclear 96→99（新增 3 条强判别用例：mean-life-from-halflife th=0.001 → 1.443e-3；effective-halflife tp=tb=0.001 → 5.000e-4；half-life-from-activity-nuclei N=1,A=1 → 2.196e-8 年）。其余行业复核无回退：urban 31/31、photo 131/131、chinese 24/24、tunnel 13/13、music 96/96、restaurant 39/39、gardening2 13/13、transport 44/44、aquaculture 20/20、railway 10/10、packaging 35/35、glass 17/17、jewelry 18/18。
**英文探针**：本批 13 个改动/复核页残留均 0。
**部分覆盖（未归档，留在 plan 根目录）**
- 卡3 `城市规划-多模式预设未作用当前模式`：辅助预设仍只作用日照/密度模式字段；航空/楼层/容量模式的完整自洽案例阈值待专业核验，未编造参数。
**未覆盖面**
- 情景图表/历史/CSV 在桩 harness 内无 TBKit 与图表库，新增用例只断言主区可达数值串；图表坐标标签、CSV 语言、移动端未真机核对。
- decay-constant 主区平均寿命 τ 仍固定 3 位小数（小半衰期边界未改，避免回归既有断言）；absorbed-dose 主区 D 仍 toFixed(4)，小剂量边界未改。
- 其余未列入本批卡片的 nuclear 页（age-from-activity、binding-energy、carbon-dating-age、fission-energy-yield、mass-defect、nuclear-radius、pair-annihilation、q-value、radioactive-decay、survival-probability 等）情景取整/旧图未逐一排查。
