# 攻防统计：英文 Fail 示例仍被跳过且支持范围提示错误

## 受影响工具

- `tools/sports/analysis-19.html`
- `i18n/tools/en/sports/analysis-19.json`

## 复核结果

解析器已支持 Attack、Defense、Success、Failure 及中英文混合和大小写变体，但英文词典的输入说明使用 `success/fail`，多行示例也使用 `2,Attack,Fail`。源码中失败枚举含 `failure`，不含 `fail`，因此该示例行仍被跳过。此外结果说明写“类型仅接受「进攻/攻」「防守/防」”，与已支持的英文枚举不符。

用 Node 提取页面实际 `calc()` 并以 DOM 桩运行 `1,Attack,Success`、`2, defense, Failure`、`3,进攻,成功`，结果为 3 条有效、0 条跳过；源码枚举和字典对照确认 `Fail` 不被接受。未做浏览器或英文运行时验证。

## 建议修复方案

将 `fail` 纳入失败枚举，或统一修改英文提示和示例为受支持的 `failure`；同步修正结果区中英文支持范围说明。增加直接验证英文示例、大小写、空白与中英文混合的计算结果和跳过数的回归用例。
