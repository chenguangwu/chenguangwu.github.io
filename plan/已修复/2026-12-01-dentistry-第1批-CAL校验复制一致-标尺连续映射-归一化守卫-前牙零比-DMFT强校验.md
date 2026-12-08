# dentistry 第1批（2026-12-01）

- 分支：`fix/dentistry-20261201b`
- worktree：`/Users/cgw/project/cgw/wt-dentistry`
- 基线：master @ `63c57c52c2`
- 范围：`plan/dentistry/` 按 `ls plan/dentistry/*.md | head -5` 取前 5 张卡（跳过子目录）。

## 本批卡片与处置

### 1. 牙周袋-复制结果与页面夹零及校验不一致（`tools/dentistry/periodontal-pocket.html`）✅ 已修复

- **原问题**：主结果/位点记录把 `PD + 龈缘距离` 的负值按 0 钳制显示 CAL，但复制功能直接输出原始和（PD=2、GM=-3 时页面 CAL 0.0 mm，复制为 -1.0 mm）；复制也未检查 PD 为负。
- **根因**：校验与计算在 `calc()` / `addSite()` / `copyResult()` 三处各写一份，复制路径既复用了未钳制的原始和，又少了 PD 负值守卫。
- **改法**：抽出 `__ppRead()` / `__ppValidate()` / `__ppCompute()` 统一读取、校验与计算；页面、加记录、复制、导出全部复用同一结果（CAL 钳制 `Math.max(0, rawCal)`）。校验口径：两项均需填写且为有限数；PD ≥ 0 且在 0–15 mm 常见范围；龈缘至 CEJ 距离在 -5 ~ 10 mm 常见范围；越界/非法给出明确中文提示，不出结论。复制文本与页面一致输出钳制后的 CAL。
- **校验口径与实际数值**：
  - verify 探针 `PPCOPY`：PD=2、GM=-3 → 复制文本含 `CAL=0.0mm`、不含 `-1.0`，OK。
  - verify 用例：PD=-1、GM=2 → 结果区含「PD 不能为负值」。
  - 真机复跑：同上两例一致；正例 PD=8、GM=1 → CAL 9.0 mm（既有用例保持通过）。

### 2. 正畸力-标尺在临界点跳变（`tools/dentistry/orthodontic-force.html`）✅ 已修复

- **原问题**：指针分段映射在软下限 `softMin` 处不连续。倾斜移动软下限 20 g：旧映射 20 g 指针 12.5%，刚超过 20 g 跳到约 50%，微小输入造成视觉大幅跳动。
- **根因**：下段用 `(force / softMax) * 50`（分母是软上限），上段从 50% 起按 `softMin→softMax` 映射，两段在 `softMin` 处取值不同（12.5% vs 50%）。
- **改法**：下段改为 `(force / softMin) * 50`，0→softMin 映射 0–50%；上段 `softMin→softMax` 映射 50–100%；两段在 softMin 处均为 50%，连续；两端仍钳制 0–100%。
- **校验口径与实际数值**：真机/探针 `OFPIX`：倾斜移动 20 g → 指针 50.0%；21 g → 50.833%（>50 且 <51.5，无跳变）。既有用例 force=90、RSA 自动（切牙 130 mm²）→ 单位压力 0.692 g/mm² 保持通过。

### 3. 咬合接触-归一化覆盖空值及负值（`tools/dentistry/bite-contact.html`）✅ 已修复

- **原问题**：归一化用 `parseFloat(...) || 0`，把空值按 0 处理，也未拒绝负数；随后直接覆盖四个输入。清空左前、其余 25 时点归一化会把未测区域写成 0 并出正常结果；负值也被转换后覆盖。
- **根因**：`normalize()` 没有复用主计算的完整性 + 非负校验，空串/负数进入归一化并回写输入框。
- **改法**：归一化前逐项读取原始文本与数值：任一象限留空、非数或 <0 即拒绝，toast 提示「请先在四个象限填写非负数值；未测或为负的区域不能参与归一化」，保留原值不回写；真实的 0 合法可参与归一化；总力为 0 仍走原有 toast。校验与 `calc()` 主计算口径一致。
- **校验口径与实际数值**：真机/探针 `BCNORM`：lf 留空、rf/lb/rb=25 → toast 含「非负数值」，lf 仍为 `''` 未被覆盖，OK。

### 4. 龋失补指数-部分空值及非法牙数仍出结果（`tools/dentistry/calc-1.html`）✅ 已修复

- **原问题**：只要 D/M/F 任意一项非空，其余空项按 0 累加；`parseInt` 截断小数（1.9 按 1）；未检查负数、单项上限或三项总数；仅填 D=1 即直接输出 DMFT 1。公式区还残留「无强校验」陈旧说明。
- **根因**：累加循环对 `NaN` 兜底为 0，且未做整数/非负/范围/总数校验。
- **改法**：
  - 三项全部留空 → 原有空态提示（显式点击才出提示，非显式为空）。
  - 部分留空 → 提示「请完整填写 D/M/F；该类为 0 时请填 0，不要留空」，不出结论。
  - 逐项用 `/^\d+$/` 校验：必须为 0–32 非负整数；小数、负数、越界判非法，提示指明字段（D/M/F）。
  - 总数 >32（恒牙总数）→ 提示「D+M+F = N 超过恒牙总数 32，请核对」，不出风险分级。
  - 公式区说明同步改为强校验口径；第三层英文字典同步更新。
- **校验口径与实际数值**（真机 + verify 探针）：
  - D=1、M/F 空 → 含「请完整填写」。
  - D=1.9、M=0、F=0 → 含「非负整数」，不出 DMFT。
  - D=30、M=3、F=0 → 总数 33，含「超过恒牙总数 32」。
  - 正例 D=5、M=3、F=4 → `D+M+F = 12`，龋病风险较高（既有用例保持通过）；D/M/F=0 → DMFT 0 正常出结果（0 为合法值）。

### 5. 咬合接触-前牙为零时后前比无定义（`tools/dentistry/bite-contact.html`）✅ 已修复

- **原问题**：四区输入允许 0 且仅要求总力非零；左右前牙均 0、后牙有值时，后/前比分母为 0，`Infinity` 被替换成破折号，但仍按该无定义比值给出「前后比异常」结论，用户看不到比值不可计算的原因。
- **根因**：`backFrontRatio = backPct / frontPct` 未判断前牙总力是否为 0，分级直接拿 `Infinity` 走异常分支。
- **改法**：`ratioDefined = frontPct > 0`；前牙总力为 0 时后/前比不计算，比值位显示「—」，后牙行评价显示「前牙总力为 0，后/前比不可计算」（中性色），不输出「前后比理想/可接受/异常」；四象限百分比分布、左右差、力中心偏移等可计算指标保留。
- **校验口径与实际数值**：真机/探针 `BCZERO`：lf=0、rf=0、lb=30、rb=20 → 含「后/前比不可计算」，不含「前后比异常」；四象限 0.0/0.0/60.0/40.0% 分布正常。既有用例 lf=38、rf=25、lb=30、rb=20 → 左前 33.6% 保持通过。

## 退回卡片

无。5 张卡全部完成并验证。

## 验证结果

- **verify（`node scripts/verify_dentistry_calc.js`）**：40/40 全绿；本批新增 8 条用例（PPCOPY、PD 负值、OFPIX、BCZERO、BCNORM、DMFT 缺项、DMFT 小数、DMFT 总数越界）。
- **真机（Puppeteer + Chrome，非桩）**：`/tmp/dentistry_probe.mjs`，端口 8175 专属目录起服务，先 `curl` 确认新代码落盘；9/9 通过（牙周袋 2 例、正畸力 1 例、咬合接触 2 例、DMFT 4 例）。
- **英文态探针**：`node scripts/_en_i18n_probe.mjs --check dentistry/<slug>`，periodontal-pocket / orthodontic-force / bite-contact / calc-1 四页均「共 1 页，有残留 0 页」。
- **轻量门禁**：`python3 _build.py` exit 0；`python3 _test_static.py` 0 失败 / 0 告警 / 0 错误；`python3 _audit_links.py --check` 0 死链；`python3 _audit_assets.py --check` 0 资产死链 / 0 lang 缺失 / 0 重复 id。构建后已 grep 复查关键串存活（`__ppCompute`、`softMin > 0`、`不可计算`、`DMFT_LABELS`）。

## 改动文件

- `tools/dentistry/periodontal-pocket.html`
- `tools/dentistry/orthodontic-force.html`
- `tools/dentistry/bite-contact.html`
- `tools/dentistry/calc-1.html`
- `i18n/tools/en/dentistry/periodontal-pocket.json`
- `i18n/tools/en/dentistry/bite-contact.json`
- `i18n/tools/en/dentistry/calc-1.json`
- `scripts/verify_dentistry_calc.js`
- 本记录 + 5 张卡 `git mv` 至 `plan/已修复/`

## 未覆盖项 / 说明

- 牙周袋 PD/GM 常见范围（0–15 mm、-5 ~ 10 mm）为工具自建的合理性提示边界，未引用特定指南编号；临床诊断仍以全口检查与影像学为准（页面已有免责口径）。
- 正畸力标尺仅修复连续性与临界点跳变；各移动类型最佳/软范围沿用页面既有 RANGES 表，未做指南级复核。
- 未跑全量 `scripts/run_gates.py`，未 `git push`（按约定等明确通知）；构建产物（sitemap.xml / sw.js / json/*.json / zh-tw/）留未暂存，不随本批提交。

## 复核发现（固定快照 e8a036e0）

- `tools/dentistry/bite-contact.html:350-361` 归一化失败提示未指出具体字段，覆盖前亦未说明改为百分比；`tools/dentistry/orthodontic-force.html:316-321,353-355` 最佳范围文字未按标尺实际区间定位。详见同目录原卡；为静态检查，临床含义需专业核验。

## 修复记录（2026-12-03，p14 复核回迁）

### 原问题
本批记录 5 页（牙周袋/正畸力/咬合接触/咬合接触零比/DMFT）上一批已修；复核快照 e8a036e0 残留两条：咬合接触归一化提示未指明字段且覆盖前未说明改百分比；正畸力最佳范围标签未按标尺实际区间定位。

### 修复位点
tools/dentistry/bite-contact.html（归一化字段级提示+按钮百分比说明）、tools/dentistry/orthodontic-force.html（最佳区间标签按连续映射百分位定位）；牙周袋 CAL 钳制复制、DMFT 强校验、咬合接触前牙零比不可计算复核无新增残留。

### 验证证据
node scripts/verify_dentistry_calc.js 全量 44/44（PPCOPY/OFPIX/BCZERO/BCNORM/DMFT 各探针与正例均保持）。

### 剩余限制
各分级与最佳力范围阈值沿用页面既有口径，未做指南级复核；本批仅本地提交。
