# clinical-nursing 第 26 批（2026-12-01）

本批处理 5 张卡、5 个页面：

1. `convert-flow-concentration.html` 空值/无效值仍可复制记录：所有无效分支清 `__EMR_SUM` 与 `__EMR_NOTE`、移除病历；`copyRes()` 在无有效结果时只提示、不复制警告文本；覆盖空值、`-1`、超范围与恢复有效。
2. `bag-valve-mask.html` 固定潮气量缺个体化依据：新增常驻提示，说明区间仅为年龄组起始参考，成人按理想体重 6–7 mL/kg、儿童 6–8 mL/kg、婴儿以胸廓抬起为度；本页未收集体重/顺应性/气道阻力，须由临床人员结合监测与机构规范个体化。
3. `suction-pressure.html` 英文病历状态仍中文：新增 `stEn`，英文 `resultEn` 改用英文状态（below/above/within the reference range），中文 `st` 仅用于中文病历；低/高/正常三态同源判定。
4. `cold-compress-timer.html` 后台/关闭页面提醒不可靠：使用说明新增浏览器节流/锁屏/关闭限制、回前台按结束时间戳结算、必须配合第二计时、浏览器通知需授权等三条中英说明。
5. `iv-drip-rate.html` 固定 20–30% 减速建议：删除未经核实的统一比例，改为按处方、药液要求与患者状况由临床人员个体化评估；中英文摘要同步，不再提供具体减速百分比。

## 校验（实际）

- 分类 verify：**190/190**（新增 5 条：无效流量清记录并禁复制、呼吸器体重说明、吸痰英文状态、冷敷提醒限制、输液删除固定减速）。
- 真机 **6/6**（`/tmp/check_cn26.js`）：换算 -1 无摘要/病历且复制被拦、恢复 2L 有效；呼吸器体重提示可见；吸痰 60 mmHg 英文病历为 below the reference range；冷敷说明含后台/关闭/第二计时/通知权限；输液病历无 20–30% 且含个体化评估。
- 英文探针 5 页残留 0（`convert-flow-concentration`、`bag-valve-mask`、`suction-pressure`、`cold-compress-timer`、`iv-drip-rate`）。
- `_test_static.py` 0 失败；死链 0（16831 文件/166822 内链）；资产 0/0/0；inline JS 12020 段全过；data-zh PASS；marker 违规 0。
- `_build.py` 重建后关键串存活：`当前没有有效结果`、`weightNote`、`stEn`、`Browser reminder limits`、`不提供统一减速比例`。

## 未覆盖面

- 换算页只覆盖 `f2o` 方向的 `-1` 与恢复；`o2f` 方向的空值/越界共用同一清理逻辑，未逐一穷举。
- 呼吸器仅增加说明，未新增体重输入或按 mL/kg 自动计算；固定 mL 区间仍保留为年龄组起始参考。
- 吸痰英文仅验证成人偏低状态；儿童/婴儿/新生儿与偏高、正常分支使用同一 `stEn` 选择逻辑，未逐组真机。
- 冷敷仅验证说明文字，未真机模拟真实后台节流/锁屏/关闭页面；页面回前台结算逻辑沿用既有时间戳实现。
- 输液仅删除复制/病历中的固定比例，页面正文仍有“老年/心衰一般不超过 40 滴/分”等科普表述，未作为处方阈值使用。
- 未跑全量 `run_gates.py`、未 push。

## 静态复核失败补充

`tools/clinical-nursing/cold-compress-timer.html:298-300,422-443` 提及权限但无本地通知实现；`tools/clinical-nursing/convert-flow-concentration.html:255-264,496-507` 无效时导出仍可使用旧历史表；`tools/clinical-nursing/bag-valve-mask.html:223,426-432,479-489` 复制与病历未带未采集体重及区间非个体目标的关键限定。临床适用性须专业核验。

### 复核处置（2026-12-03）

- **处置分类：保留裁断（专业/口径）**
- **判定依据：** ## 静态复核失败补充；`tools/clinical-nursing/cold-compress-timer.html:298-300,422-443` 提及权限但无本地通知实现；`tools/clinical-nursing/convert-flow-concentration.html:255-264,496-507` 无效时导出仍可使用旧历史表；`tools/clinical-nursing/bag-valve-mask.htm
- **去向：** 留 `plan/复核失败/` 原位，未移动、未改工具源码；本批注为静态诊断，未逐条真机复现。
