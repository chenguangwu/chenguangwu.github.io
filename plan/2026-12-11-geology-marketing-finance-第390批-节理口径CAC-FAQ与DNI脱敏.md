# 第390批：节理统计功能口径、CAC 固定金额 FAQ、DNI 结果脱敏

日期：2026-12-11　行业：geology / marketing / finance

## 修复位点

- `tools/geology/stats-density-1.html`、`guides/stats-density-1-guide.html`、`i18n/tools/geology.json`、`i18n/tools/geology-body.json`、`i18n/tools/en/geology/stats-density-1.json`、`i18n/tools/content_deepdive.json`
  - 标题、H1、面包屑、SEO/JSON-LD、英文简介统一改为「节理线密度统计（测线法）」。
  - 删除「优势走向 / Rosivo 图 / 充填情况判定 / 边坡稳定性」等未实现能力表述；深度解析改为平均间距与一维测线适用范围。
  - 删除「充填物对稳定性影响大吗」FAQ（可见 FAQ 与 FAQPage JSON-LD 同步移除）。
- `tools/marketing/marketing-cac-calculator.html`、`i18n/tools/en/marketing/marketing-cac-calculator.json`、`i18n/tools/content_deepdive.json`
  - FAQ 与 JSON-LD 删除「CAC<100 优秀、100–500 良好、>2000 偏高」的通用金额档位，改为结合客单价、毛利率、LTV、现金回收周期与自有历史基线判断，并提示跨行业/币种/时段不可直接比较。
  - 「各行业 CAC 参考值」固定金额表改为判断方法说明，不再给无来源的行业金额档位。
- `tools/finance/dni-validator.html`、`scripts/verify_finance_calc.js`
  - 结果区不再回显完整 DNI 与八位数字：输入只显示「已输入 9 字符（已脱敏）」，数字部分固定 `********（已脱敏）`，校验字母只显示「与计算出的字母一致/不一致」。
  - 保留离线 mod-23 校验与「不确认号码已分配或身份真实」的结论文案；历史快照本来已排除 input，本轮结果文本也不再携带号码。
  - 更新 DNI 用例为脱敏输出断言。

## 验证

- `node scripts/verify_geology_calc.js` → 79/79
- `node scripts/verify_marketing_calc.js` → 243/243
- `node scripts/verify_finance_calc.js dni-validator` → 5/5
- `python _build.py` 通过；`python scripts/_ux_baseline.py --gate` 8.68 → 8.68。

## 剩余限制

- 节理统计仍只做一维测线密度与间距，未实现优势走向、充填或采样偏差模型；如需这些功能应另行专业设计与核验。
- CAC 仍不提供行业阈值；如需行业基准须引用可靠来源、币种与统计年份。
- DNI 仅为离线格式与校验字母检查，不确认号码分配、登记状态或身份真实性。
