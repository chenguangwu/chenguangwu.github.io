# 第391批：能斯特无效态差异清理、胶接诊断当前态导出、胶接成本派生量溢出

日期：2026-12-11　行业：chemistry / bonding

## 修复位点

- `tools/chemistry/nernst-equation.html`
  - `__neClearExtras()` 增加清空 `#nernst_equationDiff`，无效输入（空值、Q=0、T=0、n 非正整数）不再残留上次成功计算的差异区。
  - `calcTool()` 的空输入守卫分支先调用 `__neClearExtras()`，再输出提示；无效态同时清空数据表、图表与差异区。
  - 曲线 `__neSweep()` 已校验 Q>0、n 为正整数、T>0；包装函数在无效时显示提示，不重绘旧曲线。
- `tools/bonding/analysis-resolution.html`
  - 有效态导出改为由 `__analysis_resolutionSnap()` 的当前输入快照 + 当前结论即时生成隐藏表并导出 CSV，不再读取可能被 1 秒节流挡住的 `#analysis_resolutionTable` 历史表。
  - 导出失败与无有效结果均给出中英提示，临时节点在 `finally` 中移除。
- `tools/bonding/analysis-cost-4.html`
  - 在原有字段/中间结果有限性检查之外，新增派生量检查：相对基准节省百分比、有效工时变化百分比、有效工时绝对差任一非有限时，标记无效并清空最优结论，提示「数值溢出，未给出最优结论」。
  - 溢出时 `__costInvalid=true`、`__costCurrent=null`，复制入口沿用原有无效态拦截。

## 验证

- 新增用例：`NECLR`（能斯特差异区清理）、`COSTOVF`（极小基准 + 极大有效工时触发 -Infinity）、`AREXPCUR`（导出必须读当前快照、不读历史表）。
- `node scripts/verify_chemistry_calc.js` → 130/130
- `node scripts/verify_bonding_calc.js` → 24/24
- `python _build.py` 通过；`python scripts/_ux_baseline.py --gate` 8.68 → 8.68。

## 剩余限制

- 能斯特曲线为固定 Q 序列扫描，不覆盖任意 Q 输入；如需自定义扫描范围应另增输入。
- 胶接诊断导出列以输入 id 为表头，未做中文列名映射。
- 胶接成本未设业务上限，只拦双精度溢出；极端但有限的超大值仍会参与比较。
