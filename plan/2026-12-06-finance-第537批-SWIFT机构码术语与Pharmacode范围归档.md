# 第537批：SWIFT/BIC 术语统一为机构码；Pharmacode 范围说明归档

- 日期：2026-12-06
- 分类：finance / science

## 1. `tools/finance/swift-bic-validator.html`：FAQ 与示例仍称「银行码 / Bank Identifier Code」

### 原问题
结果区虽已使用「机构代码」，但结构化 FAQ 与可见 FAQ 仍写 `Bank Identifier Code`，示例仍称「银行码」，与修复记录所称「标签改为机构代码、FAQ/中英文同步」不一致。

### 修复位点
JSON-LD FAQ 与可见 FAQ 统一为 `Business Identifier Code（机构标识代码）`；示例与步骤中的「解析银行码」改为「解析机构码」。结果区原有「仅做格式与国家码检查，不确认机构登记或支付能力」保持不变。

### 验证证据
- `node scripts/verify_finance_calc.js swift-bic-validator` → **4/4 通过**。
- `node scripts/_en_i18n_probe.mjs --check finance` → **110 页 0 残留**。
- 已运行 `python3 _build.py`；本批未跑全量。

### 剩余限制
页面仍不按机构类型细分；格式检查不构成机构真实性或支付能力背书。

## 2. Pharmacode：指南与工具范围已统一为 3–131070（归档）

- 原卡：`plan/复核失败/Pharmacode编码范围及规格说明互相矛盾.md`
- 回读 `guides/barcode-pharmacode-guide.html:7,14,16,25,27,79,82,86,90`：指南所有范围表述均为 3–131070；`tools/science/barcode-pharmacode.html:10,67,127-132,193,352` 的简介、SEO、输入框、公式说明与规格表同样为 3–131070（单轨宽窄条、最多 16 条、无校验位）。卡内「指南仍称 1–131070」反例已消除。
- 结论：归档。码制标准依据仍以专业核验为准。

## 移出复核失败目录
- `plan/复核失败/SWIFT代码-银行代码和状态表述.md`
- `plan/复核失败/Pharmacode编码范围及规格说明互相矛盾.md`
