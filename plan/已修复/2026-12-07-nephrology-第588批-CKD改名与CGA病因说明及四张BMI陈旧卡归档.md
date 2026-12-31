# 第588批：CKD 更名并补齐 CGA 病因说明 + 四张 BMI 陈旧卡归档

## 原问题
1. `CKD分期-CGA说明缺少病因及诊断标志.md`：标题称 CGA 分期，但 FAQ 只解释 G/A，未说明 C 为病因，也未说明工具只提供 G/A 风险参考。
2. `BMI-扩展历史未记录单位性别且回填清除单选.md`、`BMI-临界值历史记录分类变化.md`、`BMI-历史列表只显示部分记录未说明.md`、`BMI-历史操作提示为空.md`：卡面称 BMI 扩展历史缺单位/性别、临界值按舍入值分类、列表截断无提示、操作提示为空。

## 修复位点
- CKD：`tools/nephrology/ckd-staging.html` 标题、OG/Twitter、面包屑、`h2 data-zh`、深度解析标题统一改为「慢性肾病 (CKD) G/A 分期与风险分层」；FAQ JSON-LD 与可见 FAQ 同步补充「C 为病因，由临床结合病史、尿检、影像确定，本工具不采集也不推断；只提供 G/A 类别与风险参考，不能据此确诊 CKD」。
- CKD 字典：`i18n/tools/nephrology.json`、`i18n/tools/nephrology-phrases.json`、`i18n/tools/en/nephrology/ckd-staging.json`、`js/tool-i18n-en.js`、`i18n/tools/content_deepdive.json` 同步新名称与英文名；英文第三层字典补 FAQ 译文。
- BMI 四张卡：回读 `tools/healthcare/bmi-calculator.html` 确认快照已存 `gender/unit` 并在回填时同步单选与标签（`:879-951`）；保存 `bmiRaw` 且历史按 `bmiRaw` 分类（`:699,732`）；列表超 20 条显示「仅显示最新 20 条，共 N 条」(`:741`)；保存/清空/空导出均有中英文 toast（`:708,845,852`）。四张卡反例均已不存在。

## 验证证据
- `python3 _build.py` 通过；构建后 `grep` 确认新标题 7 处存活。
- `node scripts/verify_nephrology_calc.js`：67/67。
- `node scripts/_en_i18n_probe.mjs --check nephrology`：22 页，残留 0 页。
- 本批未跑全量门禁。

## 剩余限制
- CKD 未新增病因记录字段，病因仍由临床判断；BMI 四卡仅源码回读归档，未逐条真机复现。
