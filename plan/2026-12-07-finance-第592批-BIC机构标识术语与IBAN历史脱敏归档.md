# 第592批：BIC 机构标识术语修正 + IBAN 历史脱敏陈旧卡归档

## 原问题
1. `BIC验证-机构和SWIFT术语混淆.md`：FAQ 仍称 BIC 为 `Bank Identifier Code`、示例仍称「银行码」，混淆 BIC 代码与 SWIFT 组织/网络。
2. `IBAN校验-账号被保存至历史记录.md`：卡面称 `__iban_validatorSnap()` 采集完整 IBAN 并写入历史、导出。

## 修复位点
- BIC：`tools/finance/swift-bic-validator.html` FAQ JSON-LD 与可见 FAQ 改为「SWIFT 是提供跨境报文服务的组织/网络名称；BIC（ISO 9362，常称 SWIFT 代码）是机构标识代码，也可用于非银行金融机构；本页只校验格式与国家代码，不确认机构登记或支付能力。」；`tools/finance/bic-validator.html` 同步把「银行码」改「机构码」并补格式校验限制。
- BIC 数据源：`i18n/tools/content_deepdive.json` 两个条目的场景、示例、FAQ 同步改「机构码」/新 FAQ；`i18n/tools/en/finance/swift-bic-validator.json` 与 `bic-validator.json` 更新键与英文译文，并补 term-link 拆分后的三个碎片键；`sort-code-validator-validator.json` 同步「机构码」。
- IBAN：回读 `tools/finance/iban-validator.html:548-558`，`__iban_validatorResText()` 在进入历史/对比/导出前从「国家/地区」摘要处截断，丢弃格式化 IBAN 与分段 BBAN；`__iban_validatorSnap()` 显式跳过 `ibanInput`，历史记录只保留国家、长度、BBAN 规则与 mod-97 结论。卡面反例已不存在。

## 验证证据
- `python3 _build.py` 通过；构建后两页 `Bank Identifier|银行码` 均为 0。
- `node scripts/verify_finance_calc.js`：961/961。
- `node scripts/_en_i18n_probe.mjs --check finance`：110 页，残留 0 页。
- 本批未跑全量门禁。

## 剩余限制
- BIC 页只做格式/国家码检查，不确认机构登记；IBAN 结果区仍显示完整账号供本地核对，仅历史与导出脱敏。
