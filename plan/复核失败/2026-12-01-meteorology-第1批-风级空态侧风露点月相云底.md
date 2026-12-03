# meteorology 第1批修复记录（2026-12-01）

## 工作区信息

- 仓库根（只读参考）：`/Users/cgw/project/cgw/chenguangwu.github.io`，未在根目录写文件、未做 git 写操作。
- 工作 worktree：`/Users/cgw/project/cgw/wt-met`，分支 `fix/met-20261201b`，基线 `master@68c6ace204`。
- 批次范围：`plan/meteorology/` 原始顺序前 5 张 `.md` 卡片；只改本批涉及文件。
- 本机验证：专属服务端口 **8156**（`python3 -m http.server 8156 --directory /Users/cgw/project/cgw/wt-met`），curl 校验服务的是 worktree 新代码；结束已 `pkill -f "http.server 8156"`。

## 改动文件

- `tools/meteorology/taifengdingqiang.html`
- `tools/meteorology/jiaotongqixianganquantishi.html`
- `tools/meteorology/temp-pressure.html`
- `tools/meteorology/calc-55.html`
- `tools/meteorology/cloud-base-height.html`
- `guides/calc-55-guide.html`
- `i18n/tools/content_deepdive.json`
- `i18n/tools/en/meteorology/taifengdingqiang.json`
- `i18n/tools/en/meteorology/jiaotongqixianganquantishi.json`
- `i18n/tools/en/meteorology/temp-pressure.json`
- `i18n/tools/en/meteorology/calc-55.json`
- `i18n/tools/en/meteorology/cloud-base-height.json`
- `i18n/tools/en/meteorology/_index.json`（reindex 资源守卫）
- `scripts/verify_meteorology_calc.js`（新增 9 条用例）
- `scripts/_probe_met_batch1.mjs`（新增本批真机探针，Puppeteer + 无头 Chrome，非桩）

构建产物（sitemap.xml、sitemap_lastmod.json、sw.js、`json/*.json`、`zh-tw/`）未暂存提交。

## 逐卡处置

### 1. 台风定强-风级错位与经验公式边界（`taifengdingqiang.html`）

**原问题（基线已核实，仍存在）**
- 蒲福阈值数组 `[0.3,1.6,…,32.7]` 满足阈值时赋「数组下标」，0.3–1.5 m/s 被记 0 级、整体低一级；≥32.7 另用特判补 12 级。
- 中心气压留空时 `getNum` 回退 0 → ΔP=1010 → 凭空算出超强风与等级。
- 单一气压经验值被直接写成「紧急防台避险 / 启动应急响应」类官方指令口径。

**根因**：风级映射下标与档位错位；空值无守卫；结论文案缺「经验估算、非官方指令」限定。

**改法**
- 风级改为满足第 i 档记 `i+1` 级（`<0.3` 为 0 级，`≥32.7` 为 12 级），删除 12 级特判。
- Pc 留空 / 非数值 → 提示「请填写中心最低气压 Pc (hPa) 后再计算。」，清空结果，不按 0 兜底；ΔP≤0（Pc≥1010 hPa）显示「未达热带低压」说明，不出强风结论。
- 提示语改为经验参考口径，结果区固定附「本结果为 Atkinson-Holliday 经验式估算，仅作强度参考，不替代官方定强与应急指令」；notes 补「未考虑风速平均时长、海域与观测方式」。
- 公式说明块同步新口径；`formula-desc` 由 `<p>` 改为 `<div>`。

**校验口径与实际数值（node 实跑）**
- Pc=920：ΔP=90，Vkn=164.7 节，**Vms=84.7 m/s**（沿用既有 A 类用例）。
- Pc=1006：ΔP=4，Vkn=24.8 节，**Vms=12.5 m/s**，10.8≤12.5<13.9 → **蒲福 6 级**；旧代码会误显 5 级。
- Pc=920 档位：84.7≥51.0 → 超强台风。

### 2. 交通气象-单一温度和风速推断结冰侧风（`jiaotongqixianganquantishi.html`）

**原问题（基线已核实，仍存在）**
- 负能见度、负风速被 `Math.max(0, …)` 静默截为 0，再按良好条件出结果。
- 只凭路面温度判结冰/无结冰；总风速直接称「侧风」，未给道路走向与风向。
- 固定阈值输出彩色预警与「封闭高速 / 禁止通行 / 禁行高车」等官方管制口径。

**根因**：非法域无拒绝守卫；概念上把总风速当侧风分量；风险提示越界为官方管制结论。

**改法**
- 守卫：vis<0 → 「能见度不能为负数（≥0 m）。」；v<0 → 「风速不能为负数（≥0 m/s）。」；rt 超出 −50～60 °C 提示核对输入。
- 风速行更名「横风(总风速估算)」，说明真实侧风分量需道路走向与风向；结冰说明补「仍需结合路面湿度与实况判断」。
- 降级管制口径：恶劣/极端档提示改为降速控距、谨慎通过，是否封路以交管现场管制为准；删除「严禁通行 / 禁行高车 / 立即封闭道路」等表述；结果区附经验参考、不替代官方预警与现场管制的说明。
- 公式说明块与 notes 同步；`formula-desc` 由 `<p>` 改为 `<div>`。

**校验口径与实际数值（真机 + verify）**
- vis=120 / rt=−5 / v=8：vis<200 → 浓雾(红色)；rt<−3 → 路面严重结冰(红色)；maxLv=3 → **红色预警**。
- vis=−5 → 拒绝提示；v=−3 → 拒绝提示（不再截 0）。
- vis=42 / rt=42 / v=42：强浓雾(特级)、路面无结冰风险、强横风(红色)（B 类用例断言新文案）。

### 3. 温压湿度-极端温度与饱和状态说明（`temp-pressure.html`）

**原问题（基线已核实，仍存在）**
- 只挡 T<−273.15，T=−273.15 时 Tk=0 除零；未校验 Magnus-Tetens 经验式有效温区。
- RH=100% 详情仍写「尚未饱和」；RH=0% 时 e=0、ln(0)=−∞，露点不可表示却只回退破折号、无说明。
- 任一输入留空直接静默清屏，无提示。

**根因**：边界温度与经验式适用区间未校验；饱和/干燥分支文案与公式行为脱节；空态无提示。

**改法**
- 严格 `T ≤ −273.15` 拒绝（绝对温度必须 >0 K）；T 在 −45～60 °C 区间外时结果区附精度下降提示（仍计算，标注仅供参考）。
- RH=100%：详情「空气中水汽饱和，露点等于气温」；RH=0%：「近于绝对干燥，露点温度在本模型下不可表示」，露点卡显示 —。
- 空值守卫：任一留空/非数值 → 「请完整填写气温、相对湿度与气压。」
- 公式说明块补有效温区；`formula-desc` 由 `<p>` 改为 `<div>`。

**校验口径与实际数值（node 实跑）**
- T=30 / RH=50 / P=1000：ρ≈**1.140 kg/m³**（既有 A 类用例）。
- T=25 / RH=100 / P=1013.25：e=es，Td=25.0°C，详情判「已达饱和」。
- T=25 / RH=0：e=0，露点不可表示。
- T=−280：拒绝「气温不能低于 −273.15 °C」（既有 B 类用例，断言串保留前缀兼容）。

### 4. 月相-下次满月时间与升落估算（`calc-55.html` + `guides/calc-55-guide.html`）

**原问题（基线已核实，仍存在）**
- 距下次满月取「最短绝对距离」`|age−14.7653|`，过了满月后把「距上次满月」误报成「距下次满月」。
- SEO 与正文混入气压/温度单位换算内容：meta/og/twitter/JSON-LD description、FAQPage JSON-LD、deep-dive 场景/算例/FAQ、指南页正文与 FAQ、相关工具链到单位换算器。

**根因**：周期差值未做向前取模；deep-dive 沿用了其它气象工具的换算模板，与本工具主题不符。

**改法**
- 下次满月改为向前差值：`nextFull=(14.7653−age+SYNODIC)%SYNODIC`。
- 清掉页面与指南中全部 hPa/mmHg/atm、°C/°F/K 换算残留；deep-dive 数据源 `content_deepdive.json` 重写为月相场景/算例/FAQ（构建据此重生成 HTML）；指南 FAQPage JSON-LD 同步换为月相问答。
- info-box 补「未输入观测地点与时区，月升月落为几何近似；高纬极昼/极夜可能整段不可见，以天文年历为准」。

**校验口径与实际数值（node 实跑）**
- 月龄 12：照明率 91.6%，盈凸月/Waxing Gibbous；距下次满月 **2.8 天**（既有用例）。
- 月龄 20：向前差 `(14.7653−20+29.5306)%29.5306=24.30` → **24.3 天**；旧口径会误给 5.2 天。
- 月龄 42：取模 12.47，距下次满月 2.3 天（既有 B 类用例回归通过）。

### 5. 云底高度-地面相对高度与适用条件不清（`cloud-base-height.html`）

**原问题（基线已核实，仍存在）**
- 结果只写「估算云底高度」，未说明是相对起始气团的抬升凝结高度（LCL）近似、不是海拔；缺必要假设与不确定性说明。

**根因**：输出口径缺少基准与适用边界；无站点海拔换算入口。

**改法**
- 新增选填「站点海拔 (m)」；结果卡区分「估算云底高度 H（相对起始气团）」与「近似海拔高度（站点海拔 + H）」；海拔留空时不出海拔卡。
- 结果区与 notes 固定说明：LCL 经验近似，受气团混合、云型、抬升率影响，不能替代激光云高仪实测或航空天气资料；海拔留空/非数值分别守卫。
- 公式说明块同步；`formula-desc` 由 `<p>` 改为 `<div>`；deep-dive 两条算例改为与页面 125 m/°C 口径一致（10°C→1250 m≈4100 ft；2°C→250 m≈820 ft）。

**校验口径与实际数值（node 实跑）**
- T=30 / Td=15：ΔT=15°C，**H=1875 m**（6151.6 ft），露点 59.00°F（既有 A 类用例）。
- 叠加站点海拔 500 m：**近似海拔 2375 m**。

## 验证结果

### verify 脚本（桩内计算用例）

- 命令：`node scripts/verify_meteorology_calc.js`
- 结果：**101/101 全绿**；基线 92 条，本批 **新增 9 条**（台风空值守卫、Pc1006 风级；交气负能见度、负风速；温压空值、RH100 饱和、RH0 干燥；月相月龄 20；云底海拔换算）。
- 既有 B 类弱用例中涉及旧文案者已同步更新断言，避免回显/默认态逃生。

### 真机（Puppeteer + 无头 Chrome，非桩）

- 探针：`scripts/_probe_met_batch1.mjs`；Chrome `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`；`puppeteer-core` 经 `createRequire('/Users/cgw/node_modules/')` 加载。
- 5 页中文态主流程全部 PASS，无 pageerror；关键数值见上「逐卡处置」。
- curl 校验：5 个改动页在 8156 端口均能 grep 到本批新增关键串（新代码已生效，无旧服务残留）。

### 英文态探针

- 命令：`node scripts/_en_i18n_probe.mjs --check meteorology/<slug>`（5 个 slug 逐一）。
- 结果：**5/5 页残留 0**；第三层字典新增/替换条目后已 `--reindex meteorology` 重建 `_index.json`，并 `_build.py` 刷新 SW 版本戳。

### 轻量门禁

- `python3 _build.py`：**exit 0**。
- `python3 _test_static.py`：**通过 4663 / 失败 0 / 告警 0**。
- `python3 _audit_links.py --check`：**0 死链**（16809 文件 / 166573 内链）。
- `python3 _audit_assets.py --check`：**0 资产死链 / 0 lang 缺失 / 0 重复 id**。
- 构建后复查：5 页关键串存活（台风守卫提示、横风口径、温压完整填写提示、月相 24.3、云底近似海拔），calc-55 无 hPa/mmHg/单位换算残留。

## 未覆盖项 / 遗留

1. **既有动态结果区标签的英文态未全量翻译**（基线遗留，非本批引入）：真机英文态下，台风「最大风速 (m/s/节)、蒲福风级」等 JS 拼装标签、交气「黄色/橙色/红色预警」等级名、温压详情模板前缀「当气温…时：」仍可能显示汉字；官方 `--check` 静态口径为 0 残留，但动态 JS 字符串不在其扫描范围。第三层字典可补这些固定标签，属后续独立翻译批次。
2. RH=100% 详情行含插值气温（`（25.0°C）`），整句无法作为静态字典键精确匹配；RH=0% 一句为静态文本已翻译。
3. 月相升落仍为无位置输入下的几何近似：本批仅加免责口径，未接入纬度/时区/天文历位置计算；高纬极昼极夜场景不输出「不可见」判定。
4. 云底高度 LCL 未做探空曲线订正；积云对流型云底偏差仍按经验提示，未接入实测云高。
5. 未跑全量 `scripts/run_gates.py`，未 push（按用户偏好：全量门禁与推送待明确通知）。

## 本次静态复核（2026-12-02）

- 月相：`tools/meteorology/calc-55.html:253-257,327-328` 缺位置、时区仍输出具体月升月落时刻，不符合原卡约束。
- 温压：`tools/meteorology/temp-pressure.html:220-224,233-244` 对公式奇点 T=-243.04°C 仍计算并输出结果；例如 RH=0%、气压 1013.25 hPa 未拒绝该输入。
- 交通：`tools/meteorology/jiaotongqixianganquantishi.html:239-251,260-269` 仅凭路温与总风速仍输出“严重结冰”“强侧风”和彩色预警，未满足原卡对风险提示和预警口径的要求。

以上为源码静态反例，天文和气象结论需专业核验。

## 补充复核：台风定强适用区间

`tools/meteorology/taifengdingqiang.html:197-210` 只拦截空值和无法解析的输入，0 hPa 仍直接代入经验公式；未校验承诺的适用区间。详见原卡，静态推导，气象结论需专业核验。

## 修复记录（2026-12-03，p17 复核回迁）

### 原问题
复合批次卡：风级空态、侧风、露点、月相、云底高度等子项已在原批次处置；复核无新增失败。

### 修复位点
现源码已满足，证据位置见本卡「复核失败证据」对应行号；

### 验证证据
`node scripts/verify_meteorology_calc.js` 全绿：finance 952/952、meteorology 101/101，无新增失败。

### 剩余限制
见本卡原文与上述复核结论；未覆盖边界以真机复测为准。

## 补充静态复核：台风中心气压空值

- `tools/meteorology/taifengdingqiang.html:146,196-204,242`：有效输入生成参考标尺后清空中心气压，输入事件调用的空值分支只清除主结果及复制文本，未清除 `#resRefBar`，先前的强度标尺仍可能显示，与空值清除结果的修复承诺不一致。
- `tools/meteorology/taifengdingqiang.html:149,196,249-258`：中心气压为空时点击计算，`calc()` 提示补填后仍无条件调用 `saveHistory()`；后者将空值按 0 处理，计算并写入 0 hPa 的 SuperTY 历史记录，与空值不按 0 兜底的承诺不一致。

以上为源码静态推导，未运行页面；气象结论需专业核验。
