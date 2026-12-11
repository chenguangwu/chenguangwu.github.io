# 第393批：肥料表观回收率超100%与负差口径、群时延无效态清理

日期：2026-12-11　行业：agriculture / signal

## 修复位点

- `tools/agriculture/fertilizer-efficiency.html`
  - 删除「施肥区吸收低于对照区即停止」的早退，改为展示负差并标注「负差需核查」，说明可能来自土壤养分库消耗、取样误差或处理间差异，不据此判断肥料无效。
  - 超过 100% 不再写「数据异常 / 录入错误」，改为「超100%需核查」，提示土壤养分动员、取样或单位口径可能，要求结合试验数据复核。
  - 复制文本同步：>100% 与负差均附对应提示，不再与页面结论矛盾。
  - 新增 agriculture 用例：150% 与负差两条。
- `tools/signal/group-delay.html`
  - 新增 `__gdClear()`：同时清空 `#group_delayTable`、`#group_delayDiff` 并置 `window.__gdInvalid=true`。
  - 空输入守卫、`Δω≤0`、辅助函数无效分支统一调用 `__gdClear()`；有效计算后重置 `__gdInvalid=false`。
  - 导出入口在无效态直接返回，避免沿用旧表导出。
  - 新增 `GDCLR` 用例：`Δω=0` 后表与比较区为空、导出被禁用。

## 验证

- `node scripts/verify_agriculture_calc.js fertilizer-efficiency` → 8/8
- `node scripts/verify_signal_calc.js group-delay` → 2/2
- `python _build.py` 通过；`python scripts/_ux_baseline.py --gate` 8.68 → 8.68。

## 剩余限制

- 肥料回收率参考区间仍为页面既有 N/P/K 范围，未按作物、土壤与试验设计细分，需农学复核。
- 群时延仍只接受正角频率差；负频率差与相位展开的适用范围未在本批扩展。
