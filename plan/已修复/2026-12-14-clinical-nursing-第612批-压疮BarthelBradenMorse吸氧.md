# 2026-12-14 clinical-nursing 第612批：压疮记录 / Barthel / Braden / Morse / 吸氧装置（9 卡）

## 处置总览

- 分类校验：`node scripts/verify_clinical-nursing_calc.js` **334/334** 全绿（构建前后各跑一次）。
- 行业：clinical-nursing；未引入后端、未提交构建产物。

## 卡片逐条处置

### 1. 压力性损伤记录-更换分期未撤销实际评估确认（已修复）

- **问题**：更换分期后旧的「本次实际所见」确认仍涵盖新分期，未重新核对即可生成记录。
- **修复位点**：`tools/clinical-nursing/pressure-injury-description.html`
  - 新增 `__piStageClick(stage, btn)`：用户点分期页签时先把 `confirmObserved` 置 `false`，再调用 `selectStage`；要求重新核对分期与本次所见后才生成记录。
  - 6 个分期页签按钮 `onclick` 由 `selectStage(...,this)` 改为 `__piStageClick(...,this)`；历史回放与预设回调仍直接走 `selectStage`，恢复确认态不被撤销。
- **证据**：压疮相关 20 个用例全绿（含 PRESSURE / PILOC / PIDEPTH / PIPRESET / PPRESET / PI17 / PIHINT 等）。

### 2. 压力性损伤记录-实际所见未转义插入预览（已修复）

- **问题**：`observedWound` 自由文本未转义即拼入预览 `innerHTML`，可注入标签。
- **修复位点**：同页 `generate()` 中「👁️ 本次实际创面所见」分块插入前经 `__emrEsc(observed)` 转义 `& < >`；纯文本复制路径不变。
- **证据**：压疮 20/20 用例全绿。

### 3. Barthel评分-趋势清除验证及其他历史影响（已修复）

- **问题**：`__tbnHist()` 读取失败吞掉异常返回空数组，`clearTrend()` 再以空数组验证，读取失败时可能误报清除成功；且无条件调用 `TBKit.history.clear()`，可能误清其他工具/页面共用历史。
- **修复位点**：`tools/clinical-nursing/barthel-index.html`
  - 新增 `__tbnRead()` 返回 `{list, err}`；`__tbnHist()` 兼容旧调用。
  - `clearTrend()` 读取出错时 `ok=false`，报告清除失败；校验仍走「当前标识记录条数为 0」。
  - 删除 `TBKit.history.clear()` 调用；本页趋势只存于独立 key，不触碰通用共享历史。
- **证据**：BICLEAR / BICLEARSCOPE / BICLEARFAIL 用例全绿；334/334。

### 4. Barthel评分-示例改一项即可作为正式评估（已修复）

- **问题**：示例预填十项后，用户只改一项 `__biExample` 即置假，其余九项仍带示例值即可复制 / 导出 / 保存为正式评估。
- **修复位点**：同页
  - 新增 `__biTouched` 逐项确认态与 `__biAllTouched()`；`selectScore()` 置对应项 touched，`resetAll()` / `__biExampleFill()` 清空全部 touched。
  - `copyResult()` / `copyBrief()` / `__biExport()` / `saveAssessment()` 在「未逐项确认」时拦截并提示，不再把示例条目当已确认真实评估。
- **证据**：BISAVE / BIEQ / BITAG / BICLEAR 等全绿；334/334。

### 5. Braden评分-变更一项即将其他默认项视为已评估（证据已满足，无需再改）

- **核查结论**：源码六维独立跟踪 `__bradenTouched`，缺项出「已确认 1/6 项」草稿、不出风险等级、不生成护理记录；草稿不写历史。
- **既有锁定探针**：
  - `BRPART`：只确认一项时显示「已确认 1 / 6」，不出现风险等级。
  - `BRADSTATE`：`__calc_rater_riskScore('1/6 项已确认，草稿')` 返回 0（不写历史），完整评估返回 1。
- **证据**：两探针 OK；334/334。本批未改该页评分逻辑。

### 6. Braden评分-高分直接表述无风险（已修复指南矛盾）

- **问题**：工具页高分表述已为「风险较低 / 不等于排除风险」，但使用指南复核例把合计 17 分判为「高危」，与 15–18 分低度风险档自相矛盾。
- **修复位点**：
  - `guides/calc-rater-risk-guide.html`：复核例改为「合计 17 分，按 15–18 分档判低度风险，与手工计算一致」。
  - `i18n/guides/calc-rater-risk-guide.json`：同步 map 键与英文译文。
- **既有锁定探针**：`BRNOEX` 断言页面不含「无风险 / no risk」，含「风险较低 / not an exclusion」。
- **证据**：BRNOEX OK；334/334。

### 7. Braden评分-护理摘要缺少六项评估明细（已修复）

- **问题**：护理摘要把全部维度（含正常选项）笼统标为「阳性条目」，无法区分风险项与正常项。
- **修复位点**：`tools/clinical-nursing/calc-rater-risk.html`
  - `__emrNote` 新增 `posLabelZh / posLabelEn` 覆盖参数。
  - Braden 调用传入「六维评估明细 / Assessment items」；其他工具默认标签不变。
- **证据**：`BREMIR` 摘要含 Q1 感觉 … Q6 摩擦/剪切与 6/23；334/334。

### 8. Morse评分中文导出汇总列分隔错误（已修复）

- **问题**：中文 CSV 汇总行用全角逗号「，等级，」分隔，等级与风险档并入同一字段，导出列错位。
- **修复位点**：`tools/clinical-nursing/assessor-rater-risk.html` 汇总行中文分支改为标准英文逗号「,等级,」。
- **新增探针**：`MORSECSV` 断言源码含 `,等级,` 且不含 `，等级，`。
- **证据**：MORSECSV OK；334/334。

### 9. 吸氧装置-目标血氧回推宣传与功能不符（已弱化宣传；临床口径留待裁断）

- **问题**：标题/简介仍宣称「辅助临床给氧方案的安全设定」，但页面只按装置+流量估算 FiO2，不按目标 SpO₂ 回推流量档位。
- **修复位点**：数据源 `i18n/tools/clinical-nursing.json` → `oxygen-concentration.intro`：去除「安全设定」暗示，改为「供临床核对参考；本工具不按目标血氧回推流量档位，目标、时限与升级措施须由专业人员按医嘱、SpO₂ 与血气判断」。构建后 `<title>`/og:title/og:description/description/twitter/JSON-LD 由数据源刷新，页面已无「安全设定」残留。
- **剩余限制**：目标 SpO₂、给氧时限、升级措施属临床口径，本批未动；相关专业核验事项另列入待裁断。
- **证据**：构建后 grep 页面 head 元数据，新 intro 与「不按目标血氧回推」存活；334/334。

## 未覆盖 / 已知限制

- 各临床量表阈值、分层口径与适应证仍以对应专业指南为准，本批只收口可由源码自证的工程缺陷。
- 未跑全量 `run_gates.py`（按分片纪律仅跑本批分类 verify）。
