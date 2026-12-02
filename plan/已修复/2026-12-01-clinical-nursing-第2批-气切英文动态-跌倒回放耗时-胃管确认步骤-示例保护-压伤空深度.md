# clinical-nursing 第2批修复记录（2026-12-01）

## 本批范围

按 `plan/clinical-nursing` 目录 `ls` 顺序取前 5 张卡，涉及 5 个页面：

1. `tracheostomy-dressing.html` — 气切换药英文动态计划与复制仍为中文
2. `fall-emergency-flow.html` — 跌倒流程演练历史回放未恢复计时状态
3. `gastric-tube-depth.html` — 胃管深度护理记录的确认方法需专业核验
4. `cycle-7.html` — 约束松解周期示例自动创建真实计时记录
5. `pressure-injury-description.html` — 压力性损伤记录回放空深度可能保留当前值

## 修复内容

### 1. 气切换药：动态计划与复制双语

- `levels` 每个分级补 `nameEn` / `descEn`，`calc()` 按 `__emrEn()` 输出英文分级描述、排班文案与无效时间提示。
- `copyResult()` 按语言生成完整摘要：英文输出 `Tracheostomy dressing plan / Secretion / Dressing interval / First dressing / Generated`，并附「按本院规范核对、红肿或脓性提前更换」限定；中文同步补同样限定。
- 未改动任何换药间隔阈值，仅补语言分支与安全限定。

### 2. 跌倒演练：历史回放恢复耗时并隔离当前会话

- 历史记录新增 `elapsed` 秒数；旧记录无该字段。
- 回放时先 `stopTimer()`、清空 `startTime`，再恢复记录步骤；有耗时显示 `mm:ss`，旧记录明确显示「未记录 / Not recorded」，不借用当前计时。
- 新增 `replayElapsed` 供 CSV 导出使用，避免导出混用当前 `startTime`；`resetSim()` 同时清空回放耗时与计时。
- `renderSteps` 的完成步骤与进度不受影响。

### 3. 胃管深度：区分「深度估算」与「位置确认」，记录实际步骤

- 页面验证说明、FAQ、护理要点统一改为：位置确认按本院现行规范执行；pH、影像等方法可靠性不同，听诊气过水声不能单独作为确认依据，未实际执行的方法不得写入记录。
- 新增可选输入「实际执行的位置确认步骤（按本院规范）」；护理记录写明实际步骤，空值时明确输出「未记录实际确认步骤（不得视为已确认）」。
- 床旁 NEX / 身高公式的 EMR 提示不再把多种方法并列成等价确认，改为「预计深度不能作为确认依据」。
- 不改动深度公式与成人 45–55 cm 参考区间。

### 4. 约束松解周期：示例只填表单，不创建真实记录

- 预设按钮回调改为 `loadSampleRestraint()`：仅填入患者示例、合法完整 `datetime-local`（当天 09:00）与备注，提示「核对后自行点击开始约束，不会自动创建记录」。
- 已有进行中约束或表单已有输入时，示例不覆盖，给出中英提示。
- 避免原先 `09:00` 被浏览器清空后按当前时间建记录、以及覆盖用户输入的问题。

### 5. 压力性损伤：空深度完整快照与回放

- `__pressure_injury_descriptionSnap()` 不再丢弃空字符串，空深度、空字段均进入快照。
- 回放前先把表单恢复为记录态：记录中不存在的字段清空（复选框取消），避免沿用当前深度。
- 新记录写 `__full=1`；旧稀疏记录回放时显示「旧记录未保存完整字段：未出现的字段已清空，表示未记录，不代表原始值为 0」。
- 不改动分期标准、尺寸校验与描述模板。

## 验证

- `node scripts/verify_clinical-nursing_calc.js`：**76/76**（新增 5 条：气切英文动态、跌倒回放耗时、胃管确认步骤、胃管空确认、压伤空深度回放）
- 真机 Puppeteer `/tmp/check_cn2.js`：**12/12**（中英气切计划与复制、跌倒新/旧记录回放、胃管记录与英文标签、压伤空深度与旧记录提示、约束示例不建记录且不覆盖输入）
- `python3 _test_static.py`：4663 通过 / 0 失败 / 0 告警
- `node scripts/check_inline_js_syntax.js`：全部正确
- `python3 _audit_links.py --check`：16831 文件 / 166822 内链 / 0 死链
- `python3 _audit_assets.py --check`：0 资产死链 / 0 lang 缺失 / 0 重复 id
- `python3 scripts/audit_zh_data_restore.py`：PASS
- `node scripts/audit_inline_marker_placement.js`：所有加固标记在整块替换区之外
- 英文探针 5 页：各 0 残留（胃管新增 label/placeholder/说明已补 `i18n/tools/en/clinical-nursing/gastric-tube-depth.json`）
- 构建：`python3 _build.py` 完成；手改函数与文案二次 `grep` 复核存活

## 备注

- 本批仅本地提交，未执行全量 `run_gates.py`、未 push（按用户偏好等待明确通知）。
- 胃管确认方法只做措辞与记录字段调整，不替代本院规范，也未新增任何临床阈值建议。

## 复核补充证据

- `tools/clinical-nursing/fall-emergency-flow.html:499-506,552-563` 旧记录无耗时回放时没有清空 pausedElapsed，导出仍可能带入之前会话耗时；`tools/clinical-nursing/cycle-7.html:408-415` 仅检查患者和备注，已有开始时间会被示例覆盖；`tools/clinical-nursing/gastric-tube-depth.html:236,266,495` 部分护理说明仍将听气过水声列为位置验证方式，与不能单独确认的提示矛盾。临床结论须专业核验。

## 静态复核失败补充

- `tools/clinical-nursing/tracheostomy-dressing.html:293-319` 动态计划仅在计算时按当时语言生成，语言切换后没有重算，未满足原卡重新渲染的要求。

## 归档说明（2026-12-03，p14 复核回迁）

**状态：待专业裁断，未改源码**

- 受影响工具：`tools/clinical-nursing/fall-emergency-flow.html`、`tools/clinical-nursing/cycle-7.html`、`tools/clinical-nursing/gastric-tube-depth.html`、`tools/clinical-nursing/tracheostomy-dressing.html`
- 待裁断事项：本卡涉及工程/业务/临床或统计模型口径、阈值与适用范围、自定义评分权重、药物或方案决策、未知态三态、运行时三语翻译、历史/导出语义或功能扩展；源码内无可自证的权威依据，按规则不臆造标准值，未改页面代码与第三层字典。
- 边界说明：本卡所属工具为 clinical-nursing，按任务边界该行业由主库主进程负责；本批仅静态归档，未读取、未改动其源码与字典。
- 处置说明：2026-12-03 p14 复核回迁归档，保留原问题描述备查；待对应专业/产品核定依据、适用范围与边界后再动源码。

### 二次修复（2026-12-03）

**复核范围**：本卡原「待专业裁断」条目对照当前源码二次核验；原“待裁断”文本与结论保留。

**仍保留裁断**：本卡首个 `tools/en/` 为 i18n 字典路径致归类错卡，真实行业归属以卡内工具路径为准；历史快照/译层/转义条目待对应行业专项核验。本批未改源码，继续待专业裁断；验证：i18n 字典归类错卡，无对应 verify；本批仅二次标记。
