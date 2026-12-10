# archaeology / chess / chemistry 第356批（2026-12-11）

## 主题：探方容差与桥牌英文结果、吉布斯陈旧卡

- `tools/archaeology/site-grid.html`：取整容差由 `8×EPS` 收到 `2×EPS`，覆盖模式 `max(1, ceil(q−tol))`、边界内 `max(0, floor(q+tol))`。`L=1e-16` 不再被吞成 0 方；`20.00000000000001` 覆盖取 3×3；`19.99999999999999` 边界内只取 1×1。
- `scripts/verify_archaeology_calc.js` 新增极小正商、整数上/下两侧三用例；全量 **47/47**。
- `tools/chess/bridge-scoring.html`：重构成局/宕墩两套独立分支，英文标点不再拼中文逗号、全角括号、全角冒号；完成分支保留 `+10 first trick`，失败分支输出 `Contract failed: 1 undertrick, -500 pts.`。另为预设回调加首次 `pointerdown/keydown` 门禁，避免脚本初始化自动套用默认预设覆盖用户输入。
- `scripts/verify_chess_calc.js` 保留 `BREN` 并新增 `BRENFAIL` 源码锁；全量 **18/18**。
- chemistry 第777批：`gibbs-free-energy.html` 深度算例已改为 `ΔH=+100 kJ/mol`，`T=2000 K` 时 `ΔG=0`、`298 K` 约 `+85.1 kJ/mol` 非自发，与公式自洽；整卡归档。

## 转待裁断

- cardiology 第796批：GRACE 两页肌酐控件 `min=0.1` 与计算接受 `>0` 的 0.01–0.09 区间仍冲突；具体下限属临床检验范围，需专科确认后统一控件、校验与提示，转 `plan/待裁断/` 并登记。

## 删卡

- `2026-12-06-archaeology-第490批-探方取整容差改按商量级取机器精度.md`
- `2026-12-06-chess-第526批-桥牌围棋英文结果与三卡复核归档.md`
- `2026-12-06-chemistry-第777批-吉布斯算例符号修正.md`

`plan/复核失败/` 855 → 851；`plan/待裁断/` 96 → 96。
