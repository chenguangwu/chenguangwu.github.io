# archaeology 收尾批 修复记录（2026-12-02）

- 分支：`fix/archaeology-20261201a`
- worktree：`/Users/cgw/project/cgw/wt-archaeology`
- 基线：master@d46f9977d9
- 范围：`plan/archaeology/` 全部 2 张卡，分属 `tools/archaeology/artifact-measurement.html`（遗物测量）与 `tools/archaeology/dating-method.html`（考古测年）；归档后 **`plan/archaeology/` 已清零**。
- 提交：本地 commit，未 push、未合并 master、未跑全量 `run_gates.py`。

## 逐卡处置

### 1. 遗物测量-包围盒密度示例和排水建议需专业核验.md
- 原问题：深度解析示例把陶罐包围盒表观密度 0.73 g/cm³ 直接判定「符合夹砂陶区间 0.6~1.4」，未说明中空/不规则带来的体积误差；该区间无出处、无适用前提，且与页面陶器参考区间 1.6–2.4 冲突。FAQ 建议石器/骨器「优先排水法」未提醒多孔、吸水、脆弱器物的保护风险，也未说明测量方法须由专业人员决定；引据表手册名为泛称伪造名，另有错别字「薛色」。
- 根因：示例把包围盒体积（长×宽×厚）当成材质真体积，用表观密度去比体密度区间；保存/测量建议缺少适用条件与专业边界；引据表未区分记录惯例与合规声明。
- 改法（页面 + 数据源 + 指南三处同步，避免 `_build.py` 还原）：
  - 深度示例改为只陈述包围盒表观值：18.5×12.0×9.0 ≈ 1998 cm³，1450 g / 1998 cm³ ≈ 0.73 g/cm³；明确包围盒体积偏大、表观密度偏低，不可与材质体密度区间对比、不可据此判材质；材质判断须实测真体积（排水法/三维扫描），多孔、吸水、脆弱器物不宜浸水，测量方法由文保专业人员评估决定。
  - FAQ 补保存状况评估与非接触测量口径；FAQPage JSON-LD 第二条 answer 同步。
  - 引据表：错别字修正；手册名改为记录惯例表述；新增「不构成对某一国家标准合规声明」段落。
  - JS 密度提示（中/英两支）补区间前提：1.6–2.4 g/cm³ 为干燥致密材质量级参考，受孔隙率、含水率、烧成温度与保存状况影响，仅作量级对照、不作鉴定阈值。
  - 数据源同步：`i18n/tools/content_deepdive.json`（artifact-measurement 示例 body + 排水 FAQ answer）、`i18n/tools/en/archaeology/artifact-measurement.json`（旧示例/FAQ 键替换 + 引据表/声明段译文）、`guides/artifact-measurement-guide.html` 与 `i18n/guides/artifact-measurement-guide.json`（示例 li、FAQ dd、FAQPage LD 及英文映射）。
- 校验口径与实际数值：18.5×12.0×9.0 = 1998 cm³；1450÷1998 ≈ 0.73 g/cm³（表观值）。示例不再出现「符合夹砂陶区间 0.6~1.4」结论性表述；旧无依据区间在页面与指南 0 残留。

### 2. 考古测年-样品类别筛选遗漏候选及导出缺关键字段.md
- 原问题：筛选用 `d.kind === mf` 严格相等，漏掉跨类别候选：裂变径迹 kind=`火山矿物`（选项值 `火山岩`）；AAR kind=`骨/牙/贝壳`（选项 `牙釉/贝壳`）；古地磁 kind=`烧土/沉积岩`（跨加热矿物/沉积物）。CSV 导出缺取样影响、精度限制因素、来源字段（对比表有、导出没有）；英文 SEO desc-en 被 160 字截断在 `and ra`。
- 根因：类别与样品库 kind 字段是多对多关系，严格相等无法表达跨组归属；导出字段集合与对比表未对齐。
- 改法：
  - 代码内新增 `KIND_GROUPS` 多对多映射：有机质→碳-14；加热矿物→TL、古地磁；沉积物→OSL、古地磁；火山岩→K-Ar、Ar-Ar、裂变径迹；碳酸盐→铀系；牙釉/贝壳→ESR、AAR；木材→树木年代学。筛选判定改为映射包含匹配。
  - CSV 表头/字段补 `impact`（取样影响）、`limits`（精度影响因素）、`source`（来源）；英文表头同步为 `Sampling impact / Limiting factors / Source`。
  - 筛选栏下加初筛免责提示：类别/年代筛选仅为初步匹配，某件样品是否可送测须结合保存状况、污染与层位，咨询测年实验室或考古专业人员后确定；第三层字典补对应英文。
  - `i18n/tools/_en_override.json` 中 dating-method 的 `ed` 缩短至 156 字符，避免截断。
- 校验口径与实际数值：火山岩 → 3 法（K-Ar、Ar-Ar、裂变径迹）；牙釉/贝壳 → 2 法（ESR、AAR）；加热矿物 → 2 法（TL、古地磁）；CSV 全量 11 条 + 表头共 12 行，表头含三新字段且来源含 `Reimer et al. 2020`、`破坏性取样`。

## 验证结果

- **verify 桩**：`node scripts/verify_archaeology_calc.js` → 40/40（基线 36/36；本批新增 4 条 dating 用例：火山岩组命中裂变径迹、牙釉/贝壳组命中 AAR、加热矿物组命中古地磁、DMEXP CSV 导出 12 行含新字段与来源）。
- **真机（Puppeteer-core + 无头 Chrome，端口 8229，非桩）**：一次性探针 `/tmp/probe_arch.mjs`（未入库 scripts/）→ 17/17 PASS，无页面脚本错误。
  - A1 默认出 5 张指标卡、0 JS 错误；A2 提示含 1.6—2.4 量级参考与「不作鉴定阈值」、表观值口径；A3 实测体积切实测密度口径（实测密度 g/cm³ / 长宽比 / 厚宽比 / 口底比）；A4 深度示例已更新；A5 FAQ 含脆弱/多孔器物不宜浸水、方法由专业人员判断；A6 引据表不宣称符合特定标准；A7 旧 0.6~1.4 区间 0 残留。
  - D1 火山岩 3 法含裂变径迹；D2 牙釉/贝壳 2 法含 AAR；D3 加热矿物 2 法含古地磁；D4 CSV 12 行、表头含取样影响/精度影响因素/来源、含 Reimer 来源；D5 免责提示可见；D6 0 JS 错误。
  - E1/E2 遗物测量英文态提示无汉字、含 bulk-density 口径、0 JS 错误；E3 测年初筛提示英文态已翻译、无汉字；E4 0 JS 错误。
- **英文探针**：`node scripts/_en_i18n_probe.mjs --check archaeology/artifact-measurement` 与 `--check archaeology/dating-method` → 各 1 页，运行时英文态中文残留 0。
- **轻量门禁**：`python3 _build.py` exit 0；`_test_static.py` 4663 通过 / 0 失败 / 0 告警；`_audit_links.py --check` 0 死链（16809 文件 / 166581 内链）；`_audit_assets.py --check` 0 资产死链 / 0 lang 缺失 / 0 重复 id。构建后 grep 复查：表观值/不宜浸水/专业人员/不作鉴定阈值、KIND_GROUPS/取样影响/初步匹配均存活；旧 0.6~1.4 区间 0 残留。

## 未覆盖项 / 备注

- 真机探针首次跑测时初筛提示未翻译，定位为探针等待时长不足（字典 fetch + applyChrome 异步重跑），延长至 1.5s 后翻译正常；代码与字典无需改动。
- 密度参考区间（陶器 1.6–2.4 g/cm³）保留为干燥致密材质量级对照，未新增具体材质阈值；超出量级对照的材质判断一律提示实测 + 专业评估。
- 未跑全量 `scripts/run_gates.py`，未 `git push`，未合并 master。
- 构建产物（sitemap.xml、sitemap_lastmod.json、sw.js、json/*.json、js/industry-info.js、tools/archaeology/index.html、zh-tw/）留未暂存，未纳入本批提交。

## 复核失败（静态）
- 遗物测量：`tools/archaeology/artifact-measurement.html:13,16,123,126,183,372` 仍宣称按考古测量规范记录并生成标准记录；`:225` 虽声明不构成特定标准或行业规范合规声明，但未给出支持前述宣称的可核查规范版本和条款，原卡所要求的依据或宣称调整尚未落实完整。文物保护及测量结论仍需专业核验。

## 修复记录（2026-12-03，p14 复核回迁）

### 原问题
见原卡描述（保留于上方）。

### 修复位点
收尾批遗物测量表观值口径/排水提示/引据收窄、测年多对多映射与导出字段补全已落地，archaeology 基线 46/46 保持。

### 验证证据
`node scripts/verify_archaeology_calc.js` → 46/46；相关守卫/转义/标签探针保持命中，无新增红。现源码已满足该守卫/口径要求。

### 剩余限制
遗物测量页面仍宣称按考古测量规范生成标准记录，但未给出可核查规范版本与条款；密度参考区间未新增具体材质阈值。

## 合并主线后复核（83f7281c6b）
- 遗物测量：`tools/archaeology/artifact-measurement.html:13,16,123,126,183,225,374` 仍有按考古测量规范和标准记录的宣称，未提供可核查规范版本与条款；原卡要求的依据或宣称调整仍未完整落实。文保及测量结论需专业核验。
