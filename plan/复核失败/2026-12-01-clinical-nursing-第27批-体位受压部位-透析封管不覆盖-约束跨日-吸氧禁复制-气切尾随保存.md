# 2026-12-01 clinical-nursing 第 27 批

## 本批卡片（5）
1. 手术体位压力风险-固定防护建议与体位不匹配
2. 中心静脉导管-透析封管液选择被静默覆盖
3. 约束松解-跨日计划缺少日期标记
4. 吸氧装置-清空流量后仍可复制无效结果
5. 气切换药-快速更改后历史未保存最终计划

## 实际改动
- `assessor-pressure-risk.html`：高风险护理提示不再固定写“骶尾/足跟/枕部”，改为引用本次 `s.pp` / `s.ppEn` 实际受压部位，并补充“通用建议，具体措施须结合术式、手术可行性与机构流程由手术护理人员确认”。
- `cvc-maintenance.html`：`lockKey` 改为完全采用用户选择的 `flushType`，不再对透析导管强制 `heparin1000`；新增 `dialysisConflict`（透析 + 生理盐水/10/100 U 时提示“当前所选封管液浓度偏低，未自动改写，请按处方/产品标识核对”），复制与门诊记录同步。
- `restraint-duration.html`：新增 `formatScheduleTime(d,start)`，计划与复制显示 `M-DD HH:MM`，跨日标“次日/第 N 天”。
- `tracheostomy-dressing.html`：1 秒防抖窗口内由直接 `return` 改为设置 trailing `setTimeout`，窗口结束后保存最终有效计划；新增 `__tracheostomy_dressing_timer`。
- `oxygen-concentration.html`：复核现有 `copyResult()` 已检查 `!window.__EMR_SUM` 即提示并 return，清空/超范围时 `calc()` 会 `__oxyClearEmr()` 并删除 `emrBox`；本批未改代码，补回归用例与真机验证。

## 校验
- 分类 verify：**195/195**（本批新增 5 条；同步更新 2 条旧断言到新口径：CVC 透析不再强制 1000 U/mL；约束计划带日期前缀）。
- 真机（Chrome headless，5 页 5 项）：**5/5**
  1. 俯卧位摘要引用胸部/髂前上棘，不含固定“骶尾/足跟/枕部”，含“手术护理人员确认”。
  2. 透析导管选 5000 U/mL 后 `__EMR_SUM` 浓度 5000、`forced=false`，复制含 5000 U/mL。
  3. 23:00 起 4 小时：计划与复制均显示“次日 12-02 01:00 / 03:00”。
  4. 吸氧清空流量后复制被阻止并提示“请先填写有效氧流量”，补 2 L/min 后恢复出结果。
  5. 气切 1 秒内连续改“微量→大量”、首次时间 09:00，等待后历史最后一条为“大量 / 2026-12-01 09:00”。
- 英文探针：5 页，残留 **0 页**。
- `python3 _build.py`：通过；手改关键串 grep 复核存活（`未自动改写` ×2、`formatScheduleTime` ×9、`__tracheostomy_dressing_timer` ×3）。
- `_test_static.py`：通过。
- `_audit_links.py --check`：16831 文件 / 166822 内链，**0 死链**。
- `_audit_assets.py --check`：**0 资产死链 / 0 lang 缺失 / 0 重复 id**。
- `check_inline_js_syntax.js`：12020 段 inline JS 全部通过。
- `audit_zh_data_restore.py`：PASS。
- `audit_inline_marker_placement.js`：通过（head 0 页 / 正文 35 页）。

## 未覆盖/说明
- 全量 `run_gates.py` 与 `git push` 按用户要求等待明确通知，本批仅本地提交。
- 气切防抖为 1 秒尾随保存，页面关闭/刷新前 1 秒内的最后一次更改仍可能不落历史；已在真机覆盖“稳定后保存”，未覆盖“关闭瞬间”场景。
- 本批 `oxygen-concentration.html` 未改代码，仅验证既有行为。

## 复核失败（静态源码）

- `tools/clinical-nursing/tracheostomy-dressing.html:551-554,565-583` 快速修改后历史延迟补写，立即导出直接读取旧表格，可能下载旧计划。临床内容须专业核验。
- 本次为静态复核，未运行项目代码或作验收结论。

### 复核处置（2026-12-03）

- **处置分类：保留裁断（专业/口径）**
- **判定依据：** ## 复核失败（静态源码）；`tools/clinical-nursing/tracheostomy-dressing.html:551-554,565-583` 快速修改后历史延迟补写，立即导出直接读取旧表格，可能下载旧计划。临床内容须专业核验。；本次为静态复核，未运行项目代码或作验收结论。
- **去向：** 留 `plan/复核失败/` 原位，未移动、未改工具源码；本批注为静态诊断，未逐条真机复现。
