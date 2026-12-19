# pH_pOH 计算修复任务

- 工具页：`tools/science/ph-calculator.html`
- 行业目录：`science`
- 汇总来源卡片：3 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-06-mixed-第689批-系统批80字截断与pH范围提示两卡陈旧归档

# 第689批：系统批 80 字截断、pH 范围提示，两卡已陈旧

## 系统批历史截断

- 原卡称 Aztec、DataMatrix、Identicon 三页仍 `slice(0,80)`。当前三页 `ResText()` 均为 `slice(0,2000)`（`aztec-code.html:429-435`、`data-matrix.html:377-383`、`identicon-generator.html:381-387`）。
- `python3 scripts/check_history_truncation.py` → `history truncation: 0`，exit 0；全站 80 字结果与 12 字段输入上限均无残留，原卡归档。

## pH 指示剂范围

- 原卡称指示剂模式 pH 15 不提示超范围。当前 `tools/science/ph-calculator.html:396-419` 在 `pH<0||pH>14` 时输出「⚠ 超出常见水溶液 0–14 范围」说明，pH 15 必命中；原卡陈旧，归档。

## 验证证据

- `node scripts/verify_science_calc.js` → 722/722。
- `python3 scripts/check_history_truncation.py` → 0，exit 0。
- 本批无源码改动，无需重跑 `_build.py`。

---

## 来源卡片 2：2026-12-14-guides-第635批-pH指南活度与范围口径

# pH 指南：活度定义与反算范围口径同步

- 工具：`tools/science/ph-calculator.html`；指南：`guides/ph-calculator-guide.html`；卡片：`pH计算未区分氢离子活度与浓度近似`。
- 工具页公式说明已注明浓度近似活度（γ≈1）与非理想体系局限；本批同步指南：
  - 指南正文 pH 定义改为基于氢离子活度 aH=γ·c_H⁺，说明理想稀溶液以浓度近似活度、高浓度/非理想体系需按活度修正；常见水溶液 0–14，工具由 pH 反算支持 −2–16，不再写"pH 限定 0–14"。
  - 同步 meta description、og/twitter 描述、Article JSON-LD 描述；更新指南英文字典 `i18n/guides/ph-calculator-guide.json` 对应条目。
- 验证：`node scripts/verify_chemistry_calc.js` 140/140 通过；指南字典 JSON 解析通过。

## 残留（如实保留）
- 未跑浏览器真机探针与化学专业核验；活度系数修正模型以物理化学方法学为准。

---

## 来源卡片 3：pH反向输入限制与浓度模式不一致-2026-12-08

# pH 浓度与反向模式支持范围不一致

- 工具：`tools/science/ph-calculator.html`。
- 静态复核：第 321–325 行浓度模式接受正的 `1e-20` 并计算 pH 20；第 350–352 行反向模式拒绝大于 16，无法将该结果反算。第 333 行只提示超出常见 0–14 和色条截断，未提示超出反向模式的支持范围。指示剂超界警告现已存在，旧卡中该反例不再成立。
- 修复方案：明确并统一可往返的数值范围，或在浓度结果超出反向范围时明确告知限制；同步公式说明与各语言文案，保留色条截断提示。
- 验证建议：覆盖 0、14、−2、16、20 和范围边界，检查两方向结果及提示；本次仅静态审查，化学适用性未作专业核验。


## 二次修复（2026-12-08，r20b 桶B）

- 正向（浓度→pH）结果若超出反向模式支持范围（pH<−2 或 >16），结果区明确提示「该 pH 超出反向计算支持范围，无法由 pH 反算回浓度」，与反向模式 −2–16 输入限制对齐；常见 0–14 色条截断提示保留。
- 两方向数值范围的化学适用性（活度/浓度近似）仍属专业口径，未改动模型。verify：`verify_science_calc.js` 726/726 通过。

---
