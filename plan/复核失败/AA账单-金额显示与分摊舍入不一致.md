# AA 账单：金额显示与分摊舍入不一致

- 受影响工具：`tools/life/bill-splitter.html`
- 问题：简单分摊中金额标题用 `toFixed(2)`，分摊总额用 `Math.round(total * 100)`；输入 2.675 元、小费 0 时，前者显示 2.67 元，分配合计显示 2.68 元。源码与 Node 计算结果已核对，待浏览器复核。
- 解决方案：明确超过两位小数的金额输入规则，采用统一的十进制定点舍入口径，并让标题、分摊明细与导出引用同一金额；覆盖半分、小费及合计守恒。

## 修复记录（2026-12-02）

- 原问题：简单分摊标题用 `toFixed(2)`，分摊总额用 `Math.round(total*100)`；输入 2.675 元、小费 0 时标题显示 2.67，配平合计显示 2.68。
- 修复位点：`tools/life/bill-splitter.html` `calcSimple()` 含小费总额标题改用与合计一致的「分」口径 `(totalCents/100).toFixed(2)`，不再用 `totalWithTip.toFixed(2)`；各人明细与合计仍按最大余数法配平。
- 验证证据：`scripts/verify_life_calc.js` 新增 BILLROUND 守卫断言标题取 totalCents、不含 `totalWithTip.toFixed(2)`；全量 life 751/751。
- 剩余限制：半分、小费与合计守恒真机复核。

## 复核失败（2026-12-02，当前源码静态复核）

- `tools/life/bill-splitter.html:466-468` 按 `Math.round` 计算分摊总分，而 `:481-484` 仍以 `total.toFixed(2)` 显示原金额；输入 2.675 元、小费 0 时表达式显示 2.67 + 0% = 2.68，标题与分摊仍不一致。
- 未运行项目代码或浏览器验证；实际行为及专业结论仍需核验。
