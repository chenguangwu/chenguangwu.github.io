# clinical-nursing 第 24 批（2026-12-01）

本批处理 5 张卡、4 个页面：

1. `cold-compress-timer.html` 历史回放与进行中计时冲突：回放前检测 `isRunning`，先 `stopTimer()`，恢复字段后 `resetTimer(); calc()` 按新方案重置剩余时间，并提示“已暂停原计时并按回放方案重新设定，请确认后点击开始冷敷重新计时”。
2. `gastric-tube-depth.html` 复制遗漏参数与警告：复制文本新增实际测量值/公式依据、`depthWarn` 原文（含 45–55 cm 范围提示）与置管后双人核对要求；无效输入仍阻止复制。
3. `ostomy-bag-timing.html` 历史导出截断与“通过”结论：去掉结果前 80 字截断，历史保存完整结果/预警/时间文本；移除“通过/未通过”列与 `__tbScore`/有效性趋势，CSV 随完整结果列导出。
4. `ostomy-bag-timing.html` 侵蚀/渗漏“立即更换”与未来倒计时冲突：`erosion`、`leak` 一律 `interval=0`，主结果为“立即”，倒计时只显示“立即更换”并说明不再给出未来倒计时/预计时间，复制与门诊记录均为“预计下次更换：立即更换”。
5. `cvc-maintenance.html` 负数/越界容积：复核现有守卫已覆盖空值、非有限数、导管容积 >0–20、附加量 0–20、管腔 1–4；无效清 `__EMR_SUM`、结果与病历，恢复有效值可重新计算。本批补 verify 回归，不改计算本体。

## 校验（实际）

- 分类 verify：**180/180**（新增 5 条：冷敷回放源码守卫、胃管复制参数/范围、造口立即口径、造口历史完整且无通过、CVC 负值/0/越界；同步调整 CVC 复制期望为“每管腔冲管量”）。
- 真机 **8/8**（`/tmp/check_cn24.js`）：冷敷启动/暂停与回放守卫；胃管有效复制含参数/范围/核对、无效阻止；造口侵蚀“立即”、无未来倒计时、复制立即；造口历史完整且无“通过/结论”；CVC 负值清记录、附加 0 合法、25 mL 越界清记录、恢复 5/0 可复制。
- 英文探针 4 页残留 0（`cold-compress-timer`、`gastric-tube-depth`、`ostomy-bag-timing`、`cvc-maintenance`）。
- `_test_static.py` 0 失败；死链 0（16831 文件/166822 内链）；资产 0/0/0；inline JS 全过；data-zh PASS；marker 违规 0。
- `_build.py` 重建后关键串存活：`var __wasRunning=isRunning`、`范围提示：`、`(baseStatus === 'erosion' || baseStatus === 'leak') ? 0`、`no future countdown or next-change estimate`、`return t;`。

## 未覆盖面

- 冷敷回放只验证源码守卫与启动/暂停，未在真机完整点选历史记录条目触发回调；回调逻辑已由源码断言覆盖。
- 胃管复制范围提示取当前 `depthWarn` 文本，若未来新增提示类型需同步复制测试。
- 造口“立即更换”采用页面既定专业口径（侵蚀/渗漏均立即），未再区分侵蚀程度；如机构有不同分级需另行确认。
- 造口历史表格仍为单列完整文本，未拆成独立字段列；CSV 完整但不便于结构化筛选。
- CVC 本批未改代码，仅补回归；临床边界（尤其 0 mL 附加量与透析导管）仍需按产品说明/医嘱核对。
- 未跑全量 `run_gates.py`、未 push。

## 复核失败（静态源码）

- 有效计算后将导管容积改为 -1 或 25，`tools/clinical-nursing/cvc-maintenance.html:340-352,412-420` 清空模型但不清护理摘要或复制缓存；提示称护理记录已清空，旧记录仍可见且可复制。临床范围须专业核验。
- 本次为静态复核，未运行项目代码或作验收结论。

## 补充复核发现（固定快照 e8a036e0）

- 造口侵蚀或渗漏的英文病历 `tools/clinical-nursing/ostomy-bag-timing.html:380-383,496-509` 将 `Now` 拼成 `Now days`，未统一立即更换口径；详见同目录原卡。临床处理口径需专业核验。
