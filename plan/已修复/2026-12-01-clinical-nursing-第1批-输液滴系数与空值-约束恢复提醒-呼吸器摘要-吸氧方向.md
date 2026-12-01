# clinical-nursing 第1批：输液滴系数与空值、约束恢复提醒、呼吸器摘要、吸氧方向

日期：2026-12-01
范围：`tools/clinical-nursing/{iv-drip-rate,cycle-7,bag-valve-mask,convert-flow-concentration}.html`
用例：`scripts/verify_clinical-nursing_calc.js`

## 修复

### 1. 输液滴速：滴系数与器械类别
- 选项文案改为「须核对包装」：20/15/10/60 滴/mL 不再断言对应某类器械，并明确不同产品可能不同。
- 新增「其他（按实际包装标称填写）」+ 1–100 滴/mL 自定义输入，选择后即时显示。

### 2. 输液滴速：空液量 / 负时间 / 分钟范围
- 液量留空、≤0，时间小时与分钟都为空、任一为负、分钟 >59、总时间 ≤0，均拒绝计算。
- 无效时结果全部置 `--`、`__EMR_SUM` 与护理记录清除，不再沿用上一次结果。
- 无效时复制/导出给出提示，不复制旧值。

### 3. 约束松解周期：页面关闭与恢复超时
- 页面新增明确限制说明：无服务端推送，关闭页面/浏览器或设备休眠不会后台响铃，重开只能重算并醒目标出超时，不能补发提醒。
- 修复「重开时 `alarmed` 已为 true 导致红色横幅不重建」：现在每次超时都调用 `showAlertBanner()`，响铃仍只触发一次。
- 监听 `visibilitychange` / `focus` / `pageshow`，恢复页面立即刷新计时与横幅。

### 4. 简易呼吸器：护理摘要年龄与场景
- CPR 摘要不再固定成人 10 次/分，改为引用所选年龄的实际频率/潮气量，并注明「按高级气道建立后口径」；未建立高级气道时提示核对现场流程。
- 「呼吸暂停」不再落入转运通气分支，场景名不再回退 `apnea`；单独生成呼吸暂停摘要并提示先确认无自主呼吸、核对现场评估与医嘱。
- 复制结果同步使用中文场景名与安全限定，不把摘要当独立医嘱。

### 5. 吸氧换算：方向切换单位
- 输入标签与占位随方向变化：氧流量（L/min，0–15）↔ 目标 FiO2（%，21–100）。
- 切换方向时清空输入并给出方向说明，避免把旧数字悄悄按新单位解释。
- 空值、非法数值单独提示；无效时不生成护理记录。

## 验证

- `node scripts/verify_clinical-nursing_calc.js`：**71/71**（新增 8 条，并更新 2 条旧期望）
- 真机 Puppeteer `/tmp/check_cn1.js`：**10/10**
- `python3 _test_static.py`：4663 通过 / 0 失败 / 0 告警
- `node scripts/check_inline_js_syntax.js`：全部正确
- `python3 _audit_links.py --check`：16831 文件 / 166822 内链，0 死链
- `python3 _audit_assets.py --check`：0 死链 / 0 lang 缺失 / 0 重复 id
- `python3 scripts/audit_zh_data_restore.py`：PASS
- `node scripts/audit_inline_marker_placement.js`：0 页异常
- 英文探针 4 页：各 0 残留

## 备注

- 本批只改输入校验、单位标注、摘要一致性与提醒限制，**未改动任何临床阈值/剂量建议**；涉及指南口径的内容保留「按现场流程/医嘱核对」限定，仍需临床专业人员复核。
- 只本地提交，未跑全量 `run_gates.py`、未 push。
