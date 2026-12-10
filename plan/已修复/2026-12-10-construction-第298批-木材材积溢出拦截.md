# 2026-12-10 第298批 construction：木材材积溢出拦截

## 卡片
- `plan/复核失败/木材材积数量截断与旧结果.md`
- `plan/复核失败/木材材积无效输入后复制旧结果.md`

## 问题
两页对尺寸的有限正数做了校验，但相乘/乘方后的材积本身仍可能溢出为 `Infinity`；原代码先把结果写入 `lastResultText` / `lastResult` 再渲染，渲染阶段才把 `Infinity` 换成提示，复制按钮仍能导出无效文本。

## 修复
- `tools/construction/timber-volume.html`：`calcLog()` 在算出 `vol/totalVol/avgD` 后、写 `lastResultText` 之前校验三者 `isFinite`；`calcBoard()` 同位置校验 `vol/totalVol`。不通过时清空 `lastResultText`、结果区提示「计算结果超出可表示范围或含无效值，请减小尺寸/数量后重算」并 return。
- `tools/construction/calc-5.html`：`calc()` 在算出 `unitV/totalV` 后、写 `lastResult` 之前校验有限性，不通过清空 `lastResult` 并提示，复制不再输出 `Infinity`。
- 新增用例：`TIMOVF`（原木/板方材各 1e200 溢出后 `lastResultText` 为空且提示命中）、`C5OVF`（切板方材模式 1e200 溢出后 `lastResult` 为空且提示命中）。

## 验证
- `node --check scripts/verify_construction_calc.js` 通过。
- `node scripts/verify_construction_calc.js` **86/86**（原基线 84，新增 2 条）。
- `python _build.py` 已重建，改动存活。

## 剩余（移入待裁断）
原木长度公式适用范围需木材计量专业核定，见 `plan/待裁断/木材材积-原木长度公式适用范围-剩余-2026-12-10.md`。
