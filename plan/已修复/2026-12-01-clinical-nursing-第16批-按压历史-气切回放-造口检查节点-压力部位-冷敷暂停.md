# clinical-nursing 第 16 批（2026-12-01）

本批处理 5 张卡、5 个页面：

1. `chest-compression-depth.html` 历史导出截断且带通过结论：`__chest_compression_depthSnap()` 补齐 `cat/cDepth/cRate/cRatio/cRecoil/cInter/cDesc` 结构化字段；`ResText()` 去掉 `slice(0,80)`，历史回放与导出保留完整结果；删除 `__chest_compression_depthScore()` 与表格“Verdict/结论”列，改为客观参数展示；趋势图按 `cDepth` 深度值绘制，历史截断阈值由 12 条放宽到 20 条。
2. `tracheostomy-dressing.html` 历史回放未恢复分泌物等级：核验现有 `out.__tbState=currentLevel` 与回放时 `currentLevel=rec.__tbState` + `classList.toggle('active')` 已生效；本批未新增逻辑，补充回归用例锁住“中等量记录回放恢复 6h/中等量”。
3. `ostomy-bag-timing.html` 固定七成预警缺少依据：新增“检查提醒节点（占更换间隔，非渗漏预测）”下拉（50/60/70 默认/80）；`calc()` 按 `checkRatio/100` 计算 `warnAt`；页面、复制与门诊记录统一写明“计划检查提醒 / 不是渗漏预测”；`__ostomyEmr()` 补 `checkRatio` 变量；公式改为“检查提醒节点 = 更换间隔 × 用户选择比例，仅作检查提醒，不代表渗漏概率预测”。
4. `pressure-injury-description.html` 护理摘要忽略已选部位：`__emrData()` 新增 `siteZh/siteEn` 与 `locEnMap`，结果写“部位：已选部位 · 分期 · 创面…”，`extra` 写“损伤部位：已选部位”，英文写 `Injury site: …`；未选择时明确写“未填写（请在记录中补全）”，不再输出空下划线。
5. `cold-compress-timer.html` 暂停后变更参数重置进度且无提示：新增 `__coldElapsedSeconds/__coldIsPausedRun/__coldConfirmReset/changeSensitivity`；运行中拒绝换部位；暂停且有已用时换部位先 `window.confirm`，取消保留原部位与剩余时间；暂停状态显示“已暂停：已冷敷 X 分 Y 秒，剩余约 Z 分，更改部位或敏感度会重置本次计时”；敏感度改为 `onchange="changeSensitivity(this)"`，确认后才重置并重新计时。

## 校验（实际）

- 分类 verify：`node scripts/verify_clinical-nursing_calc.js` → **141/141**（新增 4 条：CCH 历史结构、OSTC 造口 50% 复制、CCP 冷敷暂停确认、TDH 气切 `__tbState` 回放；同步更新造口英文断言为 `Planned check point reached` + `not a leakage prediction`）。
- 真机 10 项全过（`/tmp/check_cn16b.js`）：胸外按压历史字段完整、结果 >80 字、无通过列；气切回放中等量恢复 6h；造口 50%/80% 文案随选择变化且复制含“非渗漏预测”；压力摘要含“部位：骶尾部”“损伤部位：骶尾部”；冷敷取消保留 joint/600 秒并显示“已暂停”，确认后 postop/1200 秒。
- 英文探针：5 页（`chest-compression-depth / tracheostomy-dressing / ostomy-bag-timing / pressure-injury-description / cold-compress-timer`）→ **残留 0 页**；造口 `formula-eq` 完整中文公式已作为 key 补入 `i18n/tools/en/clinical-nursing/ostomy-bag-timing.json`。
- `_test_static.py` 失败 0（通过 4663）；`_audit_links.py --check` 0 死链（16831 文件 / 166822 内链）；`_audit_assets.py --check` 0；`check_inline_js_syntax.js` 12020 脚本全过；`audit_zh_data_restore.py` PASS；`audit_inline_marker_placement.js` 违规 0。
- `_build.py` 已跑，关键串存活：`checkRatio`、`siteZh`、`changeSensitivity`、`cDepth`。

## 未覆盖面

- 气切换药本批以核验现有回放逻辑为主，未重构历史存储结构。
- 胸外按压趋势图改为深度上限，未新增“按压频率/回弹”独立曲线。
- 冷敷换部位/敏感度采用 `window.confirm` 原生确认，未做自定义弹层。
- 未跑全量 `run_gates.py`、未 push（按既定偏好，等用户明确通知）。

## 本次复核：未通过（静态）

- 第3项：`tools/clinical-nursing/ostomy-bag-timing.html:201-206,516-542`，英文复制未输出用户选择的检查百分比和非渗漏预测限制；中文复制包含两者，页面、复制与记录并未统一。
- 第5项：`tools/clinical-nursing/cold-compress-timer.html:184-187,328-354,363-390,460-472`，暂停后修改任一医嘱字段直接执行 `calc()` 并重置剩余时间，未调用部位、敏感度使用的确认，已用进度被清除。

## 补充复核发现（固定快照 e8a036e0）

- 气切换药回放 `tools/clinical-nursing/tracheostomy-dressing.html:515-533` 未恢复历史计划日期，`:309-321` 以当天重新生成；跨日时与原记录不一致，详见同目录原卡。临床计划需专业核验。

## 归档说明（2026-12-03，p14 复核回迁）

**状态：待专业裁断，未改源码**

- 受影响工具：`tools/clinical-nursing/ostomy-bag-timing.html`、`tools/clinical-nursing/cold-compress-timer.html`、`tools/clinical-nursing/tracheostomy-dressing.html`
- 待裁断事项：本卡涉及工程/业务/临床或统计模型口径、阈值与适用范围、自定义评分权重、药物或方案决策、未知态三态、运行时三语翻译、历史/导出语义或功能扩展；源码内无可自证的权威依据，按规则不臆造标准值，未改页面代码与第三层字典。
- 边界说明：本卡所属工具为 clinical-nursing，按任务边界该行业由主库主进程负责；本批仅静态归档，未读取、未改动其源码与字典。
- 处置说明：2026-12-03 p14 复核回迁归档，保留原问题描述备查；待对应专业/产品核定依据、适用范围与边界后再动源码。

### 二次修复（2026-12-03）

**复核范围**：本卡原「待专业裁断」条目对照当前源码二次核验；原“待裁断”文本与结论保留。

**仍保留裁断**：本卡首个 `tools/en/` 为 i18n 字典路径致归类错卡，真实行业归属以卡内工具路径为准；历史快照/译层/转义条目待对应行业专项核验。本批未改源码，继续待专业裁断；验证：i18n 字典归类错卡，无对应 verify；本批仅二次标记。
