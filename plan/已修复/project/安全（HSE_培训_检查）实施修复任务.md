# 安全（HSE_培训_检查）实施修复任务

- 工具页：`tools/project/checker-training-hr-1.html`
- 行业目录：`project`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：HSE检查明细导出遗漏评级与整改信息

# HSE 检查明细：导出遗漏评级与整改信息

## 问题

`checker-training-hr-1.html` 的「导出明细 CSV」走 `TBKit.util.exportTable('#res', ...)`，只反查结果框内表格行；最终评级（grade-tag）、达标率、否决项明细、证据/备注、整改责任人、自评限制都在表格外，导出文件整体丢失。备注/责任人输入框没有变更监听：评估后再修改备注或责任人，界面结果与导出快照仍是上一次评估的旧文案。

## 解决方案

- 重构为「先收集结果快照、再渲染屏幕、导出同一份快照」：`__hseCollect()` 生成 `window.__hseResult`（得分/分母/达标率/评级/颜色/建议/否决项/否决明细/备注/责任人/自评限制/逐项状态），`renderHse(snap)` 由快照渲染屏幕。
- 备注、责任人 `oninput` 时调用 `__hseSyncNoteOwner()`：更新快照对应字段并重渲染结果区，界面与导出即时同步；未完成评估时不允许导出。
- 导出改为 `TBKit.util.exportCsv(filename, rows)` 直接从快照生成：得分/满分、达标率、最终评级、关键项否决明细、证据/备注、整改责任人、自评限制 + 逐项检查项/评价/得分；逐项区分「未检查 / 不适用（不计分）/ 达标 / 基本达标 / 不达标」，不适用与未完成分别标记。
- 否决触发时评级强制为不合格，CSV 内保留否决项明细，不再只导出分数表格。

## 受影响工具路径

- `tools/project/checker-training-hr-1.html`

## 验证

- `node scripts/verify_project_calc.js` 25/25：新增 CSV 完整快照用例（全 2 分 + 注入备注「现场照片 A-12」、责任人「李工/HSE」，桩接 `exportCsv` 后断言含「优秀 / A-12 / 李工/HSE / 自评限制」）；新增备注/责任人编辑同步用例（注入「备注同步探针 77」「责任人探针 88」，断言结果区即时出现）。
- 真机 Puppeteer 中英双语：中文 CSV 含「HSE检查得分 20 / 20、达标率 100%、评价等级 优秀、证据/备注、整改责任人、自评限制」及逐项得分；英文 CSV 对应 `HSE score / Compliance rate / Final grade / Evidence/notes / Remediation owner / Self-assessment limit`；否决项 CSV 评级「不合格」并带「不达标关键项：特种作业持证」；无 pageerror。

---

## 分片5复核重做（2026-12-24，核对闭环）

- **核对前批真机记录**：中英双语 CSV 含 HSE 得分/达标率/评价等级/证据备注/整改责任人/自评限制及逐项得分；否决项评级「不合格」并带关键项；无 pageerror。✓
- **验证**：`node scripts/verify_project_calc.js` 25/25。
- **未覆盖**：HSE 评分阈值与否决项口径须安全管理专业核验；未真机复测。
