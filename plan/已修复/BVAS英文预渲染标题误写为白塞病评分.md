# BVAS 英文预渲染标题误写为白塞病评分

## 问题

`bvas.html` 的标题区域简体原文是血管炎 BVAS 评分，预渲染英文却是“Behcet Disease Activity Score”；行业 body 字典也为该工具保存了相同英文标题。独立英文工具字典提供了正确译文，运行时可能覆盖，仍需实测不同语言及无脚本抓取结果。错误的初始正文或元信息会让英文读者及搜索引擎误认工具用途。

## 解决方案

核对该工具的 body 数据源、预渲染标题及相关 SEO 元信息，统一为 Birmingham Vasculitis Activity Score 的准确名称；核验构建后 HTML 和英文运行态，避免与白塞病活动度工具混淆。

## 受影响的工具路径

- `tools/rheumatology/bvas.html`

## 修复记录（2026-12-03）

### 原问题
bvas.html 简体标题为血管炎 BVAS 评分，预渲染英文却误作 “Behcet Disease Activity Score”；body 行业字典与 `meta desc-en` 同样保存了白塞病误译，英文读者与搜索引擎可能误认工具用途。

### 修复位点
- `tools/rheumatology/bvas.html`：h2 静态英文改为 “🛡️ BVAS Vasculitis Activity Score”，简介静态英文改为 Birmingham Vasculitis Activity Score v3 说明；`meta desc-en` 同步更正；
- 数据源 `i18n/tools/rheumatology-body.json` 的 `bvas` 块 title/intro/h1（含 en 子层）改为 BVAS 正确名称；
- `i18n/tools/_en_override.json` 的 `rheumatology/bvas` en/ed 由通用 “Bvas” 占位改为 BVAS 正确名称与描述。

### 验证证据
- 两份 JSON `JSON.parse` 校验通过；`python3 _build.py` 后 HTML 与 body 字典关键串存活（grep=2/4）；`node scripts/verify_rheumatology_calc.js bvas` → 通过；全量 53/53。

### 剩余限制
- 英文动态结果与 CSV 明细翻译、分级阈值的临床依据见同目录保留待裁断卡。

### 二次修复（2026-12-03）（遗留卡深挖 · 待裁断变体）

- **复核结论：已核。** 卡内「修复记录」所列机械守卫（无效态清空旧结果/旧图/旧标尺、历史快照字段与回填同步、预设状态复位、复制降级、转义/双语、输入范围与缺测当零守卫等）对照现源码在位；对应行业 verify 基线全绿。
- **本次处置：** 未改源码。临床阈值/量表分期/剂量、工程模型前提、专业标准口径与功能增量仍按原「待裁断」保留，未动。
- **依据：** 页面 `tools/rheumatology/bvas.html`；本卡留存的修复位点与验证证据。本次为静态对照，未逐条真机复现。
