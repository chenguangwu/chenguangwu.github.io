# 2026-12-07 marketing 第906批：CPA复购率校验、CAC零LTV、LTV:CAC零值与生命周期、小红书SEO口径

## 本次复核失败（静态代码复核）

`marketing-ltv-cac-ratio.html` 结果虽注明 3:1 仅为启发式参考，但仍按比率固定标“健康/良好/偏低/危险”，历史列表也如此；零 LTV 的历史状态仍标“危险”，与结果区专门的零值说明不同。`marketing-cpa-calculator.html` 历史保存对选填 `grossMargin`、`repeatRate` 等仍用 `parseFloat(...) || 0`，使空值回放成 0，虽然明确 0 已不再丢失。

建议去除不具备适用条件的通用健康评级或明确限定条件，并统一零值的历史和主结果；历史保存需保留空值与 0 并兼容旧记录。覆盖各比率、空/零复购率及毛利率的回放与三语。本次未做浏览器实测；本汇总卡其余事项未逐项复核。

本批处置 5 张卡，均按源码修复 + 构建 + 行业 verify + 英文探针收口。

## 1. CPA 历史遗漏复购率校验且回放丢失零

`tools/marketing/marketing-cpa-calculator.html`

- `__cacErr` 对 `repeatRate` 增加 0–100 校验；`calc()` 与 `saveHistory()` 均传入 `repeatRate`。
- 历史回放 `avgOrder / grossMargin / clicks / repeatRate` 改为 `== null ? '' : value`，保留显式 0（不再把 0 当空值）。
- 校验函数补 `v = v || {}` 防御，避免被验证脚本无参调用时抛异常。

## 2. 获客成本明确零 LTV 时隐藏有效比率

`tools/marketing/marketing-cac-calculator.html`

- LTV 仅拒绝负数，显式 0 合法（`hasLTV = !isNaN(ltv) && ltv >= 0 && !zeroSpend`）。
- LTV=0 时 `paybackMonths` 为 `null`，健康状态显示“LTV为0：无法覆盖获客成本”，回本周期显示“不适用（LTV为0，无法覆盖CAC）”，不再输出 0:1 为“有效比率”或 0 个月回本。

## 3. LTV 与 CAC 零价值被拒及通用标准缺少依据

`tools/marketing/marketing-ltv-cac-ratio.html`、`i18n/tools/content_deepdive.json`

- LTV 仅拒绝负值，0 合法；`paybackMonths = ltv > 0 ? ... : null`。
- 状态新增“LTV为0：无法覆盖获客成本”，回本周期 LTV=0 显示“不适用”。
- “行业标准 3:1”改为“3:1 启发式参考（非跨行业通用标准）”，“3:1标准达成”改“3:1参照达成”；说明与 FAQ 明确为部分 SaaS 经验参考，不构成跨行业健康结论。
- 页面守卫函数补默认参数，避免无参调用抛 `undefined.length`。

## 4. LTV 与 CAC 历史遗漏生命周期

`tools/marketing/marketing-ltv-cac-ratio.html`

- `saveHistory()` 增加 `lifeMonths`（>0）校验并保存；`loadHistory()` 回填生命周期，旧记录缺失该字段则清空并 toast；历史列表显示生命周期。

## 5. 小红书文案计数 SEO 宣称单独统计表情数量

`tools/marketing/xiaohongshu-counter.html`、`i18n/tools/marketing.json`、`i18n/tools/slug-en.json`

- SEO description / OG / Twitter / JSON-LD 与 i18n 源统一改为“统计字符数（表情计入字素簇）与话题标签数量”，删除“单独统计表情数量”的宣称。

## 验证

- `python3 _build.py`：通过（`/tmp/b966.log`）。
- `node scripts/verify_marketing_calc.js`：**233/233 通过**（`/tmp/f973.log`）。
- 英文探针：CPA、CAC、LTV:CAC、小红书 4 页均 **0 残留**（LTV:CAC 新增 FAQ 与档位文案已补 `i18n/tools/en/marketing/marketing-ltv-cac-ratio.json`）。
- 同步更新 verify 期望：CAC 负 LTV 提示、LTV:CAC 负值提示、3:1 参照达成文案。
