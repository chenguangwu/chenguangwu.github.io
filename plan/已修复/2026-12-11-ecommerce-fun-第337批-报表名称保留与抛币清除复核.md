# 第337批：报表用户名称保留与抛币清除复核

日期：2026-12-11

## 修复
- `tools/ecommerce/report.html`
  - 移除对整段结果 HTML 的 `replace(/Infinity|NaN/g,'—')`，改为直接写入 `h`。指标名称已 `ToolBox.escHtml`，数值在解析阶段已做有限性校验，不得再把名为 `Infinity` / `NaN` 的用户文本改成 `—`。
- `tools/fun/coin-toss-streak.html` 复核：`clearHistory()` 已分别检查历史写入与个人最佳删除结果，失败时保留真实 `bestEver` 并在输出列出「历史记录/个人最佳」未清除项；存储异常不再假清零。本卡所述缺陷已被现有实现覆盖。

## 验证
- `node scripts/verify_ecommerce_calc.js`：62/62 通过；新增 `RPTINF` 回归锁，指标名称 `Infinity` 在 `#res` 中保持 `>Infinity<` 且不出现 `>—<`。
- `node scripts/verify_fun_calc.js`：197/197 通过（前一批已跑，抛币页无源码改动）。
- `python _build.py` 已重建。

## 分流
- 无。两张复核失败卡均完成处置：报表卡修复删除；抛币卡经复核为已修复，删除。
