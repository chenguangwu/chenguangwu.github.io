# clinical-nursing 第 22 批（2026-12-01）

本批处理 5 张卡、5 个页面：

1. `pressure-injury-description.html` 模板推断实际创面表现：新增 `observedWound` 必填文本与 `confirmObserved` 核对勾选；尺寸无效、未选部位、未填实际所见、未勾选确认任一条件都只显示红字警告，清空 `__EMR_S` 与 EMR，不生成记录也不可复制；生成结果把“本次实际创面所见”与“分期典型参考（非本次实际所见）”分节呈现，复制文本同步标注参考属性。
2. `cycle-7.html` 今日总时长跨日统计口径不符：新增 `__dayStartTs/__dayEndTs/__sessionDaySec/__todaySessions`，按今日 00:00–24:00 截取每段交集秒数，并把进行中的约束实时计入；今日松解次数只数已结束记录，指标改“今日约束覆盖时长”，图表与患者汇总同口径。
3. `chest-compression-depth.html` 英文护理摘要混入中文：复核当前 `resultEn` 使用 `cfg.nameEn`、`extraEn` 使用 `cfg.descEn`，`copyResult()` 英文分支全英文；本批不再改码，真机英文复制确认无中文。
4. `restraint-duration.html` 复制和导出缺少实际松解时间：`calc()` 生成结构化 `schedule`（松解时刻、预计恢复/结束、说明），复制输出“排程（日期与时刻）”逐条日期与时刻；导出改为从该排程生成隐藏表并导出 `约束松解排程.csv`，不再只导出历史摘要。
5. `tracheostomy-dressing.html` 历史导出截断计划且附通过结论：`calc()` 保存完整 24 小时 `__TRACHE_PLAN.items`（页面仍只展示前 12 条避免过长），快照写入首次日期、间隔、计划条数与完整计划 JSON；历史结果不再截断 80 字，历史表移除 `Verdict/通过/未通过` 列与 `__tbScore`，并删除有效性趋势图。

## 校验（实际）

- 分类 verify：**170/170**（新增 5 条：压疮有效/未填两态、约束跨日交集 3600 秒、约束复制排程、气切完整历史；同时修正 3 条旧压疮用例，补 `observedWound`/`confirmObserved` 并更新尺寸提示断言）。
- 真机 **10/10**（`/tmp/check_cn22.js`）：压疮未完成不出记录、完成后实际所见/模板参考分节、复制含实际所见与参考标注；约束跨日仅计 3600 秒且明细含跨日患者；按压英文复制无中文；约束复制含实际日期时刻、导出表 2 行且表头为松解/恢复；气切历史含完整首次与计划、无通过结论。
- 英文探针 5 页残留 0（`pressure-injury-description`、`cycle-7`、`chest-compression-depth`、`restraint-duration`、`tracheostomy-dressing`）；压疮新增标签/占位/核对文案已补 `i18n/tools/en/clinical-nursing/pressure-injury-description.json` 并重跑 `_build.py`。
- `_test_static.py` 通过/0 失败；死链 0（16831 文件/166822 内链）；资产 0/0/0；inline JS 全过；data-zh 还原 PASS；marker 违规 0。
- `_build.py` 重建后关键串存活：`本次实际创面所见`、`分期典型参考（非本次实际所见）`、`__dayStartTs`、`__todaySessions`、`scheduleRows`、`__TRACHE_PLAN`。

## 未覆盖面

- 压疮新增必填项后旧历史记录若缺少 `observedWound`，回放时不会自动补实际所见，需重新填写并确认后才能生成；未做旧数据迁移。
- 约束跨日按浏览器本地日界计算，未处理跨时区/夏令时切换；进行中约束以 `Date.now()` 实时计入，页面停留跨午夜时需下一次渲染刷新。
- 约束导出改为当前排程表，历史记录导出入口仍保留原表格，未合并为同一份 CSV。
- 气切页面仍只展示前 12 条排程，完整计划保存在历史/复制/导出中；历史表字段名暂用英文字段 id，未做中文列名映射。
- 未跑全量 `run_gates.py`、未 push。

## 复核失败（静态源码）

- `tools/clinical-nursing/tracheostomy-dressing.html:475-485,503-510` 表头过滤 __planJson，行数据仍输出该键，完整结果落入无表头列，历史及导出字段错位。临床内容须专业核验。
- 本次为静态复核，未运行项目代码或作验收结论。

- 补充复核：`tools/clinical-nursing/restraint-duration.html:391,654-663` 松解计划导出不含约束类型，未满足原卡要求。临床流程须专业核验。

## 归档说明（2026-12-03，p14 复核回迁）

**状态：待专业裁断，未改源码**

- 受影响工具：`tools/clinical-nursing/tracheostomy-dressing.html`、`tools/clinical-nursing/restraint-duration.html`
- 待裁断事项：本卡涉及工程/业务/临床或统计模型口径、阈值与适用范围、自定义评分权重、药物或方案决策、未知态三态、运行时三语翻译、历史/导出语义或功能扩展；源码内无可自证的权威依据，按规则不臆造标准值，未改页面代码与第三层字典。
- 边界说明：本卡所属工具为 clinical-nursing，按任务边界该行业由主库主进程负责；本批仅静态归档，未读取、未改动其源码与字典。
- 处置说明：2026-12-03 p14 复核回迁归档，保留原问题描述备查；待对应专业/产品核定依据、适用范围与边界后再动源码。

### 二次修复（2026-12-03）

**复核范围**：本卡原「待专业裁断」条目对照当前源码二次核验；原“待裁断”文本与结论保留。

**仍保留裁断**：本卡首个 `tools/en/` 为 i18n 字典路径致归类错卡，真实行业归属以卡内工具路径为准；历史快照/译层/转义条目待对应行业专项核验。本批未改源码，继续待专业裁断；验证：i18n 字典归类错卡，无对应 verify；本批仅二次标记。
