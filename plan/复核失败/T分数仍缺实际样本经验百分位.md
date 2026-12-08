# T 分数仍缺实际样本经验百分位

## 复核结果

`tools/science/t-score-calculator.html` 已将百分位标明为正态模型估计，但页面仍未提供原卡要求的实际样本经验百分位功能，不能从偏态样本直接估算实际排名。

## 建议修复

增加可选样本输入和明确的并列处理规则，单独呈现经验百分位，避免与正态估计混淆；以偏态、重复值、单样本和中英文输出验证。功能与统计口径建议由产品及专业人员确认。

## 验证范围

源码核查，`node scripts/verify_science_calc.js percentile-calculator t-score-calculator` 合计 15/15；未进行浏览器或专业适用性验证。
