# 第367批：训练负荷历史去重、训练计划导出标注与渗透压适用条件

## 复核卡

- `plan/复核失败/训练负荷自动计算重复写入历史.md`
- `plan/复核失败/训练计划-单次时间未按动作与组次估算.md`
- `plan/复核失败/质量摩尔浓度-渗透压公式混淆浓度基准.md`

## 训练负荷历史（sports/training-load）

- 负荷与恢复时间输入由 `oninput="calc()"` 改为 `onchange="calc()"`，连续键入不再把每个中间值写入历史。
- `saveHistory()` 增加连续去重：参数（负荷/恢复/适应系数）与结果（净体能/阶段）都相同时，只更新首条时间，不再新增记录；仍保留 5 条上限。
- 加载、恢复、重置仍走 `calc(false)`，不落盘。

## 训练计划导出（sports/training-planner）

- 导出首段由「单次时长(分钟)」改为「单次可用时间偏好(分钟)」/「Available session time (min, preference)」。
- 新增「单日估算耗时(分钟，含热身/放松)」行，直接使用 `p.estMin`，与页面结果区和超时提示口径一致，避免把用户偏好误读为计划实际耗时。

## 质量摩尔浓度渗透压说明（chemistry/molality）

- 深度解析明确：`b` 不能直接代入 `π=bRT`；先按实测密度换算体积浓度 `c≈bρ/(1+bM)`，再算 `π=cRT`。
- 补充适用条件：理想稀溶液、绝对温度 `T(K)`、`R=8.314 J/(mol·K)`、`ρ` 用 g/mL、`M` 用 g/mol；电解质按粒子数因子 `i` 修正为 `π=i·c·R·T`，高浓度需活度系数或实测渗透压。
- 中文源改 `i18n/tools/content_deepdive.json`，英文第三层字典同步新增映射；构建后页面已生效。

## 验证

- `node scripts/verify_sports_calc.js`：463/463（新增 `TLOADHIST`、`TPLANEXPORT`）。
- `node scripts/verify_chemistry_calc.js`：129/129（新增 `MOLALOSM`）。
- `python _build.py`：通过；`selfcheck_false_pass`：`all_default=34`，与基线一致。

## 收口

- 删除复核卡 3 张，`plan/复核失败/` 由 820 降至 **817**。
- 本批仅本地提交，未推送。
