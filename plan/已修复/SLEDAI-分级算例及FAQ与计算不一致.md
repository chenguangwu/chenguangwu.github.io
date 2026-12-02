# SLEDAI：分级、算例和 FAQ 与计算不一致

- 路径：`tools/rheumatology/sledai.html`；状态：源码确认。
- 证据：公式区称 ≤4 基本无活动、5–9 轻度、10–14 中度、≥15 重度，而结果代码及分级表分别用 0、1–5、6–10、11–19、≥20 分档；同一 4 分会得到不同解释。算例将关节炎记 2 分并写总分 12，计算器实际将该项记 4 分，同样五项合计 14。正文 FAQ 和 FAQPage JSON-LD 将血管炎写成 6 分，实际输入与 [SLEDAI-2K 量表](https://publications.ersnet.org/content/erjor/4/1/00135-2017/DC1/embed/inline-supplementary-material-1.pdf#page=1)为 8 分。
- 建议方案：请专业人员先选定适用且有依据的分级体系，明确其适用范围；以同一数据源驱动结果、分级表、参考标尺和公式说明，修正算例分项与合计，逐项同步 FAQ、结构化数据及三语言，避免多个不兼容阈值并存。
- 建议验证：构造 0、4、5、6、10、11、14、15、19、20 分，逐一比对结果、表格、标尺和复制导出；复算每个算例，解析 FAQ JSON-LD 并核对三语言。

## 修复记录（2026-12-03）

### 原问题
深度解析算例把关节炎记 2 分、合计 12（计算器按 SLEDAI-2K 关节炎 4 分，五项合计应为 14）；FAQ 与 FAQPage JSON-LD 把血管炎写成 6 分（标准权重为 8），并混入标准条目之外的「肾炎」。

### 修复位点
- 数据源 `i18n/tools/content_deepdive.json`：算例改为「关节炎4+新发皮疹2+蛋白尿4+补体降低2+抗dsDNA升高2 = 14」，标题「中重度 14」；FAQ 权重条目按 SLEDAI-2K 标准补齐 8 分项与 2 分项清单；
- `i18n/tools/en/rheumatology/sledai.json`：同步替换对应英文键与译文；
- `tools/rheumatology/sledai.html`：深度解析示例、FAQ 正文与 FAQPage JSON-LD 文本同步更正；JSON-LD 经 `JSON.parse` 校验通过。
- 计算器代码权重类（s8/s4/s2/s1）与标准一致，未改动。

### 验证证据
- `node scripts/verify_rheumatology_calc.js sledai` → 2/2；两份 JSON 与三段 JSON-LD 解析通过；`_build.py` 重建后 grep 确认「中重度 14」存活、旧「血管炎/肾炎」0 残留；全量 53/53。

### 剩余限制
- 两套并存的分级阈值（公式/引据表 0–4/5–9/10–14/≥15 与代码 0/1–5/6–10/11–19/≥20）尚未选定权威体系；条目定义、持续活动描述与单次评分给药建议见同目录保留待裁断卡。
