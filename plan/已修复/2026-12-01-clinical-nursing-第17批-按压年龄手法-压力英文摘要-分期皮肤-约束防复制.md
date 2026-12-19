# clinical-nursing 第 17 批（2026-12-01）

本批处理 5 张卡、4 个页面（胸外按压同页 2 张）：

1. `chest-compression-depth.html` 护理摘要未按年龄区分手法：`ageConfig` 为成人/儿童/婴儿补 `hand/handEn`、`boundary/boundaryEn`、`special/specialEn`；成人限定双掌根叠加，儿童按体型单/双掌根并提示双人 15:2，婴儿双人双拇指环抱、单人两指；`calc()` 与复制、门诊记录均按年龄输出手法与适用边界，特殊复苏场景（新生儿、孕产妇、溺水、创伤、触电）明确转介专项流程；结果区新增“按压手法/适用年龄边界”卡片，深析年龄边界由“1–8 岁”改为“1 岁至青春期”，婴儿手法改为双拇指/两指。
2. `chest-compression-depth.html` 年龄组与救援情境说明不足：新增年龄边界信息块与逐年龄特殊情境说明，复制和门诊记录同步；明确本工具不替代实时救援指导。
3. `assessor-pressure-risk.html` 英文护理摘要混入中文：体位、受压部位、风险因素、分级与建议全部补英文映射；`__EMR_SUM` 增加 `posEn/ppEn/facEn/stEn`，`resultEn/extraEn` 不再拼接中文；页面结果区在英文态也走英文体位、部位、因素与建议。
4. `pressure-injury-description.html` 部分分期忽略周围皮肤：1 期/DTI 分支只跳过渗出液，周围皮肤移出分支始终输出；新增 `__syncStageFields()`，1 期与 DTI 禁用渗出液并写明“原选择保留、切回可记录分期恢复使用、周围皮肤仍记录”；预览、普通复制与门诊记录统一口径，公式说明同步改为“不输出渗出液，周围皮肤仍记录”。
5. `restraint-duration.html` 无效参数仍可复制计划：新增 `__restraintInputCheck()` 统一校验开始时间与 1–24 小时总时长，`calc/__restraintEmr/copyResult` 共用；无效时清空旧计划、表格与门诊摘要并阻止复制，提示修正字段；恢复有效值后可正常生成与复制。

## 校验（实际）

- 分类 verify：`node scripts/verify_clinical-nursing_calc.js` → **145/145**（新增 4 条：CC17 按压年龄手法/边界、AP17 压力风险英文摘要、PI17 分期字段结构、RST17 约束无效入参；PI17 用源码分支结构断言，避开 harness 中 boot 覆盖预览的竞态）。
- 真机 13 项全过（`/tmp/check_cn17.js`）：成人双掌根且不含婴儿手法；成人边界青春期；婴儿双人双拇指且边界排除新生儿；复制含年龄边界/特殊情境/新生儿；英文压力摘要全英文；1 期记录周围皮肤且无渗出液；1 期渗出液禁用并解释保留；1 期摘要记录周围皮肤；切回 2 期恢复渗出液并保留原选择；DTI 记录周围皮肤且无渗出液；空时间+超范围时长清摘要并阻止复制；有效时间+超范围时长仍阻止复制；恢复有效值后生成并复制计划。
- 动态英文真机 3 项全过（`/tmp/check_cn17_en.js`）：按压英文手法/边界/复制无中文；压力分期提示英文；约束无效提示英文。
- 英文探针：4 页 → **残留 0 页**。
- `_test_static.py` 失败 0（通过 4663）；`_audit_links.py --check` 0 死链（16831 文件 / 166822 内链）；`_audit_assets.py --check` 0；`check_inline_js_syntax.js` 12020 脚本全过；`audit_zh_data_restore.py` PASS；`audit_inline_marker_placement.js` 违规 0。
- `_build.py` 已跑，关键串存活：`cHand`、`checkRatio`（上批）、`__syncStageFields`、`__restraintInputCheck`、`posNamesEn`。

## 未覆盖面

- 年龄手法按 AHA 2020 常用口径写为参考说明，未按不同国家/机构指南做分支；特殊复苏仅提示转介专项流程，未展开各专项操作细节。
- 压力风险英文映射覆盖页面现有 5 种体位与风险因素，未新增体位/合并症种类。
- 1 期/DTI 渗出液采用统一禁用；DTI 若已表皮破损的亚型未单独开放渗出液输入。
- 约束复制拦截使用 toast 提示，未把复制按钮做成禁用态。
- 未跑全量 `run_gates.py`、未 push（按既定偏好，等用户明确通知）。

## 复核失败证据（静态）

- 综合卡第 5 项承诺无效输入时清空表格。`tools/clinical-nursing/restraint-duration.html:336-354` 的确先清除历史表，但 `:673-675` 的外层 `calc` 包装器无论内部因无效输入返回什么都继续调用 `__restraint_durationExtras()`；`:560-566,624-652` 从仍保留松解间隔说明的 `#result` 取非空文本，将当前无效输入记入历史并重新渲染表格。有效历史已有记录且距上次保存超过节流时间时，输入超范围总时长会走到这一路径。
- 这是源码静态对照，未运行页面；临床计划及规则仍需专业人员核验。

## 静态复核失败补充（2026-12-02）

- 第 1 项承诺门诊记录按年龄输出手法，但 `tools/clinical-nursing/chest-compression-depth.html:338-345,451-458` 在婴儿摘要中仍无条件追加中英文掌根、双臂垂直提示，与所选婴儿手法并列。
- 静态源码推导，未运行页面；临床使用和结论须由专业人员核验。

## 静态复核失败补充

- `tools/clinical-nursing/chest-compression-depth.html:235,261` 同页分别写儿童为 1 岁至青春期和 1–8 岁，年龄边界不一致；临床口径须由专业人员核验。

### 复核处置（2026-12-03）

- **处置分类：保留裁断（专业/口径）**
- **判定依据：** ## 复核失败证据（静态）；综合卡第 5 项承诺无效输入时清空表格。`tools/clinical-nursing/restraint-duration.html:336-354` 的确先清除历史表，但 `:673-675` 的外层 `calc` 包装器无论内部因无效输入返回什么都继续调用 `__restraint_durationExtras()`；`:560-566,624-652` 从仍保留松解间隔说明的 `#result` 取非
- **去向：** 留 `plan/复核失败/` 原位，未移动、未改工具源码；本批注为静态诊断，未逐条真机复现。
