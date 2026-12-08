# acupuncture 收尾批 修复记录（2026-12-02）

- 分支：`fix/acupuncture-20261201a`
- worktree：`/Users/cgw/project/cgw/wt-acupuncture`
- 基线：master 派生，worktree 起点 `ee39d598fa`
- 范围：`plan/acupuncture/` 全部 2 张卡，同一工具页 `tools/acupuncture/warm-needle-moxibustion.html`（温针灸温度模拟器）；归档后 **`plan/acupuncture/` 已清零**。
- 提交：本地 commit，未 push、未合并 master、未跑全量 `run_gates.py`。

## 逐卡处置

### 1. 温针灸-模拟峰值和安全建议缺少依据且与说明冲突.md
- 原问题：`SPECS.peakTemp` 标注为针柄处温度，`simulate()` 却仅按耐受系数 × 针长比例折算后当作「穴位局部峰值温度」输出安全分级与建议；耐受/针长系数无出处，未建模距皮高度、针径与散热；段数只改总燃烧时长、不改变峰值，建议却写「减少段数」降温；50–65℃ 被标「温热舒适/常规理想范围」，与同页「皮温 >48℃ 减段加隔物」示例冲突；SEO 与特性列表宣称「基于权威医学标准」，参考表第三列是无编号/版本的虚构英文标准名。
- 根因：模型口径、档位命名、建议文案与 SEO/参考表沿用了无出处的临床判定口径，未随演示模型实现同步。
- 改法（页面 + 数据源 + 指南三处同步，避免 `_build.py` 还原）：
  - 峰值口径改为「针柄处演示参考温度（非皮温实测）」，结果区显式写出模型公式与取值口径：参考峰值 ≈ 规格基准峰值 × 耐受系数(敏感 0.85 / 一般 1.0 / 耐受好 1.10) × 针长衰减系数(1.5/针长寸)，下限环境温度 +10℃；注明系数为演示经验取值、未建模距皮高度/针径/散热、不等于皮温。
  - 四档改为中性演示档位：参考温度偏低 / 中等 / 偏高 / 很高（颜色沿用 #065F46 / #065F46 / #92400E / #B91C1C），删除「温热舒适 / 理想范围 / 灼热(注意)」等临床判定词。
  - `getAdvice` 四条全部重写为演示口径，明确段数在模型中只改变总燃烧时长、不改变参考峰值；临床防烫以患者温热不灼痛为准。
  - 删除「基于权威医学标准」特性项；参考表标题改「模型口径与参考说明」，第三列改「口径备注」，虚构标准名替换为「演示参数，未引用特定标准编号 / 演示性经验范围」；术语勘误（灼壮数→燃艾壮数、灼炸长度→艾段规格、针柄熹燃→针柄处燃）。
  - 深度解析 3 条场景、SEO 简介/特性/场景、meta description/og/twitter/JSON-LD、指南页 lead/功能说明/场景/注意事项全部同步为演示口径；保留 FAQ 中「温热舒适、不灼痛」这一患者主观感受准则（临床规则，不是模型档位），48℃ 皮温提示示例保留。
- 校验口径与实际数值（node 实跑 + 真机一致）：
  - 默认 medium / normal / 1.5 寸 / 环境 25℃：85×1.0×(1.5/1.5)=85，下限 35 不生效 ⇒ 85。
  - large / high / 2 寸 / 环境 30℃：95×1.10×(1.5/2)=78.375 → 78，下限 40 不生效 ⇒ 78。
  - small / low / 1 寸 / 环境 20℃：75×0.85×1.5=95.625 → 96，下限 30 不生效 ⇒ 96。

### 2. 温针灸-历史恢复遗漏艾段规格及无效后旧曲线残留.md
- 原问题：历史快照 `__warm_needle_moxibustionSnap()` 只收集有 ID 的 input/select/textarea 且跳过 hidden；艾段规格由 JS 态 `currentSpec` + 按钮维护、未入快照，回填不恢复规格；预设也不重置规格。环境温度清空或超范围时旧曲线（`tempChart`）未清，错误文本仍可能被历史采集。
- 根因：规格未纳入可回填参数；无效分支提前返回未清画布；历史采集未拦截含错误文案的结果。
- 改法：
  - 新增 hidden `<input type="hidden" id="specKey" value="medium">`；`selectSpec()` 同步 hidden 值；新增 `syncSpecFromInput()`（从 hidden 读规格并校验命中）；快照显式 `out.specKey=currentSpec`；历史回填回调先回填表单，再 `syncSpecFromInput(); renderSpecs(); simulate();`。
  - 4 个预设 values 全部带 `specKey`（默认 medium / 敏感常温 small / 一般暖房 medium / 耐受高温 large），预设回调 `syncSpecFromInput(); renderSpecs(); simulate();`。
  - 无效输入（空串 / 非法 / 超范围）分支：`window.__wnLast=null; clearChart();` 清旧曲线后再出错误提示；历史采集在结果含 ⚠/错误文案时（score 0）直接 return，无效结果不入历史；导出按钮文案改「导出历史记录 CSV」，区分历史表与当前结果。
  - 空态守卫口径：判空串 / 未选择，不判数值 0（ambTemp=0 合法，既有 amb0 用例回归通过）。

## 验证结果

- **verify 桩**：`node scripts/verify_acupuncture_calc.js` → **40/40 全绿**（基线 33/33；本批本地新增 7 条：`WNHIST` 快照纳入 specKey、空环境温度清图提示、超下限范围提示、`WNPRE` 预设带规格并同步按钮、`WNREST` 历史回填恢复规格、`WNREF` 源码无依据宣称/虚构标准名 0 残留、large 样例 78℃ 数值锚点；另更新既有 amb0 用例标签锚点为新口径）。算例数值均 node 实跑取整。
- **真机（Puppeteer + 无头 Chrome，端口 8228，非桩）**：一次性探针 `/tmp/wn_probe.cjs`（未入库 scripts/）→ **7/7 断言通过**，无页面脚本错误。
  - 默认参数：峰值 85，标签「℃ 针柄处演示参考温度（非皮温实测）」，规格 medium。
  - 大段/耐受好/2 寸/30℃：峰值 78，规格 large，hidden `specKey=large`。
  - 历史：记录带 `specKey=large`；切到小段后点击最新历史行回填，规格恢复 large、hidden 值 large、峰值 78、结果含「大段(2.5cm)」。
  - 预设「1段1寸·敏感常温」：规格恢复 small，峰值 96。
  - 无效清空：结果出「请填写环境温度；0℃ 请显式填 0」，`__wnLast=null`；无效 -5℃：出「环境温度须在 0–40℃ 之间」，`__wnLast=null`。
- **英文探针**：`node scripts/_en_i18n_probe.mjs --check acupuncture/warm-needle-moxibustion` → 1 页，运行时英文态中文残留 **0**。
- **轻量门禁**：`python3 _build.py` exit 0；`_test_static.py` 4663 通过 / 0 失败 / 0 告警；`_audit_links.py --check` 0 死链；`_audit_assets.py --check` 0 资产死链 / 0 lang 缺失 / 0 重复 id。构建后 grep 复查：新口径标签、`syncSpecFromInput`、`specKey`、口径备注、导出历史 CSV、新档位存活；「基于权威医学标准 / 穴位局部峰值温度 / 理想范围 / 虚构英文标准名」在本工具页面、指南与 acupuncture 第三层字典 0 残留（其它针灸工具既有 intro 串不在本批范围）。

## 未覆盖项 / 备注

- 两条守卫提示串（请填写环境温度 / 环境温度须在 0–40℃）为页面内联中文，第三层字典未逐条补英文，与本工具既有参数守卫提示口径一致；英文态下守卫提示仍显示中文，属既有行为，本批未扩展。
- 历史记录有 1 秒节流与相同参数去重，真机探针在两次有效模拟之间等待 1.1s 以触发第二条记录；属既有产品行为，非缺陷。
- 未跑全量 `scripts/run_gates.py`，未 `git push`，未合并 master。
- 构建产物（sitemap.xml、sitemap_lastmod.json、sw.js、json/*.json、js/industry-info.js、tools/acupuncture/index.html、zh-tw/）留未暂存，未纳入本批提交。

## 复核发现（固定快照 e8a036e0）

- `tools/acupuncture/warm-needle-moxibustion.html:338-353` 的演示模型虽声明未建模距皮高度等因素，仍按峰值给出临床安全判断及施术调整建议，与原卡要求不符。详见同目录原卡；临床适用性须专业核验。

## 修复记录（2026-12-03，p17 复核散项）

### 复核结论
该复盘项对应的前批修复已合入当前 master；本批复核现源码，输入守卫/空态清旧值/零值保留等保护在位，对应 verify 基线全绿。

### 源码位点
对应工具现源码守卫在位（详见 master 当前源码与提交历史）；本批未改动源码。

### 验证证据
`node scripts/verify_acupuncture_calc.js` 全绿：acupuncture 40/40，无新增失败。

### 剩余限制
见本卡原文；未覆盖边界以真机复测为准。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
