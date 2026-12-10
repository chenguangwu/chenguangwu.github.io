# woodworking / optics 第355批（2026-12-11）

## 主题：含水率 FSP 小数显示与光学清图回归补强

- `tools/woodworking/moisture-content.html`：结果摘要、英文摘要、明细表的 FSP 由 `toFixed(0)` 改为最多两位小数去尾零；输入 `30.5` 显示 `30.5`，与参与计算的 FSP 一致，不再出现“计算用 30.5、说明显示 31%”。
- `scripts/verify_woodworking_calc.js` 新增 `MCFSPD` 用例；全量 **58/58**。
- `scripts/verify_optics_calc.js` 的 `TLESWEEP` / `AGMSWEEP` / `SLFSWEEP` 由“仅检查 sweep 返回 null”加强为：先向图表容器写入旧 SVG、再设无效输入、调用真实 `__*Chart()`，断言容器已清空；`SLF` 同时断言两张图。全量 **107/107**。

## 删卡

- `2026-12-02-woodworking-第1批-螺丝长度口径-角度同源-榫头闭合-含水率FSP三态.md`
- `2026-12-05-optics-第353批-锁定薄透镜／角放大率／分离透镜无效输入清图.md`

`plan/复核失败/` 857 → 855。
