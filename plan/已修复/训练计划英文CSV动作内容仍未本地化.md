# 训练计划英文 CSV 动作内容仍未本地化

- `tools/sports/training-planner.html:611-639` 已逐动作导出计划，表头、水平和目标支持英文；但部位、每日重点、动作名称与组次直接取生成计划中的原值，没有按语言转换。原修复记录也明确这些内容仍未翻译。
- 建议按稳定动作标识提供中英文内容映射，并核验日期、部位、重点、动作和组次；训练适用条件与目标口径须专业确认。
- 本次静态审查，未下载或验证语言切换。


## 修复记录

- 第198批（2026-12-10）：`tools/sports/training-planner.html` 为 29 个动作补充稳定 `id` 与 `nameEn`，生成计划时把 `nameEn` 带入 `exList`；CSV 导出按当前语言取动作名，并为训练部位（full/upper/lower/core/push/pull）与全部 29 个每日重点补充中英文映射。
- 组次规格新增英文转换：`4×12/腿` → `4×12 / leg`，`4×12/侧` → `4×12 / side`；表头、水平、目标、日期、重点、动作、组次全部随语言输出，中文态仍按原值/中文部位导出。
- 验证：英文态高级全身 4 天计划导出中检查 `Full body`、`Chest + triceps`、`Barbell bench press`、`/ leg`，且整表无 CJK；`node scripts/verify_sports_calc.js training-planner` 7/7 通过。动作中文名与英文译名、训练适用条件与目标口径仍建议专业复核。
