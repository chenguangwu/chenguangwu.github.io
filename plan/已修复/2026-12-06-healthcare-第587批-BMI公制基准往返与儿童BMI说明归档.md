# 第587批：BMI 公英制往返保留公制基准 + 儿童 BMI 说明陈旧卡归档

## 原问题
1. `BMI-单位切换改变实际身高体重.md`：每次切换把换算值舍入到 1 位小数并覆盖输入，170 cm → 66.9 in → 169.9 cm，往返后原始身高改变。
2. `儿童BMI单项缺失仍输出评估.md`：卡面称 `bmi-2.html` 仍称浏览器会得到 NaN。

## 修复位点
- BMI：`tools/healthcare/bmi-calculator.html` 新增 `__bmiRememberUnits()`，在用户输入、初始化和预设选择时把当前值折算成公制 cm/kg 写入 `data-metric`；`onUnitChange()` 优先从该公制基准换算，英制显示保留 4 位小数、切回公制直接还原原 cm/kg，不再累计 1 位小数舍入。空值仍保持空白。
- 儿童 BMI：回读 `tools/healthcare/bmi-2.html:381`，正文已写「旧版直接调用该非标准 JS API 会得到 NaN；本页已在 Math.erf 缺失时自动补齐近似」，是历史说明而非当前行为断言，卡面反例已不存在。

## 验证证据
- `python3 _build.py` 通过；构建后 `grep` 确认 `__bmiRememberUnits` 的 4 处调用存活。
- `node scripts/verify_healthcare_calc.js`：153/153。
- 本批未跑全量门禁。

## 剩余限制
- BMI 只保留公制基准，未改腰围/目标体重的独立单位口径；儿童 BMI 说明仅归档，未重算参考模型。
