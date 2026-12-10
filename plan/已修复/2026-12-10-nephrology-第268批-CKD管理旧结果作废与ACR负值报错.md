# 2026-12-10 nephrology 第268批：CKD 管理旧结果作废与 ACR 负值报错

- 批次：第268批（`plan/复核失败/` 清理）
- 页面：`tools/nephrology/manager-1.html`
- 脚本：`scripts/apply_ckd_batch268.py`（幂等，标记 `CKD-B268`）
- 前置批次：`ce497f80`（第267批 尿电解质）

## 修复内容（2 卡）

1. **计算校验失败保留旧结果 / 编辑后仍显示上一位患者**
   - 新增 `__ckdStale` 与 `__ckdMarkStale()`；对 `patientAge/patientSex/scr/scrUnit/scys/acr/acrUnit` 绑定 `input`/`change`，任一变化即清空 `resultArea` 与图表并置脏。
   - 单位换算遇空值此前直接 `return`，现先标脏再返回（切单位即视为输入变化）。
   - `calculate()` 成功后清除脏标记；`__ckdExport()` 在「脏」或结果区为空时提示「请先重新计算后再导出」，不再导出旧结果。

2. **ACR 负值被当作未检测**
   - 留空仍按「未检测」；新增 `acrRaw` 判定：非空但非有限数或为负时，清空派生结果并提示「ACR 须填写 0 或正数（未检测请留空）」，不再静默落入未检测分支（也不再把负值乘 8.84 后进入分级）。

## 转待裁断（3 卡）

- `CKD管理-联合公式系数与宣称版本不一致`：联合公式 0.996/0.932 与所称 NIDDK 2021 不符，方程版本与常量待专业核定。
- `CKD管理-英文动态分期和患者记录残留中文`：动态结果/患者记录/CSV 英文资源需在临床文案定稿后统一补齐。
- `CKD管理-G5单凭数值直接要求启动透析`：G5 直接给「启动肾脏替代治疗」应改为临床综合评估。
- 已登记 `plan/待裁断清单.md`（2026-12-10 第268批）。

## 验证

- `node scripts/verify_nephrology_calc.js` → **81/81**（新增 2 条：算完改肌酐后结果区清空 + 监听代码在位；ACR 负值提示并停止计算）；
- harness 注意：该页 stub 下 `innerHTML` 不写回 `textContent`，断言改用 `innerHTML`；`dispatchEvent('input')` 在桩内不可靠，改为「直接调用 `__ckdMarkStale()` + 源码哨兵（`__ckdMarkStale`/`__ckdBindStale`/`__ckdStale`）」；
- `node scripts/selfcheck_false_pass.js scripts/verify_nephrology_calc.js --exec` → `checked=81 risk=1`，无新增弱用例；
- `python _build.py` 已跑，补丁存活；
- 全量 `run_gates.py` 留待本轮批量收口统一跑。

## 状态

- 本地提交（未 push）。
