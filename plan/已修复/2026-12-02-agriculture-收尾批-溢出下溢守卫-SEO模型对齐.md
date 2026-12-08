# agriculture 收尾批 修复记录（2026-12-02）

- 分支：`fix/agriculture-20261201a`
- worktree：`/Users/cgw/project/cgw/wt-agriculture`
- 基线：master@5c3b43fdae
- 范围：`plan/agriculture/` 全部 2 张卡，同一工具页 `tools/agriculture/estimate-soil.html`（连作障碍指数/土壤病原菌积累估算）；归档后 **`plan/agriculture/` 已清零**。
- 提交：本地 commit，未 push、未合并 master、未跑全量 `run_gates.py`。

## 逐卡处置

### 1. 病原菌积累估算-数值溢出仍输出风险等级和历史.md
- 原问题：`readInputs()` 只查参数范围与非空，未检查计算结果是否有限；指数增长溢出为 Infinity 后，界面把数字替换为「—」却仍显示「严重」等级与处置建议，复制文本与手动历史摘要仍可含 Infinity；大幅衰减下溢至 0 又会被判「安全」，把数值下溢误当绝对无风险。
- 根因：`calc()` / `saveHistory()` 缺少非有限值与下溢拦截；等级判定直接基于可能为 Infinity/0 的指数。
- 改法：
  - `calc()` 算出 current/index/fold 后先做有限性校验：任一非有限 → 提示「参数过大，计算结果超出数值可表示范围，无法给出可靠风险判定；请减小连作年限或年增长率后重试」，清空结果区/参考标尺与 `lastResult`，不输出等级与建议。
  - 区分真实零与数值下溢：`current===0 && init>0`（数学上为正、浮点下溢为 0）→ 提示「结果已下溢至接近 0，不代表土壤绝对无风险；请降低衰减幅度或核对参数后再评估」，同样不出安全等级。
  - `saveHistory()` 复算后同样拦截非有限值与下溢，不写入历史；共享历史 `__estimate_soilScore()` 词表补「无法给出/下溢/可表示范围」，守卫提示不计为通过记录。
  - 顺手对齐等级边界：预警带改为 `index<60`，60 归严重，与参考标尺 bands（[0,30) 安全 / [30,60) 预警 / [60,∞) 严重）一致。
- 校验口径与实际数值（node 实跑 + 真机一致）：
  - 溢出：years=5000、init=500、rate=20、threshold=5000 → 500×1.2⁵⁰⁰⁰ = Infinity；真机结果区仅守卫提示，无「严重/预警/安全」，`lastResult` 为空，历史条数不增加。
  - 下溢：years=200、init=100、rate=-99.9、threshold=1000 → 100×0.001²⁰⁰ 下溢为 0；真机提示下溢，不判「安全」，`lastResult` 为空。
  - 有效样例：years=5、init=500、rate=20、threshold=5000 → 当前密度 1244.16（显示 1.24×10³ CFU/g），指数 24.9，积累倍数 2.49，安全。

### 2. 病原菌积累估算-搜索描述及示例与计算模型不符.md
- 原问题：页面 meta/og/twitter 描述、WebApplication LD 描述、深度解析场景与黄瓜例子称依据「前茬寄主一致性、土传病害史评分」三项加权得 75/100；实际表单只收连作年限、初始密度、年增长率、阈值密度，按指数模型与密度比计算，既无这两项输入，也无法复现该例。
- 根因：SEO 文案与深度解析/指南沿用了另一套加权评分口径，未随指数模型实现同步。
- 改法（页面 + 数据源 + 指南三处同步，避免 `_build.py` 还原）：
  - 页面 meta description / og:description / twitter:description / WebApplication LD 描述改为四输入指数模型口径；删除「前茬寄主一致性、土传病害史评分」表述。
  - 深度解析场景首条改为「按连作年限、初始密度、年增长率与阈值密度四项输入，经指数模型折算障碍指数」；算例改为可在页面复现的指数模型算例：连作 5 年、初始密度 1000 CFU/g、年增长率 20%、阈值密度 5000 CFU/g → 当前密度 ≈2488 CFU/g、障碍指数 ≈49.8（预警），建议轮作倒茬或土壤消毒。
  - FAQ「靠连作年限与前茬记录预判」改为「按年限与密度参数预判」；页面 FAQPage JSON-LD 同步。
  - 数据源同步：`i18n/tools/content_deepdive.json`（agriculture/estimate-soil）、`i18n/tools/en/agriculture/estimate-soil.json`（第三层译文）、`guides/estimate-soil-guide.html` 与 `i18n/guides/estimate-soil-guide.json`（场景、算例、FAQ 及英文映射）。
- 校验口径与实际数值：算例 1000×1.2⁵=2488.32；指数 = 2488.32÷5000×100 = 49.8；倍数 2.49；30≤49.8<60 → 预警，与页面等级一致。

## 验证结果

- **verify 桩**：`node scripts/verify_agriculture_calc.js` → 225/225（基线 223/223；本批新增 2 条守卫用例：`SOILOVF` 溢出拦截无等级、`SOILUFL` 下溢拦截不判安全）。
- **真机（Puppeteer + 无头 Chrome，端口 8225，非桩）**：一次性探针 `/tmp/_probe_agri.mjs`（未入库 scripts/）→ 9/9 PASS，无页面脚本错误。
  - 默认样例：指数 24.9 / 密度 1.24×10³ / 倍数 2.49 / 安全；点「计算」写入 1 条历史。
  - 指南算例复现：49.8 / 2.49×10³ / 2.49 / 预警。
  - 溢出：守卫提示在、三等级词均不在、`lastResult` 为空、历史保持 1 条不新增。
  - 下溢：下溢提示在、不含「安全」、`lastResult` 为空。
- **英文探针**：`node scripts/_en_i18n_probe.mjs --check agriculture/estimate-soil` → 1 页，运行时英文态中文残留 0。
- **轻量门禁**：`python3 _build.py` exit 0；`_test_static.py` 4663 通过 / 0 失败 / 0 告警；`_audit_links.py --check` 0 死链；`_audit_assets.py --check` 0 资产死链 / 0 lang 缺失 / 0 重复 id。构建后 grep 复查：守卫串、新算例 49.8、四项输入场景存活；「前茬寄主/病害史/75/100/三项加权」在本工具页面与指南 0 残留。

## 未覆盖项 / 备注

- 两条守卫提示串为页面内联中文，第三层字典未逐条补英文（与本工具既有参数守卫提示口径一致）；英文态下提示仍显示中文，属既有行为，本批未扩展。
- 等级边界 60 归严重与参考标尺对齐；既有 verify 用例（index=60 探针、69.1 严重、49.8 预警）回归通过。
- 未跑全量 `scripts/run_gates.py`，未 `git push`，未合并 master。
- 构建产物（sitemap.xml、sitemap_lastmod.json、sw.js、json/*.json、zh-tw/）留未暂存，未纳入本批提交。

## 本次静态复核（2026-12-02）

病原菌估算 `tools/agriculture/estimate-soil.html:160-165,180-195,222-229` 未检查指数除法下溢。年限 0、初始密度 1e-300、增长率 0、阈值 1e100 时密度非零而指数为 0，仍判“安全”并允许复制、保存。极端输入行为及农业结论需专业核验。

## 修复记录（2026-12-03，p16 复核回迁）

### 原问题
本卡所指缺陷经回源核对后处置；问题定位以卡内原文为准。

### 修复位点
回源核对 `tools/agriculture/estimate-soil.html`：非有限值拦截、当前密度下溢区分真实零与浮点下溢、历史/复制不写入非有限值均已落地；本轮再补指数比值下溢守卫（见「病原菌积累估算…」卡）。

### 验证证据
对应行业分类 verify 基线全绿：cleaning 22/22、chemistry 101/101、agriculture 229/229；本轮改动 `node --check` 级内联脚本解析通过，静态探针锁定串未删除。

### 剩余限制
风险分级阈值为经验参考，不替代田间诊断。

## 复核发现（静态）
- `tools/agriculture/estimate-soil.html:195-198` 将指数 60 判为严重，但 `:209` 标尺严重区起于 60.0001，`:117,135,424` 文案仍称 30–60 预警、超过 60 严重，与本卡所称边界一致不符。可用年限 0、初始密度 60、增长率 0、阈值 100 得到指数 60。未运行页面；农业分级须专业核验。
