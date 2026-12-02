# rheumatology 第1批 — 活动度未评估守卫 / 出血分层 / 颜色映射 / 尿酸范围 / 白塞分型

- 分支：`fix/rheumatology-20261201b`
- worktree：`/Users/cgw/project/cgw/wt-rheum`
- 基线：worktree HEAD `e8c3fa0649`（master 派生）
- 时间：2026-12-01
- 范围：`plan/rheumatology/` 前 5 张卡，全部完成归档，无退回卡。

## 取卡清单（`ls plan/rheumatology/*.md | head -5`）

1. 活动度评分-未评估项目默认当作无活动.md
2. 免疫性血小板减少-出血表现与风险等级冲突.md
3. 狼疮抗凝物-总结果颜色可能来自错误检测.md
4. 痛风尿酸-负值仍可显示目标达成.md
5. 白塞病-不符合分类仍输出轻型疾病及治疗.md

## 逐卡处置

### 1. 活动度评分：未评估即显示无活动（sledai / bvas / essdai）

- **原问题**：SLEDAI、BVAS 复选框未勾选、ESSDAI 各域默认「无活动」，首屏直接出 0 分、无活动/缓解及管理建议；未勾选无法区分「未逐项核对」与「确认无表现」。
- **根因**：三页 `calc()` 在 score/total===0 时直接落入「无活动」分支并渲染分级 + 治疗/随访建议，缺少「评估是否完成」的前置判定。
- **改法**：
  - 三页各新增确认勾选 `#noneConfirmed`：「我已逐项核对：所列条目均无阳性表现（确认无活动）」（ESSDAI 文案为「12 个域均无活动表现」）。
  - `calc()` 前置守卫：0 分且未勾选确认 → 结果区仅渲染「尚未完成评估…」提示，清空参考标尺 `#resultRefBar`，不下活动度分级、不出建议；勾选确认后才走原有 0 分「无活动」分支。
  - SLEDAI/BVAS 的「无活动/缓解期」预设按钮自动勾选确认框；重置按钮经既有 `querySelectorAll('input[type=checkbox]')` 循环一并取消确认框。
- **校验口径与实际数值**：
  - 桩 verify：三页默认态均命中「尚未完成评估」；勾选确认后回到「无活动」。
  - 真机（Puppeteer/Chrome，端口 8177）：sledai/bvas/essdai 默认 → 未完成评估提示；勾选确认 → 0 分「无活动」+ 原有稳定建议，均符合预期。

### 2. ITP：严重出血可显示低风险（itp-immune）

- **原问题**：风险等级先按血小板阈值分支，plt≥50 时即使勾选颅内/消化道出血，标签仍是「低风险」；颅内出血治疗分支另显示紧急处理，两处结论矛盾。
- **根因**：风险分层条件未把 `cns`（颅内出血）、`gi`（消化道出血）作为独立于计数的升级触发项。
- **改法**：
  - 风险层级调整为：`cns` 或（plt<10 且出血评分≥3）→ 极高风险；`gi` 或 plt<10 或（plt<30 且出血评分≥2）→ 高风险；其后保留原 plt<30 中风险 / <50 低-中 / 否则低风险。
  - 新增血小板计数有限性与非负守卫：非数值或负数 → 提示「血小板计数无效」，不出分层结论（0 为合法值，不作未填写处理）。
- **校验口径与实际数值**（真机）：
  - plt=60 + 颅内出血 → 极高风险、治疗紧迫性「紧急」。
  - plt=60 + 消化道出血 → 高风险、「积极治疗」（不再是低风险）。
  - plt=38、无出血 → 低-中风险、观察随访（既有回归用例保持通过）。

### 3. 狼疮抗凝物：总判读颜色可能与结果不一致（lupus-anticoagulant）

- **原问题**：总体等级取 dRVVT/SCT 较高等级，但颜色用等级作索引从 `[dResult,dResult,sResult,sResult]` 取值；dRVVT 中/强阳性、SCT 阴性时，总体文本阳性却取到阴性 SCT 的绿色。
- **根因**：颜色数组按等级索引的元素归属错误，等级 2/3 回落到 SCT 结果对象取色。
- **改法**：改为按最高等级 level→色值统一映射 `laLevelColor=['#065F46','#92400E','#F97316','#B91C1C']`，与 `interpret()` 四档颜色一致；结果不只靠颜色表达（文本等级照常渲染）。
- **校验口径与实际数值**（真机）：dRVVT NR=1.80（中阳性）、SCT NR=1.05（阴性）→ 总体文本「中阳性」，内联颜色解析为 `rgb(249,115,22)`（即 `#F97316` 橙色，中阳性档），不再取 SCT 阴性绿。桩内源码探针 `LACOL OK`：旧 `[dResult,dResult,sResult,sResult]` 表达式已移除、`laLevelColor` 映射在位。

### 4. 痛风尿酸：负数结果仍显示达标（gout-uric-acid）

- **原问题**：仅判空，负数经 `parseFloat||0` 后参与 `ua<target`，-1 被判达标并继续生成建议。
- **根因**：缺少数值有限性与生理范围校验；`||0` 把 NaN/非法值静默改写为 0。
- **改法**：解析后校验 `isFinite(ua) && 60≤ua≤900 μmol/L`；非法（负数、0、超范围、非数值）→ 提示「血尿酸数值无效…」，清空数据表/对比/图表等派生容器，不输出达标结论与建议；移除 `||0` 静默改写。
- **校验口径与实际数值**（真机 + 桩）：ua=-1 / 0 / 9999 均命中无效守卫；ua=340（间歇期目标 360）→ 已达标；ua=720 → 未达标、需降低 360。

### 5. 白塞病：不符合分类仍输出轻型疾病及治疗（behcet-hla）

- **原问题**：诊断与严重程度分别计算，严重程度为 0 时固定输出「轻型白塞病」+ 治疗建议；ICBD=0、同页诊断栏已显示暂不符合标准时结论自相矛盾。
- **根因**：严重程度分型与治疗建议未前置「是否达到疑诊/诊断线」的前提判定。
- **改法**：仅当 ICBD≥2（疑诊及以上）才计算严重程度因子、分型并给出治疗方案；未达疑诊线 → 严重程度「暂不评估」，明细区显示「信息不足：ICBD 未达疑诊标准…」，tip 框为中性说明，不输出疾病分型与用药方案。
- **校验口径与实际数值**（真机 + 桩）：零勾选 → ICBD 0、「暂不符合诊断标准」+「暂不评估」+ 信息不足说明；勾选口腔/生殖器/眼（ICBD=6）+ 早发 → 中型，因子含「早发(＜25岁)(+1)」。

## 验证结果

- **verify**：基线 38/38 → 本批后 **48/48**（新增 10 条：gout 负值/0/极大值 3、ITP 颅内/消化道 2、lupus 颜色源码探针 1、behcet 信息不足 1、sledai/bvas/essdai 未完成评估 3；并改写原 behcet 早发用例为达诊断线注入）。
- **真机**：Puppeteer-core + Chrome（headless new，`--no-sandbox` 等参数），本地 `python3 -m http.server 8177` 指向 worktree，起服务后先 curl 确认新代码落盘。探针共 17 项断言，16 项直接通过；lupus 1 项为颜色格式口径差异（浏览器把 hex 计算为等价 rgb，色值正确，见卡 3）。
- **轻量门禁**：`python3 _build.py` exit 0；`_test_static.py` 通过 4663 / 失败 0；`_audit_links.py --check` 0 死链；`_audit_assets.py --check` 0 资产死链 / 0 lang 缺失 / 0 重复 id。构建后 grep 复查三页守卫、gout/itp 无效提示、lupus 映射、behcet 暂不评估均存活。
- **英文探针**：`--check rheumatology/<slug>` —— gout-uric-acid / itp-immune / lupus-anticoagulant / behcet-hla / sledai / essdai 均 **0 残留**；bvas 报 1 页 75 处残留，经核对为**基线既有**未译标签（页面标题、面包屑、分组名、条目名如「肌痛 (1)」「关节痛/关节炎 (1)」等，HEAD 基线即存在、字典 0 命中），非本批引入；本批新增的确认勾选与守卫提示文案已入第三层字典，未出现在残留清单。

## 未覆盖项 / 遗留

- bvas 既有 75 处英文静态标签未译，本批未扩面翻译（建议后续单开翻译批次）。
- 导出 CSV / 复制结果在「未完成评估 / 信息不足」态的完整性标注沿用既有导出逻辑，未单独标注「评估未完成」。
- ESSDAI 未做逐域三态（未评估/低/中/高）拆分，仅在页级用确认勾选区分「未评估」与「无活动」。
- 英文态守卫提示已入字典，但桩内未做 en-US 真机渲染断言；本轮英文验收以 `--check` 残留扫描为准。
- 未跑全量 `scripts/run_gates.py`、未 `git push`（按约定等明确通知）。

## 改动文件

- `tools/rheumatology/sledai.html`、`tools/rheumatology/bvas.html`、`tools/rheumatology/essdai.html`
- `tools/rheumatology/itp-immune.html`
- `tools/rheumatology/lupus-anticoagulant.html`
- `tools/rheumatology/gout-uric-acid.html`
- `tools/rheumatology/behcet-hla.html`
- `scripts/verify_rheumatology_calc.js`
- `i18n/tools/en/rheumatology/{gout-uric-acid,itp-immune,behcet-hla,sledai,bvas,essdai}.json`
- 构建产物（sitemap.xml / sitemap_lastmod.json / sw.js / json/* / zh-tw/）留未暂存，不入库。

## 复核发现（固定快照 e8a036e0）

- 活动度工具只在零分时阻止未确认的全无状态：`tools/rheumatology/sledai.html:301-318`、`tools/rheumatology/bvas.html:366-368`、`tools/rheumatology/essdai.html:411-413` 仍可在部分项目未评估时给出非零分级，未满足原卡逐项完整性要求。详见同目录原卡；临床结论需专业核验。
- 痛风尿酸空值分支 `tools/rheumatology/gout-uric-acid.html:261-264` 未清理已有派生容器，详见同目录原卡；临床结论仍需专业核验。
- 白塞病页面 `tools/rheumatology/behcet-hla.html:325-332,345-351` 对疑诊直接给出疾病分型和治疗建议，尚未区分已确诊患者与分类参考，详见同目录原卡；分类前提与治疗内容需专业核验。

## 再次复核失败（静态）

- 第 2 项：`tools/rheumatology/itp-immune.html:198`–`207` 的固定表仍称血小板 ≥100 为“无风险/无需治疗”，未标注严重出血例外；`:329`–`337` 对颅内或消化道出血给极高或高风险，二者在高血小板伴严重出血时相互矛盾。未运行代码，医学分层需专业核验。

## 修复记录（2026-12-03，p14 复核回迁）

### 原问题
第 1 批复核覆盖活动度未完成守卫、ITP 出血分层、狼疮抗凝物颜色映射、痛风尿酸范围校验、白塞分型前提。

### 修复位点
前批已落地并经探针锁定：sledai/bvas/essdai 未完成评估守卫；itp 颅内/消化道独立升级；lupus-anticoagulant 颜色按最高等级 level→`laLevelColor` 统一映射；gout 尿酸范围校验；behcet 未达疑诊线「暂不评估」。本批另补 gout 空值分支清空派生数据表/对比/图表。

### 验证证据
verify 53/53；上述各探针（413/414、416、418、420/421/422、gout 范围/边界系列）保持命中。

### 剩余限制
活动度部分未评估三态、gout 指南用药口径、behcet 疑诊分型与处方、itp 参考表例外、bvas/rater-17 权重与治疗、bvas 既有英文静态标签未译等遗留项见各待裁断卡；未跑全量门禁、未 push。

### 二次修复（2026-12-03）（遗留卡深挖 · 待裁断变体）

- **复核结论：已核。** 卡内「修复记录」所列机械守卫（无效态清空旧结果/旧图/旧标尺、历史快照字段与回填同步、预设状态复位、复制降级、转义/双语、输入范围与缺测当零守卫等）对照现源码在位；对应行业 verify 基线全绿。
- **本次处置：** 未改源码。临床阈值/量表分期/剂量、工程模型前提、专业标准口径与功能增量仍按原「待裁断」保留，未动。
- **依据：** 页面 `tools/rheumatology/sledai.html`；本卡留存的修复位点与验证证据。本次为静态对照，未逐条真机复现。
