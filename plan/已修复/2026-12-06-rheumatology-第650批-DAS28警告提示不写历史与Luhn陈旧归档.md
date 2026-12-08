# 第650批：DAS28 警告提示不写历史，Luhn 描述陈旧归档

## 原问题

- `tools/rheumatology/das28.html` `__das28ResText()` 的起始匹配从 `^` 开始，而核心检验值留空/非法参数提示以「⚠ 」开头，导致警告文本绕过过滤，包装器仍可写入历史。
- `Luhn校验-搜索描述错误声称可识别伪造卡号.md` 称 descriptions 仍写「识别输入错误或伪造卡号」；当前 `credit-card-luhn.html:10,15,39,42` 已改为「检查校验位和部分输入笔误；通过不代表卡号真实存在、未伪造或可支付」，无「识别伪造」承诺。

## 修复位点

- `tools/rheumatology/das28.html`：在空值判断后增加内容级过滤 `⚠|无效|错误|不能为负|必须为|不得为|请填写|Invalid|Failed|must be|Please enter|Waiting`，命中直接返回空串，历史保存/导出不再拿到警告文本。
- Luhn 卡按当前源码归档，不改代码。

## 验证证据

- `python3 _build.py` 成功。
- `node scripts/verify_rheumatology_calc.js` → 63/63。
- Luhn 当前描述逐行核对无原卡所称「识别输入错误或伪造卡号」表述。

## 构建与门禁

已重跑 `_build.py`；第646批后全量门禁 281/281 全绿。本批相关 verify 全绿。

## 剩余限制

DAS28 有效性标记与趋势图去留仍待临床确认；Luhn 的 og:title 文案虽无语义错误但偏简短，未在本批改写。
