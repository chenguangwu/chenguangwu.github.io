# nephrology 第1批（5 卡）修复记录

- 分支：`fix/neph-20261201b`
- worktree：`/Users/cgw/project/cgw/wt-neph`
- 基线：master `3a07a9884d`（chore: 合并 photo 第1批后重建产物（sitemap 与 sw））
- 批次范围：`plan/nephrology/` 原始顺序前 5 张 `.md`（跳过子目录）
- 日期：2026-12-02

## 改动文件

源码：
- `tools/nephrology/dialysis-ktv.html`（卡 1、卡 2）
- `tools/nephrology/ca-p-product.html`（卡 3）
- `tools/nephrology/nephrotic-syndrome.html`（卡 4）
- `tools/nephrology/peritoneal-equilibrium.html`（卡 5）

数据源（英文第三层字典）：
- `i18n/tools/en/nephrology/ca-p-product.json`
- `i18n/tools/en/nephrology/nephrotic-syndrome.json`
- `i18n/tools/en/nephrology/peritoneal-equilibrium.json`

用例 / 探针：
- `scripts/verify_nephrology_calc.js`（新增 7 条，总 47 条）
- `scripts/_probe_neph_batch1.mjs`（中文态真机探针，18 项）
- `scripts/_probe_neph_batch1_en.mjs`（英文态真机探针，6 项）

## 逐卡处置

### 卡 1：透析充分性-标尺未随透析频率调整目标

- **原问题**：`#ktvRefBar` 参考标尺分带写死 1.0 / 1.2 / 1.4（不足 / 临界 / 达标 / 理想），与主结论按频次取的目标值（每周 3 次 ≥1.2、2 次 ≥1.8、1 次 ≥3.0）不一致；每周 2 次 / 1 次的结果在旧固定标尺上读不出正确区间。
- **核实**：基线源码复现，问题成立。
- **根因**：标尺 bands 为静态数组，未复用 `targetKtV`。
- **改法**：分带与主结论共用 `targetKtV`——`[0, T−0.2)` 不足、`[T−0.2, T)` 临界、`[T, T+0.2)` 达标、`[T+0.2, ∞)` 理想；标尺上界取 `max(2.5, T+0.5)`；标题随频次与目标生成（英文态走 `TBKit.util.isEn()` 分支）。
- **校验口径与实际数值**（node 实跑）：每周 2 次，pre 30 / post 10 / 240 min / WL 2 / PW 65 ⇒ R=0.3333，spKt/V≈1.29，目标 1.8，1.29<1.6 ⇒ 透析不充分；真机标尺标题为「spKt/V 标尺（每周2次，目标≥1.8）」。
- **待裁断**：每周 2 次目标 1.8、每周 1 次目标 3.0 的指南口径本轮未独立复核权威出处，沿用页面既有公式框 / FAQ 口径；分带宽度 0.2 为页面既有约定。

### 卡 2：透析充分性-输入错误时旧参考标尺仍存在

- **原问题**：必填守卫失败或 BUN 前后倒置校验早退时，只清结果表，`#ktvRefBar` 旧标尺留在同屏，与错误提示并存。
- **核实**：基线源码复现，问题成立。
- **根因**：早退分支未清空标尺容器。
- **改法**：`calc()` 入口先清空 `#ktvRefBar`；两条早退路径（必填守卫、BUN 倒置）均不会重绘画布，旧标尺不再残留。
- **校验口径与实际数值**：真机注入 pre 20 / post 25（post≥pre）⇒ 结果区「请输入有效的BUN数值（透析前应大于透析后）」，`#ktvRefBar` innerHTML 长度 0；verify 探针 `KTVCLR OK`。
- **备注**：`__tbInputGuard` 在桩环境下有一条基线既有的 `Cannot read properties of undefined (reading 'length')` 噪声日志，master 原样复现，与本批改动无关，真机无 pageerror。

### 卡 3：钙磷乘积-白蛋白负值静默跳过校正

- **原问题**：白蛋白 `parseFloat(...)||0` 后用 `albumin>0` 判定是否校正；负值 / 非有限数被归一为 0 并静默跳过校正，页面照常出校正钙与乘积结论，用户误以为负值已参与计算。
- **核实**：基线源码复现，问题成立。
- **根因**：未区分「未填写」与「已填写但非法」；零值与非法值同路处理。
- **改法**：
  - 留空 = 未测定：不做白蛋白校正，校正钙按测得钙计；
  - 已填写但 `≤0` / 非有限数 / `>60 g/L`：拦截并提示「血清白蛋白输入无效：请填写大于 0 的有效数值（参考 20–55 g/L），或留空表示未测定、不做校正钙校正。」，不出结论；
  - 结果区追加校正依据行，明确是否参与校正、原始钙取值；非法态同时清空旧标尺。
- **校验口径与实际数值**（node 实跑）：
  - Ca 2.20 / P 1.80 / Alb −5 / g3 ⇒ 拦截提示，无「显著升高 / 达标」结论；
  - Ca 2.30 / P 1.20 / Alb 留空 / g3 ⇒ 校正钙 2.30，Ca×P 2.76 达标，依据行标注未做校正；
  - 回归例 Ca 5.20 / P 1.80 / Alb 35 / g4 / PTH 300 ⇒ 校正钙 5.30，Ca×P 9.54，显著升高（与基线用例一致）。
- **待裁断**：白蛋白有效上界 60 g/L、`0 g/L` 判非法为保守口径（生理上白蛋白 0 不可能），需临床 / 指南复核；PTH 负值静默跳过不在本批卡片范围，未改。

### 卡 4：肾病综合征-激素敏感和抵抗可同时选中

- **原问题**：激素敏感 / 激素依赖 / 激素抵抗为互斥临床状态，页面用三个独立复选框，可同时勾选敏感与抵抗，修正系数与诊断排序被双重套用。
- **核实**：基线源码复现，问题成立。
- **根因**：互斥语义用复选框建模；无冲突检测。
- **改法**：改为 `name="steroidStatus"` 单选组，新增默认「未评估」（`steroidNone`）；`calc()` 读取选中值映射敏感 / 依赖 / 抵抗布尔量，未评估不套用任何激素相关修正；历史快照按 id 还原兼容旧记录。
- **校验口径与实际数值**：真机 4 个 radio、默认选中 `none`；儿童 + 隐匿起病 + 光镜正常 + IF 阴性 + 足突融合 ⇒ 微小病变(MCD)；勾选抵抗后敏感自动取消（checked 仅 `resist`）。verify 结构探针 `NEPHRADIO OK`。
- **备注**：`steroidDepend` 在既有修正逻辑中未参与系数调整，本批保留变量与选项，不新增临床规则。

### 卡 5：腹膜平衡试验-白蛋白比值缺项和负值被静默忽略

- **原问题**：D/P 白蛋白 `parseFloat(...)||0` 后 `dpAlb>0` 判定；留空、负值、非有限数都被静默跳过，不标注未评估也不提示非法。
- **核实**：基线源码复现，问题成立。
- **根因**：未区分未填写 / 合法零值 / 非法数值。
- **改法**：
  - 留空 ⇒ 「D/P 白蛋白未填写：该指标未评估，不影响 D/P Cr 与 D/D0 Glu 分型。」；
  - 负值 / 非有限数 ⇒ 「D/P 白蛋白输入无效（负数或非数值），本次未纳入解读；请核对后重新填写。」，该指标不参与解读，Cr / Glu 分型照常输出；
  - 0 按合法零值走数值分支显示（0.00 正常范围）。
- **校验口径与实际数值**（node 实跑）：dpCr 450/800=0.5625（LA 低平均转运）、dd0 25/75=0.33；dpAlb −0.03 ⇒ 无效提示且分型照常；留空 ⇒ 未评估行；0 ⇒ D/P白蛋白 = 0.00。
- **待裁断**：D/P 白蛋白比值 >1 的物理上限未加校验；合法零值的临床解读阈值沿用页面既有 >0.05 偏高口径。

## 验证结果

### 计算用例（桩内全量）

- 命令：`cd /Users/cgw/project/cgw/wt-neph && node scripts/verify_nephrology_calc.js`
- 结果：**47/47 全绿**；基线 40 条，本批新增 **7 条**（KTV 频次目标联动 1、KTV 错误态清标尺探针 1、ca-p 负值拦截 1、ca-p 留空依据 1、肾病单选组结构探针 1、PET 负值无效 1、PET 留空未评估 1）。

### 真机（Puppeteer + 无头 Chrome，非桩）

- 服务：`python3 -m http.server 8157 --directory /Users/cgw/project/cgw/wt-neph`；起服后先 `curl` 四个改动页核对本批关键串命中（ktv 2、ca-p 1、neph 4、pet 1），确认服务的是 worktree 新代码；结束 `pkill -f "http.server 8157"`。
- 中文态探针 `scripts/_probe_neph_batch1.mjs`：**18/18 PASS**，无页面脚本错误。
- 关键数值见上「逐卡处置」。

### 英文态探针

- `node scripts/_en_i18n_probe.mjs --check nephrology/<slug>`：四个 slug 残留均 **0 页**。
- 真机英文态探针 `scripts/_probe_neph_batch1_en.mjs`：**6/6 PASS**（两轮稳定）；本批新增的无效提示 / 未评估行 / 未校正依据行 / 单选标签均已英译，无新增 CJK。

### 轻量门禁

- `python3 _build.py`：exit 0；构建后复查四个页面本批关键串存活（ktv 4、ca-p 5、neph 4、pet 4 处命中）。
- `python3 _test_static.py`：exit 0，**失败 0 / 告警 0**（total 4643，passed 4663，warnings 0，errors 0）。
- `python3 _audit_links.py --check`：0 死链；`python3 _audit_assets.py --check`：0 资产死链 / 0 lang 缺失 / 0 重复 id。

## 未覆盖项与遗留

- 未跑全量 `scripts/run_gates.py`、未 push、未合并 master（按用户偏好，全量门禁与推送需明确通知）。
- 既有基线英文缺口（本批之前遗留，未翻译）：KTV 结论分级语（透析不充分 / 充分 / 理想等）、PET 转运分型与处方建议正文、ca-p 部分结论句在 `?lang=en-US` 下仍含 CJK；本批只保证新增文案干净。
- 历史快照 / 回放对单选组的兼容性仅在桩与默认态验证，未做长时序回放真机长测。
- KTV 每周 1 次（目标 3.0）标尺上界 3.5 未单独真机取值；verify 仅覆盖每周 2 次联动。
- 医疗阈值（1.8 / 3.0 目标、白蛋白 60 g/L 上界、PET 白蛋白 0.05 偏高线）均标注「待裁断」，需后续对照权威指南统一收口。

<!-- 格式待核：纯问题/复核卡，无修复记录，处置状态待核定，未拆四节 -->
