# 竖曲线两端坡度相同时 K 值除零

## 问题

`grade-intersection-elev.html` 在辅助表计算 `K = L / (|g₂−g₁| × 100)`。当两端坡度相同且长度为正时，坡差为零，表格调用 `Infinity.toFixed(2)` 得到 `Infinity`；这是坡度没有变化的退化情况，不能作为普通的有限 K 值。该路径基于静态代码分析，页面实际显示待浏览器复核。

## 解决方案

显式识别零坡差，说明该段退化为等坡直线，K 值不适用或以约定方式表示无穷大；表格、图表和导出保持一致，并测试相同坡度、接近相同坡度和常规凸凹曲线。

## 受影响工具路径

- `tools/surveying/grade-intersection-elev.html`

## 修复记录（2026-12-02）

- **问题**：两端坡度相同时坡差为 0，辅助表 `K=L/(|g₂−g₁|×100)` 调用 `Infinity.toFixed(2)` 得到 `Infinity`，把退化直坡当成普通有限 K 值。
- **位点**：`tools/surveying/grade-intersection-elev.html` `__giExtras()` 辅助表 K 值行。
- **改动**：坡差 `|g₂−g₁|` 接近 0 时 K 值显示 `N/A（等坡直坡）`/`N/A (constant grade)`，不再输出 Infinity；常规凸凹曲线 K 值计算不变。
- **验证证据**：surveying verify 该 slug 既有 7 例全绿；内联脚本语法 ok。
- **剩余限制**：接近零坡差时的数值敏感性未单独建模，页面已在说明口径上标注。
