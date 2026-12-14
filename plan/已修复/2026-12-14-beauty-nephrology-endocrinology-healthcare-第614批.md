# 2026-12-14 beauty / nephrology / endocrinology / healthcare 第614批：BMI美容版、CKD标尺、FRAX控件、BMR校验（4 卡）

## 处置总览

- 分类校验：beauty **37/37**、nephrology **99/99**、endocrinology **29/29**、healthcare **168/168**，构建前后各跑一次均绿。

## 卡片逐条处置

### 13. BMI美容版未成年标尺与理想体重算例仍不一致（已修复）

- **问题**：未成年仍渲染成人 18.5/24/28 标尺与标记；未成年提示为写死中文；deep-dive 算例用 BMI 区间推导理想体重，与页面 Broca 变体公式不一致。
- **修复位点**：
  - `tools/beauty/bmi-beauty.html`：未成年不再渲染成人标尺与标记，仅显示双语生长曲线提示（`html[lang]` 中英文切换）。
  - `i18n/tools/content_deepdive.json`：算例改为与页面公式一致——女 165cm、58kg，BMI≈21.3 属 18.5–24；Broca 变体 `(身高cm−100)×0.9`、女性减 2.5kg，理想 56.0kg，±5% 约 53.2–58.8kg。
  - `i18n/tools/en/beauty/bmi-beauty.json`：同步第三层英文译文。
- **证据**：beauty 37/37；构建后 grep 页面「Under 18」双语提示存活。

### 14. CKD分期-高值超图示上界导致参考定位消失（已修复）

- **问题**：eGFR 大于标尺上界 150 时参考定位越出可解释区间；越界提示缺失。
- **修复位点**：`tools/nephrology/ckd-staging.html`
  - 标尺 `max` 动态取 `Math.max(150, Math.ceil(egfr/10)*10)`，高值时标记不丢失。
  - eGFR>150 时结果行追加越界提示：数值已超出标尺上界 150，定位标记固定在上界。
- **证据**：nephrology 99/99；构建后 grep「超出标尺上界」存活。

### 15. FRAX危险因素控件和示例不能可靠表达当前患者（已修复）

- **问题**：复选框点击 label 时被原生切换与条目 onclick 二次翻转抵消；示例载入不清空旧勾选，上个患者的危险因素残留参与计算。
- **修复位点**：`tools/endocrinology/frax-score.html`
  - `toggleCheck(el, ev)`：复选框为单一状态来源；点 checkbox / label 时不重复翻转，只有点条目其他区域才手动切换。
  - `loadSample()` 先把六个危险因素勾选全部置 false，再按示例置位 parentFx、glucocorticoid，避免残留旧患者勾选。
- **证据**：endocrinology 29/29。

### 16. BMR-器官分布与主结果校验不一致（证据已满足，无需再改）

- **核查结论**：`tools/healthcare/bmr-calculator.html` 主结果与器官分布走同一 `__cbBmr()` 校验：非法性别、空值、非正值返回 `NaN`，器官表清空，不会算出负分布；性别校验口径与主结果一致。
- **证据**：healthcare 168/168。本批未改该页。

## 未覆盖 / 已知限制

- FRAX 简化模型的临床概率 / 用药建议表述边界、骨密度 T 值边界归属、CKD UACR 闭合口径等属专业裁断事项，已另列待裁断卡，本批未动源码口径。
- 未跑全量 `run_gates.py`（分片纪律：仅跑本批分类 verify）。
