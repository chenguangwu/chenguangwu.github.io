# 第418批：结构三页导出快照失效与混合尺度线性方程验证

日期：2026-12-11　行业：structural、science

## 修复位点

- `tools/structural/angle-of-twist.html`
  - 新增全局 `__atRaw`；有效计算后保存 `window.__atSnap`（T/L/G/d 原始输入）。
  - `calcTool()` 入口清空 `angle_of_twistTable`，无效分支不再残留旧明细。
  - 导出前比对当前输入与快照，任一字段改动但未重算即拒绝导出旧表。
- `tools/structural/section-modulus-circle.html`
  - 新增全局 `__smcRaw`；有效计算后保存 `window.__smcSnap={d}`；入口清空辅助表。
  - 导出前校验直径未变，改为 0/负值/清空后直接导出被拦截。
- `tools/structural/deflection-cantilever-point.html`
  - 新增全局 `__dcpRaw`；有效计算后保存 `window.__dcpSnap`（F/L/E/d）；入口清空辅助表。
  - 导出前比对四项输入，避免旧明细冒充当前结果。
- `tools/science/xianxingfangchengzuqiujie-2yuan-3yuan.html`
  - 复核现有列尺度主元 + 始终消元实现；混合尺度 `A=[[1e13,1],[1,1]]`、`b=[1e13+1,2]` 已返回 x=1、y=1，并给出代入残差校验。本批未再改源码。

## 验证

- `node scripts/verify_structural_calc.js angle-of-twist` → 4/4（新增改输入不重算导出拦截）。
- `node scripts/verify_structural_calc.js section-modulus-circle` → 4/4（新增直径改 0 后导出拦截且辅助表清空）。
- `node scripts/verify_structural_calc.js deflection-cantilever-point` → 7/7（新增清空直径后导出拦截）。
- `node scripts/verify_science_calc.js xianxingfangchengzuqiujie-2yuan-3yuan` → 5/5（新增混合尺度解 x=y=1）。

## 剩余限制

- 导出为浏览器本地 CSV，未做真实文件逐字节校验。
- 线性方程仍以双精度浮点运算，极端病态矩阵只给“接近奇异”提示，不做高精度有理数求解。
