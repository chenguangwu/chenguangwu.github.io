# science 第76批（2026-12-01）

本批 5 张卡：极昼极夜北半球预设、压力换算表压/绝压口径、矩阵幂大整数指数、欧姆定律微小电导与电荷、指数计算溢出/下溢与步骤一致性。

## 1. 极昼极夜北半球预设（`tools/science/polar-day-night.html`）

- 四个北半球预设按钮改为传半球：`setPreset(66.56,'N')`、`setPreset(70,'N')`、`setPreset(78.5,'N')`、`setPreset(90,'N')`。
- `setPreset(lat,hemisphere)` 写纬度取 `Math.abs(lat)`，存在半球参数时同步设置 `#hemisphere`，再 `calc()`。
- 南半球状态下点「70°N」会切回 N，结果按 70°N 计算，不再出现按钮写北半球、季节按南半球算的矛盾。

## 2. 压力换算表压/绝压（`tools/science/science-pressure-converter.html`）

- 在「全部转换结果」前新增 `formula-box`「⚖️ 压力基准：表压与绝压」。
- 明确所有单位换算只改变计量单位、保持输入基准，不会自动加上或减去大气压。
- 给出 `表压 = 绝压 − 参考大气压`；1 atm 下 `0 kPa 表压 = 101.325 kPa 绝压`；`−20 kPa 表压`表示低于当地气压 20 kPa 的真空。
- 做绝压/表压互换前必须确认参考大气压，避免把表压直接当绝压参与工程计算。

## 3. 矩阵幂大整数指数（`tools/science/matrix-calculator.html`）

- `matrixPower(a,power)` 改为 BigInt 折半幂：`let p=power<0n?-power:power; while(p>0n){ if(p&1n)…; base=mul; p>>=1n; }`，负指数在末尾求逆。
- `calculate()` 的幂次严格用 `/^[+-]?\d+$/` 校验并 `BigInt` 解析，绝对值上限 `1000000000000000000n`，超限提示；删除 `Number.isInteger` 路径。
- 以 `-I` 为底验证：奇数 `9007199254740993` 得 `-I`，偶数 `9007199254740992` 得 `I`；旧版 Number 会把奇数舍入成偶数而错得 `I`。

## 4. 欧姆定律微小电导与电荷（`tools/science/ohms-law-calculator.html`）

- 新增 `fmtConductance(g)`：`S / mS / μS / nS`，小于 `1 nS` 用科学计数。
- 新增 `fmtCharge(q)`：`C / mC / μC / nC`，小于 `1 nC` 用科学计数；`≥1 C` 保持两位小数，兼容既有输出精度。
- `#resG`、`#resQ`、结果详情、复制与导出一律走同一格式化；`lastResult` 增 `G_str`、`Q_str`，导出补「1 秒电荷量 Q」行。
- 1 MΩ 显示 `1.00 μS`，1 μA 对应 `1.00 μC`，不再显示 `0.00 mS` / `0.00 mC`。
- `switchTab(tab,btn)` 的 `btn` 改为可选（`if(btn)`），避免无按钮上下文的调用抛错。

## 5. 指数溢出/下溢与步骤一致（`tools/science/exp-calculator.html`）

- 新增 `fmtExp(v)`：`Infinity` 显示「溢出（超出约 1.8×10³⁰⁸ 的双精度上限）」、`−Infinity` 显示「负溢出」、`NaN` 显示「未定义（NaN）」。
- 新增 `exNeg=Math.exp(-x)`，`e^(-x)` 卡片与步骤统一用 `exp(-x)`；步骤由 `1/e^x` 改为 `exp(-x)`，与卡片一致。
- `eˣ / 10ˣ / 2ˣ / sinh / cosh` 卡片统一走 `fmtExp`。
- `x<-700` 且 `ex===0`、`x>700` 且 `exNeg===0` 时追加下溢提示：小于最小非零双精度数，显示为 0 但数学上仍为正。
- 验证：`x=710` 时 `e^(−710)=exp(−710)=4.476286e-309`，主结果同时标出 `e^710` 溢出；`x=800` 时 `e^(−800)=0` 并出现下溢提示。

## 验证

- `node scripts/verify_science_calc.js` → **504/504**（新增 6 条：极昼预设、压力口径源码、矩阵 BigInt、欧姆 μS/μC、指数 710 溢出、指数 800 下溢）。
- 真机 Puppeteer `/tmp/check_batch76.js` → **5/5**。
- `python3 _test_static.py` → 4643 文件 / 4663 通过 / 0 失败 / 0 告警。
- `node scripts/check_inline_js_syntax.js` → 12020 段，全部通过。
- `python3 _audit_links.py --check` → 16831 文件 / 166822 内链，0 死链。
- `python3 _audit_assets.py --check` → 0 死链 / 0 lang 缺失 / 0 重复 id。
- `python3 scripts/audit_zh_data_restore.py` → PASS。
- `node scripts/audit_inline_marker_placement.js` → 0 页违规。
- `env -u NODE_OPTIONS node scripts/_en_i18n_probe.mjs --check science/{polar-day-night,science-pressure-converter,matrix-calculator,ohms-law-calculator,exp-calculator}` → 5 页 0 残留；补 `i18n/tools/en/science/science-pressure-converter.json` 的「⚖️ 压力基准：表压与绝压」英文键。

## 归档

5 张卡已移入 `plan/已修复/`：`极昼极夜北半球预设未切换半球.md`、`压力换算缺少表压与绝压口径说明.md`、`矩阵幂大整数指数精度丢失.md`、`欧姆定律微小电导和电荷显示为零.md`、`指数计算溢出下溢与步骤不一致.md`。

<!-- 格式待核：纯问题/复核卡，无修复记录，处置状态待核定，未拆四节 -->

## 再次复核（静态证据）

`tools/science/exp-calculator.html:236-240,277-284` 先计算 exp(710) 再除以 2，导致 sinh(710) 与 cosh(710) 均显示超出双精度上限；两者数学值约 1.117×10³⁰⁸，仍在双精度有限范围内。与原卡要求检查 ±710 的双曲函数精度、区分真实溢出的要求不符。未运行页面。
