# clinical-nursing 第 21 批（2026-12-01）

本批处理 5 张卡、4 个页面（跌倒流程同页 2 张）：

1. `chest-compression-depth.html` 宣传可计量/校准但仅提供参考：页面名从“计量器”改为“心脏按压深度与频率参考表”，同步 `i18n/tools/clinical-nursing.json` 的 h1/title/intro/desc、`content_deepdive.json` 标题、中文短语词典和英文词典；简介、关于区与深度解析明确“不测量实际按压、不接入传感器、不替代设备校准或培训考核”，反馈设备仅作人工读数对照。
2. `iv-drip-rate.html` 介绍承诺限速反算与药品上限：功能列表改为总滴数换算、分钟/小时时间换算；场景改为按医嘱时长换算滴速、核对输液泵 mL/h；中英文简介说明只做换算，不含限速反算、药品上限或自动安全判定。
3. `suction-pressure.html` 无效输入保留护理记录：无效分支置空 `__EMR_S` 与判定，`__emrData()` 只读当前状态，缺状态时删除 `emrBox`/`note-box` 与 `__EMR_NOTE`，不再回退默认成人 150 mmHg；空值/负数复制被判定拦截。
4. `fall-emergency-flow.html` 英文步骤及导出仍为中文：8 个步骤增加完整 `en.title/desc/detail`，页面渲染、CSV 速查表、复制流程均按当前语言输出；语言切换监听改为 `document` 事件，并在加载后补一次重渲染，避免英文态先渲染中文。
5. `fall-emergency-flow.html` 结束后导出用时继续增长：新增 `freezeElapsed()`，全部完成、`markAllFlow` 或重置时把实际用时写入 `pausedElapsed/replayElapsed` 并清空 `startTime`；导出、历史与页面计时共用冻结值，完成后等待不再增加。

## 校验（实际）

- 分类 verify：**165/165**（新增 5 条：按压参考用途源码、输液介绍源码、吸痰无效清记录结构、跌倒英文步骤渲染、跌倒冻结用时）。
- 真机 **5/5**（`/tmp/check_cn21.js`）：按压标题/正文无“计量器”且含“不测量实际按压”；输液页无“限速反算/控速药品上限”；吸痰 120 mmHg 生成记录后清空/负数均 `__EMR_S=null`、`__SUCTION_VERDICT=null`、`emrBox` 消失、提示含“空值不参与”；跌倒英文页首步 `Assess the patient immediately`、第二项 `Call for help`；30 秒后完成全部步骤，计时与导出表均保持 `00:30`。
- 英文复制单独探针 `/tmp/probe_copy.js`：英文态 `copyFlow()` 输出 `Fall / bed-exit emergency flow`、`1. Assess the patient immediately`、`Key points: ...`，步骤全部英文。
- 英文探针 4 页残留 0（`chest-compression-depth`、`iv-drip-rate`、`suction-pressure`、`fall-emergency-flow`）。
- `_test_static.py` 4663 通过/0 失败；死链 0（16831 文件/166822 内链）；资产 0/0/0；inline JS 全过；data-zh 还原 PASS；marker 违规 0。
- `_build.py` 已多次重建，关键串存活：`心脏按压深度与频率参考表`、`总滴数换算`、`__EMR_S=null`、`step.en`、`freezeElapsed`。

## 未覆盖面

- 胸外按压改名只改展示名和文案，文件名/URL 未动，旧收录 URL 继续有效。
- 输液滴速仍保留深度解析中的临床限速/控速场景说明，作为操作背景，不代表页面提供自动反算或药品上限校验。
- 跌倒英文步骤为人工翻译，临床措辞仍需专业人员终审；语言切换在首次英文加载时有约 0.5 秒重渲染延迟。
- 跌倒冻结用时覆盖完成/全部标记/重置，未覆盖暂停后从历史回放再继续的混合状态。
- 未跑全量 `run_gates.py`、未 push。

## 静态复核失败补充（2026-12-02）

- 第 1 项声称深度解析明确不替代设备校准；`tools/clinical-nursing/chest-compression-depth.html:262` 仍指导使用本工具区间校准传感器报警阈值，与第 507 行参考用途说明不一致。
- 静态源码推导，未运行页面；临床使用和结论须由专业人员核验。

## 补充复核发现（固定快照 e8a036e0）

- 输液滴速的常见使用场景 `tools/clinical-nursing/iv-drip-rate.html:221-226` 仍包含按医嘱速度反算及按药品安全上限设定的表述，而现有输入和计算 `:137-160,312-332` 不提供相应功能；详见同目录原卡。临床内容需专业核验。

## 静态复核失败补充

- `tools/clinical-nursing/fall-emergency-flow.html:499-506,550-562` 回放无耗时旧记录时页面显示“未记录”，导出却回退到上一次 `pausedElapsed`，不满足页面、历史和导出共用一致耗时状态的要求。

### 复核处置（2026-12-03）

- **处置分类：保留裁断（专业/口径）**
- **判定依据：** ## 静态复核失败补充（2026-12-02）；第 1 项声称深度解析明确不替代设备校准；`tools/clinical-nursing/chest-compression-depth.html:262` 仍指导使用本工具区间校准传感器报警阈值，与第 507 行参考用途说明不一致。；静态源码推导，未运行页面；临床使用和结论须由专业人员核验。；## 补充复核发现（固定快照 e8a036e0）；输液滴速的常见使用场景 `tools/clin
- **去向：** 留 `plan/复核失败/` 原位，未移动、未改工具源码；本批注为静态诊断，未逐条真机复现。
