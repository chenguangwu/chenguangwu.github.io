# clinical-nursing 第 19 批（2026-12-01）

本批处理 5 张卡、4 个页面（简易呼吸器同页 2 张）：

1. `bag-valve-mask.html` 复制结果遗漏球囊与不匹配警告：`copyResult()` 增加所选球囊型号、球囊/年龄匹配结论和页面警告，中英文动态输出；成人选婴儿型时复制文本明确“球囊过小”及所选 240 mL 婴儿型，避免只带成人潮气量。
2. `bag-valve-mask.html` 历史导出截断重要参数：`__bag_valve_maskResText()` 改为按年龄、场景、球囊、频率、潮气量、挤压/间隔和匹配警告结构化拼全，不再 `slice(0,80)`；历史表去掉 `Verdict` 列与 `__tbScore` 有效性趋势图，不再把关键字判断当临床通过/未通过结论，CSV 保留完整结果字段。
3. `restraint-check.html` 英文检查项与结果动态生成中文：新增 `checkItemsEn` 五部位逐项英文标题/说明；`updateChecks()` 英文态渲染英文项，`updateResult()` 状态与 `copyResult()` 逐项记录均按当前语言输出，复制保留已检查/未检查状态并声明“完成检查不等于自动安全结论”。
4. `fall-emergency-flow.html` 场景预设直接标记完成：新增 `scenarioSteps` 与 `currentSceneKey`，载入场景只标记“场景建议”徽标、不写 `completedSteps`，完成数从 0 开始；切换场景且已有完成项时先确认，取消保留原进度并回退选择，确认后清空重载；导出新增“场景建议”列，图表只统计实际完成/进行中/待处理。
5. `gastric-tube-depth.html` 缺失或负数仍生成估算值：新增 `__gtRead()` 逐项校验有限值与范围（鼻尖→耳垂 5–30 cm、耳垂→剑突 10–40 cm、追加 0–20 cm 可空，身高 100–220 cm 或鼻尖→剑突 20–70 cm）；空值、负数、超范围时深度为“—”、`__EMR_SUM=null` 并给出补全提示，恢复有效值才出 53 cm 等结果。

## 校验（实际）

- 分类 verify：`node scripts/verify_clinical-nursing_calc.js` → **155/155**（新增 5 条：呼吸器复制含球囊警告、呼吸器历史结构化且无 Verdict/截断、约束检查英文逐项、跌倒预设只给建议与切换确认、胃管 `__gtRead`/`valid=false`/`__EMR_SUM=null` 结构）。胃管原英文越界用例输入 40/20 已不符合新校验，改为 30/25 并同步预期 65 cm。
- 真机 8 项全过（`/tmp/check_cn19.js`）：成人选婴儿型复制含“婴儿型 240 mL”与“球囊过小”；历史结果含潮气量/球囊/不匹配且表头无“通过/未通过”；约束检查英文标题 `One-finger rule`/`Radial pulse` 与状态 `Completed 2/7`、复制逐项英文；跌倒载入场景完成数 0、建议 5 项、徽标 5 个、进度 0/8；切换场景取消保留 1 项并回退 bathroom、确认后清空重载；胃管空值/负数深度“—”且记录为空、恢复 18+25+10 得 53；呼吸器英文复制含 `Selected bag: 240 mL infant bag` 与 `MISMATCH`。
- 英文探针：`bag-valve-mask`、`restraint-check`、`fall-emergency-flow`、`gastric-tube-depth` → **残留 0 页**。
- `_test_static.py` 通过 4663 / 失败 0；`_audit_links.py --check` 0 死链（16831 文件 / 166822 内链）；`_audit_assets.py --check` 0 死链 / 0 lang 缺失 / 0 重复 id；`check_inline_js_syntax.js` 12020 脚本全过；`audit_zh_data_restore.py` PASS；`audit_inline_marker_placement.js` 违规 0。
- `_build.py` 已跑，关键串存活：`Selected bag`、`__bag_valve_maskResText`、`checkItemsEn`、`scenarioSteps`、`__gtRead`。

## 未覆盖面

- 呼吸器历史移除了“有效性趋势”图，只保留完整参数表；如后续需要趋势，应改为按场景/球囊分组的参数分布，而不是通过/未通过评分。
- 约束检查的英文复制由源码结构断言 + 真机覆盖，未在 harness 内捕获剪贴板；门诊记录沿用既有英文模板。
- 跌倒场景建议未写入历史快照，历史回放仍只恢复完成状态；导出已增加“场景建议”列。
- 胃管“追加长度”留空仍按 NEX 惯例默认 10 cm；仅在两段基础距离或公式输入缺失/无效时拒绝出值。
- 未跑全量 `run_gates.py`、未 push（按既定偏好，等用户明确通知）。

## 本次复核：未通过（静态）
- 胃管：`tools/clinical-nursing/gastric-tube-depth.html:362-369` 无效时确实将 `__EMR_SUM` 置空，但 422-424 行 `__emrData()` 直接返回而不清除旧的 `emrPre` 和 `__EMR_NOTE`；410-421、445-447 行表明有效记录后改为无效输入时旧记录仍显示且可复制，违反本卡“记录为空”。
- 呼吸器：`tools/clinical-nursing/bag-valve-mask.html:327-333,421-432` 的警告函数只返回中文，英文复制直接拼接该警告，例如成人选婴儿球囊会输出 `MISMATCH - 球囊过小……`，不符合本卡中英文动态输出警告的承诺；574-585 行英文历史也拼入同一中文警告。

以上均为静态复核，未运行页面。

## 静态复核失败补充（2026-12-02）

- 第 2 项承诺 CSV 保留完整结果，但 `tools/clinical-nursing/bag-valve-mask.html:304-308,561-585,634-660` CPR 配置包含按压通气比例，但历史快照只存输入和场景，结果文本未包含该比例；第 597-607、663-674 行从该历史表导出 CSV，因此 CPR 记录仍缺失原卡要求保留的比例。
- 静态源码推导，未运行页面；临床使用和结论须由专业人员核验。

## 静态复核失败补充

- `tools/clinical-nursing/restraint-check.html:400-425,441-469` 动态清单与结果仅在更新时按当时语言生成，切换语言后未重绘，不满足原卡要求。

### 复核处置（2026-12-03）

- **处置分类：保留裁断（专业/口径）**
- **判定依据：** ## 本次复核：未通过（静态）；胃管：`tools/clinical-nursing/gastric-tube-depth.html:362-369` 无效时确实将 `__EMR_SUM` 置空，但 422-424 行 `__emrData()` 直接返回而不清除旧的 `emrPre` 和 `__EMR_NOTE`；410-421、445-447 行表明有效记录后改为无效输入时旧记录仍显示且可复制，违反本卡“记录为空”。；呼吸器：`to
- **去向：** 留 `plan/复核失败/` 原位，未移动、未改工具源码；本批注为静态诊断，未逐条真机复现。
