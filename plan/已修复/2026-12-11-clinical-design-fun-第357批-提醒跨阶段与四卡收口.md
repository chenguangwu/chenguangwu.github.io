# clinical-nursing / design / fun 第357批（2026-12-11）

## 主题：提醒计时跨阶段结算 + 四张陈旧卡收口

- `tools/clinical-nursing/reminder-time-1.html`：`onPhaseEnd(carrySec)` 接收后台跨阶段超时秒数并扣入休息时长（`remainSec=max(0,total−carry)`）；若 carry 已越过整个休息则继续结算到休息结束。`togglePause()` 在暂停前结算，若恰好跨过阶段终点则保留「冷敷完成」安全提示、不显示「已暂停」，新阶段保持运行。
- `scripts/verify_clinical-nursing_calc.js` 新增 `REMPAUSE` 真机桩用例：冷敷剩 10 秒、后台 30 秒后暂停 → 休息 `1800−20=1780` 秒，`paused=false`，提示含冷敷完成且不含已暂停；全量 **331/331**。

## 复核结论

- `2026-12-06-复核归档-桥牌围棋英文动态结果.md`：桥牌宕墩/成约分支已在第356批独立中英模板化，`BREN`/`BRENFAIL` 覆盖；整卡归档。
- design 第499批：`favicon-generator.html` 的复制路径已用 `fvCopySeq` 代次和 `alive()` 同时校验颜色有效，迟到成功/失败/legacyCopy 均先判代次；旧图不会写回剪贴板或回退框。整卡归档。
- fun 第645批：`number-guess.html` 包装器先存 `wasWon`，获胜后不再调用 extras；粒子页暂停态在 `drawParticles()` 后同步 `canvasInfo` 数量与「已暂停」。整卡归档。
- clinical-nursing 第812批：跨阶段丢秒与完成提示被覆盖由本批修复；整卡归档。

## 删卡

- `2026-12-06-复核归档-桥牌围棋英文动态结果.md`
- `2026-12-06-clinical-nursing-第812批-提醒暂停结算后台节流归档.md`
- `2026-12-06-design-第499批-favicon 颜色失效时清除旧 Data URL 回退.md`
- `2026-12-06-fun-第645批-猜数字获胜锁定与粒子暂停计数.md`

`plan/复核失败/` 851 → 847。
