# BMI：历史记录操作缺少有效反馈

受影响工具：`tools/healthcare/bmi-calculator.html`

## 问题描述
保存记录、清空记录及无历史时导出均调用无参数的 `i18nText()`。公共实现对空键返回空字符串，提示组件会跳过空消息，因此这些操作缺少对应的成功或警告反馈。源码分析所得，需浏览器复核。

## 解决方案
为保存成功、清空成功和无记录可导出分别提供中英文提示，存储失败时显示可采取的操作。验证空历史导出、保存和确认清空，以及浏览器禁用本地存储的情形。

## 修复记录（2026-12-02）

- 修复位点：`tools/healthcare/bmi-calculator.html` 保存成功、清空成功、空历史导出三处原先调用无参 `i18nText()`（空键回空串、提示被跳过）；改为 `i18nText(null, 中英 fallback)`，分别给出「记录已保存 / Record saved」「历史记录已清空 / History cleared」「暂无记录可导出 / No records to export」；无效输入保存提示同步补 fallback。
- verify 锚点：`node scripts/verify_healthcare_calc.js` 152/152（沿用既有 BMI 用例）。
