# 跨批次回归修正：energy/stats-energy 用例口径与 __errHtml 守卫

> 独立 worktree `/Users/cgw/project/cgw/wt-verifyfix`，分支 `fix/verify-stats-cross`，基线 master@2685a3491d（general 第1批合并后）。
> 不属扫描卡，属合并期发现的跨批次回归，单独收口。

## 问题

1. `scripts/verify_general_calc.js` 里 `energy/stats-energy` 有一条 B 类自动补强用例（`items=1\n2\n3`、`series=1\n2\n3`），期望沿用旧口径「回显输入 + 请输入每行「名称,数值」」。energy 第1批（2026-12-01）给分项加了「名称,数值」严格校验后，裸数字行改为逐行点名报错，该用例失败（`general 391/392`）。这不是页面缺陷，而是旧用例未随口径更新。
2. `tools/energy/stats-energy.html` 的 `__errHtml(errors, label)` 对 `errors` 无兜底；verify harness 的兜底循环会无参调用页面函数，触发 `Cannot read properties of undefined (reading 'forEach')`，把噪声写进用例 `errs`，掩盖真实判定。

## 改法

- `scripts/verify_general_calc.js`：该用例期望改为新口径——`以下分项行格式不完整、含非数值或用量为负` / `历史均值： 2.00` / `下期预测用量： 4.00`；`ref` 写明口径变更依据与默认态不命中，保持判别力。
- `tools/energy/stats-energy.html`：`__errHtml` 的 `forEach` 改 `(errors||[]).forEach`，空参安全。

## 验证

- `node scripts/verify_general_calc.js` ⇒ **392/392**；`node scripts/verify_energy_calc.js` ⇒ **122/122**（两条互不影响）。
- `python3 _build.py` exit 0；`python3 _test_static.py` 4663 通过 / 0 失败 / 0 告警。
- 未跑全量 `run_gates.py`、未 push（按偏好等明确通知）。
## 修复记录（2026-12-01）

### 原问题
- 见上方「问题」「改法」「验证」小节；general 392/392、energy 122/122。

### 修复位点
（原卡未记录，待补）

### 验证证据
（原卡未记录，待补）

### 剩余限制
（原卡未记录，待补）
