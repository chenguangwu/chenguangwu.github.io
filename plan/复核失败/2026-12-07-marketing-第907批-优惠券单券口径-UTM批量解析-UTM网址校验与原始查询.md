# 2026-12-07 marketing 第907批：优惠券单券口径、UTM 批量解析、UTM 网址校验与原始查询保留

## 本次复核失败

`utm-builder.html` 的 `__utmParseTable()` 在末尾引号未闭合时抛异常，`importBatchPaste()` 捕获后把全部 rows 设为空：即使前一行 `good,email,campaign` 有效，下一行未闭合也使前一行不导入，与“有效行照常导入”不符。多行引号字段的记录行号使用结束行而不是起始行。`marketing-utm-builder.html` 的批量行号先过滤空行再编号，存在空行时错误行号偏移；构建查询时跳过空片段，原始 `a=1&&b=2` 会变为 `a=1&b=2`，也不满足其他查询片段原样保留。

建议解析器保留已完整解析的行并报告无法恢复的尾部，按原始行号报告多行及空行；构建链接保留非受管原始查询片段和分隔符，并继续提示签名可能失效。覆盖有效行后未闭合引号、跨行字段、空行及连续 `&`。本次用 Node 对解析函数做了两项定向执行，其余为静态代码复核，未做浏览器实测；优惠券事项未逐项复核。

本批处置 3 张卡，收口 `plan/marketing/` 全部剩余任务。

## 1. 优惠券 SEO 声称支持多张券叠加

`tools/marketing/marketing-coupon-discount.html`、`guides/marketing-coupon-discount-guide.html`、`i18n/tools/marketing.json`、`i18n/tools/marketing-body.json`、`i18n/guides/marketing-coupon-discount-guide.json`、`i18n/tools/en/_common.json`、`i18n/tools/en/marketing/marketing-coupon-discount.json`

- meta description / OG / Twitter / WebApplication JSON-LD、指南描述与工具简介统一改为“单张满减券或无门槛券 + 商品折扣组合”，删除“叠加多张优惠券”。
- 明确计算口径：先折扣、后减券；门槛按折前总额判断；实际以商家规则为准。
- 说明区“叠加优惠：多种优惠同时使用”改为“券与折扣组合：本页只计算一张券与商品折扣叠加”。
- 同步补齐英文词典。

## 2. UTM 批量粘贴带引号的逗号字段错列

`tools/marketing/utm-builder.html`

- 新增 `__utmParseTable`：按首个非空行自动识别 CSV / TSV；识别双引号字段、`""` 转义、字段内逗号/Tab/换行；保留空字段与顺序。
- 导入时逐行校验：超过 5 列、少于 3 列、缺少 `utm_source`、引号未闭合均给出**行号与原因**；无效行不导入，原文保留供修正，有效行照常导入。
- 不再静默丢弃第五列以后字段，不再把 `"spring,sale"` 拆成两列。

验证：JSDOM 实测 CSV 与 TSV；含引号逗号、转义引号、空字段与无效行时分别导入 1/2 条有效行，并正确提示第 2/3/4 行错误。

## 3. 另一 UTM 生成器未校验网址且重编码原查询

`tools/marketing/marketing-utm-builder.html`

- 新增 `__utmIsHttpUrl`：单条与批量逐行校验绝对 `http(s)` URL；非法网址不生成、不可复制，单条显示“请输入 http:// 或 https:// 开头的绝对网址”，批量列出被跳过行号且只渲染有效行。
- `__utmBuildLink` 改为只剔除 5 个受管 `utm_*` 键，其余查询片段按原始字节与顺序保留，不再经 `URLSearchParams` 重编码 `%20`/`~`；`#` 锚点位置不变。
- 新增签名参数识别（signature / sig / token / access_token / X-Amz-Signature 等），单条与批量均提示追加 UTM 可能使签名失效、需重新签名，不承诺保留其他字节即可保签名有效。
- 复制全部与批量 CSV 只使用有效链接。

验证：JSDOM 实测 `https://x.test/p?q=a%20b&x=~&utm_source=old#f` 输出保留 `q=a%20b&x=~` 原始字节、仅替换 `utm_source`；`not a url` 与 `ftp://x` 均判非法；签名参数识别为真。

## 验证

- `python3 _build.py`：通过（`/tmp/b970.log`）。
- `node scripts/verify_marketing_calc.js`：**233/233 通过**（`/tmp/f975.log`）。
- 英文探针：优惠券、`utm-builder`、`marketing-utm-builder` 均 **0 残留**。
- JSDOM 定向用例：批量 CSV/TSV 解析、非法网址拦截、原始查询保留、签名提示均通过。
