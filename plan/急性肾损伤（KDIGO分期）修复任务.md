# 急性肾损伤（KDIGO分期）修复任务

- 工具页：`tools/nephrology/jixingshensunshang-kdigo-fenqi.html`
- 行业目录：`nephrology`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-10-nephrology-第281批-AKI条件性尿量分期与英文动态

# 第281批：急性肾损伤 KDIGO 分期（jixingshensunshang-kdigo-fenqi）条件性尿量分期、资料不完整提示与英文动态

- 页面：`tools/nephrology/jixingshensunshang-kdigo-fenqi.html`
- 数据源：`i18n/tools/content_deepdive.json`（FAQ）、`i18n/tools/en/nephrology/jixingshensunshang-kdigo-fenqi.json`
- 补丁脚本：`scripts/apply_aki_batch281.py`（HTML 结构/预设/FAQ）、`scripts/apply_aki_batch281b.py`（整块替换 `calc()`）
- 日期：2026-12-10

## 修复内容

1. **尿量观察完整性**：新增勾选“已确认尿量观察连续完整（无漏记、时段不重叠）”；未勾选而尿量驱动出分期时，最终分期追加“（条件性：未确认尿量观察完整）”并转警示色，不再把 6/12/24 h 总量直接当作“持续低尿”定论。
2. **资料不完整限制**：`finalStage>0` 且肌酐/尿量任一项未评估时，追加“资料不完整：…；当前分期不能排除更重的分期，请补齐后复核”。
3. **预设不再继承旧输入**：四个预设改为显式覆盖全部 9 个字段（空值即清空），修复“先填 24h 尿量再选 1 期预设仍按 3 期”的问题；3 期预设改为 12h=0、24h=10 与标签一致，并默认勾选观察完整。
4. **`calc()` 全量双语**：校验提示、肌酐/尿量依据、分期名、表格、建议与限制提示全部按语言输出；英文标题/简介占位（`Jixingshensunshang Kdigo Fenqi`）改为 “Acute Kidney Injury (KDIGO Staging)”。
5. **FAQ/JSON-LD 口径统一**：3 期定义由“升高≥354 μmol/L 或 <18 且急性降 50%”改为“≥3.0 倍 或 ≥353.6 μmol/L 或本次新启动 RRT”，并注明本页未采集儿童 eGFR 快速下降条件；`content_deepdive.json` 同步。

## 回归

- `node scripts/verify_nephrology_calc.js` → **93/93**（新增 3 条：尿量驱动分期必须带条件性标注；肌酐 1 期 + 尿量未评估 → 资料不完整；预设清空/英文标题/353.6 源码守卫）。
- `node scripts/_en_i18n_probe.mjs --check nephrology/jixingshensunshang-kdigo-fenqi` → 残留 0 页（补齐 2 条中文键译文）。
- `python _build.py` 已重跑。

---

## 本次静态复核：未通过

第 281 批承诺未确认尿量观察完整时，尿量驱动的分期带条件性警示。`tools/nephrology/jixingshensunshang-kdigo-fenqi.html:422-430` 的历史快照省略未勾选字段，第 466-481 行回放未先清除 `uoComplete` 复选框；先勾选该框，再回放原本未确认的尿量驱动记录，会沿用当前勾选状态，使第 296、356-368 行不再给出条件性警示。仅静态推导，未运行页面；临床口径须专业核验。

## 分片5复核重做（2026-12-24，已修复）

- **根因**：历史回放未先清除「尿量观察连续完整」勾选框；快照省略空字段时，当前残留勾选会被沿用，使尿量驱动分期不再给条件性警示。
- **修复位置**：`tools/nephrology/jixingshensunshang-kdigo-fenqi.html` 回放清空输入前先 `uoComplete.checked=false`。
- **验证**：`node scripts/verify_nephrology_calc.js` 144/144。
- **未覆盖**：KDIGO 阈值与临床分期须专科核验；未跑真机回放。
