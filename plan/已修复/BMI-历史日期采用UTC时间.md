# BMI：历史日期使用 UTC 而时间使用本地时区

受影响工具：`tools/healthcare/bmi-calculator.html`

## 问题描述
保存记录时日期通过 `toISOString()` 取 UTC 日期，时间却通过 `toTimeString()` 取本地时间。在 UTC+8 的本地凌晨，记录可能显示前一天日期搭配当天时间，影响历史趋势的理解和对账。

## 解决方案
从同一时区生成日期与时间，或保存完整时间戳并按用户本地时区格式化；兼容已有记录，并验证本地午夜附近和不同时区。


## 修复记录（2026-12-02）

### 修复位点
- `bmi-calculator.html`：新增 `localDateStr(d)`/`localTimeStr(d)`，保存日期/时间不再混用 `toISOString()`(UTC) 与 `toTimeString()`(本地)。

### 验证证据
- `node scripts/verify_healthcare_calc.js` 全绿（151/151）；本批改动页面均经既有与更新用例覆盖。

### 剩余限制
- 见对应待裁断条目；医疗阈值、适用人群、剂量与公式依据均以专业核定为准。
