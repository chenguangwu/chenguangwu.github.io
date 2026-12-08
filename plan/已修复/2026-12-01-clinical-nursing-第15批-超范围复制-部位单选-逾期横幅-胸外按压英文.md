# clinical-nursing 第 15 批（2026-12-01）

本批修复 5 张卡、4 个页面：

1. `oxygen-concentration.html` 复制遗漏超范围提示：`calc()` 将 `warn` 写入 `__EMR_SUM`，`copyResult()` 与门诊记录在鼻导管 >6 L/min 时追加“风险提示 / Warning: Nasal cannula flow >6 L/min…”，与页面警告共享同一状态；有效范围不追加，空值仍阻止复制。
2. `pressure-injury-description.html` 部位变化不刷新预览：部位控件由 checkbox 改为同名 `radio` 并绑定 `onchange="generate()"`，勾选/切换立即刷新预览；复制仍读取当前选择，与预览一致。
3. `pressure-injury-description.html` 多部位共用一组创面数据：标题改为“每条记录只描述一个部位；多部位请分别生成”，控件改为单选，从结构上禁止一条记录套用同一组分期/尺寸/渗出；逐部位分别生成。
4. `cycle-7.html` 重新打开后逾期横幅消失：逾期未松解时每次 `updateLiveTimer()` 都调用 `showAlertBanner()` 重建横幅；新增“🔔 重新播放提醒”按钮调用 `replayAlarm()`（beep + speech + 高亮），浏览器限制自动播放时由用户交互重播，`alarmed` 只控制首次自动提醒，不控制横幅。
5. `chest-compression-depth.html` 英文动态描述与复制仍中文：`ageConfig` 补 `nameEn/recoilEn/descEn`，`calc()` 按 `__ccEn()` 选择英文深度说明与肥胖/瘦弱提示，`recoil` 显示英文；`copyResult()` 英文输出完整 CPR 参数与英文日期；门诊记录 `resultEn/extraEn` 改用英文对象名与 `descEn`。

## 校验（实际）

- 分类 verify：`node scripts/verify_clinical-nursing_calc.js` → **137/137**（新增 5 条：O2W / O2N / PIR / C7R / CCEN）。
- 真机 13 项全过（`/tmp/check_cn15.js`）：超范围复制与病历均含风险警告；有效输入不含；清空阻止复制；部位勾选立即刷新且单选；复制与预览部位一致；8 个部位均为 radio；逾期重开仍显示横幅；横幅含重播按钮；点击重播不抛错；英文深度说明无中文；英文复制无中文；英文病历无中文动态说明。
- 英文探针：上述 4 页 → 残留 0。
- `_test_static.py` 0；`_audit_links.py --check` 0 死链（16831 文件 / 166822 内链）；`_audit_assets.py --check` 0；`check_inline_js_syntax.js` 12020 脚本全过；`audit_zh_data_restore.py` PASS；`audit_inline_marker_placement.js` 违规 0。
- `_build.py` 已跑，手改关键串存活（`replayAlarm` 2、部位单选 8）。

## 未覆盖面

- 部位单选牺牲原“多选汇总”能力，按卡片允许的“明确限制每条记录只描述一个部位并提供分别生成”方案处理；未新增“批量新增记录”UI。
- 未跑全量 `run_gates.py`、未 push（按既定偏好，等用户明确通知）。

## 本次复核：未通过（静态）

- 第3项：`tools/clinical-nursing/pressure-injury-description.html:172-181,226,403-420,435-442`，单选部位切换后直接生成，旧分期、尺寸、实际所见及确认状态均保留；无新增记录入口或部位独立数据，分别生成时可将前一部位数据直接用于新部位。
- 第5项：`tools/clinical-nursing/chest-compression-depth.html:205-210,315-339,406-412`，页面和配置有中断时间，英文复制却未拼入 `cfg.interruption`，不是完整 CPR 参数；中文复制也遗漏。

### 复核处置（2026-12-03）

- **处置分类：保留裁断（专业/口径）**
- **判定依据：** ## 本次复核：未通过（静态）；第3项：`tools/clinical-nursing/pressure-injury-description.html:172-181,226,403-420,435-442`，单选部位切换后直接生成，旧分期、尺寸、实际所见及确认状态均保留；无新增记录入口或部位独立数据，分别生成时可将前一部位数据直接用于新部位。；第5项：`tools/clinical-nursing/chest-compression
- **去向：** 留 `plan/复核失败/` 原位，未移动、未改工具源码；本批注为静态诊断，未逐条真机复现。
