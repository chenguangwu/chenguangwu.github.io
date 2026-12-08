# 第649批：IFSC 可见来源说明、期权英文映射与 MSISDN 陈旧归档

## 本次复核失败：期权示例中英文均误述最大亏损

英文映射已在 `i18n/tools/en/finance/option-profit-calculator.json` 的 `map` 中，IFSC 来源说明和 MSISDN 四处描述静态检查仍在；但 `tools/finance/option-profit-calculator.html:375` 及对应英文译文称到期价低于 105 时最大亏损就是权利金。K=100、权利金 5、到期价 104 时每单位损失仅 1（未计费用），只有到期价不高于行权价才亏满权利金；工具结果另计双边费用，示例也应说明是否包含费用。

建议中英文示例区分亏损区间与最大亏损发生条件，并明确费用假设；同步对应译文及相关结构化数据，增加 104、100、110 等边界回归。本次未运行英文浏览器探针，也未复核 IFSC 来源真实性。

## 原问题

- `tools/finance/ifsc-validator.html` 前缀表来源与 2026-11 核对时间仅写在 JS 注释里，用户界面无法判断数据版本。
- 英文探针发现 `finance/option-profit-calculator` 深挖示例正文在英文态仍显示中文（1 页 1 条），随后检查发现该字典虽有 `map` 层，但手工新增键误放在顶层，运行时不会读取。
- `MSISDN验证-国家码与搜索文案.md` 称 `msisdn-validator.html` 的 SEO/社交/结构化描述仍含「在线金融财务工具，器（手机号）」；当前源码四处描述均已为完整通顺文案，无该断句。

## 修复位点

- `tools/finance/ifsc-validator.html`：结果区成功提示补充「前缀表为 RBI IFSC 公开前缀节选，2026-11 核对」，英文态同步。
- `i18n/tools/en/finance/option-profit-calculator.json`：把示例标题与算例正文两条译文写入 `map`，并删除误放的顶层重复键。
- MSISDN 卡按当前源码归档，不改代码。

## 验证证据

- `python3 _build.py` 成功。
- `node scripts/verify_finance_calc.js` → 961/961。
- `node scripts/_en_i18n_probe.mjs --check finance` → 110 页 0 残留（修复前 1 页 1 条）。

## 构建与门禁

已重跑 `_build.py`；第646批后全量门禁 281/281 全绿，本批相关 verify/探针全绿。

## 剩余限制

IFSC 前缀表仍为节选，未逐条对照 RBI 最新全量前缀；MSISDN 国家码仍为节选。
