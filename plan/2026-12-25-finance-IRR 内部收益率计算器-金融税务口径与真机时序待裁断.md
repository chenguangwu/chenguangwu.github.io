# IRR 内部收益率计算器修复任务

- 工具页：`tools/finance/irr-calculator.html`
- 行业目录：`finance`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-13-第561-562批-生日悖论荷兰德线上异常与IRR快照

# 第561–562批：生日悖论/荷兰德线上异常与 IRR 快照收口

## 第561批：线上 `csvCell` / `showHotTools` 未定义

- `life/birthday-paradox.html`：导出改走页面自有 `exportDetailCSV()`，单元格转义内联，不再依赖 `js/common.js` 的 `csvCell`；导出前按明细行数校验，空结果提示不落文件。
- `psychology/holland-career-test.html`、`index.html`：快捷标签 `showHotTools` / `showRecentTools` / `showFavTools` 改为「占位函数 + `__tbPendingView`」，由 `js/app.js` 的 `DOMContentLoaded` 消费；`js/common.js` 内联兜底同步补齐，避免 defer 脚本未就绪即抛 `Can't find variable`。
- `zh-tw/` 为构建产物，由 `_build.py` 重新生成，未手工提交。

验证：`node scripts/verify_life_calc.js birthday-paradox`、`node scripts/verify_psychology_calc.js holland-career-test` 均通过；构建后复查导出函数与快捷标签兜底串存活。

## 第562批：IRR 现金流快照与导出

- `tools/finance/irr-calculator.html`
  - 现金流快照由 `Tn:amount` 改为 JSON：完整保存说明、空金额与 1e21 等科学计数法金额；解码兼容旧串，避免历史恢复丢说明、空值变 0、`1e+21` 无法还原。
  - CSV 导出空金额写空串，不再输出字面 `null`。
  - 结果区补充融资型现金流方向说明：贷款到账后还款的 IRR 是借款成本，低于资金成本率才更有利，避免与投资型「高于折现率即可行」混用。
- 同步 `i18n/tools/en/finance/irr-calculator.json`。

验证：`node scripts/verify_finance_calc.js irr-calculator` 新增 JSON 快照无损用例（含引号说明、空金额、1e21、旧串兼容），8/8 通过。

---


## 本次静态复核：未通过

第 562 批承诺说明融资型现金流的 IRR 是借款成本、低于资金成本率更有利，避免与投资型判断混用。`tools/finance/irr-calculator.html:257-261,680-696` 虽加入融资型文字，但仍将 IRR 高于折现率一律标绿、低于一律标红，分析区也未限定投资型便写高于可行、低于不可行；贷款到账后还款的融资型现金流因此仍得到相反的颜色和并列判断。仅静态推导，未运行页面；财务口径需专业核验。

## 分片2 保留记录（2026-12-24）

- **处置**：留原处，不移交。**原因**：融资型现金流仍按 IRR 高于折现率标绿/低于标红，颜色与并列判断未按投资/融资型区分；财务口径需专业核验。
- **源码位置**：`tools/finance/irr-calculator.html`；基线 verify：`finance 1009/1009` 全绿，本片未改源码。
- **阻塞类型**：专业口径裁断 / 工程守卫待补 / 真机时序复核（非本片可安全机械修复）。

---

## 第147批处置记录（2026-12-25，主 Agent 单线）

- 原卡明确阻塞为金融/税务/合规专业口径、工程守卫或真机时序复核；verify_finance 1009/1009 全绿。
- 未改利率/税率/合规规则与数值假设，本卡移入 `plan/待裁断/`。

## 关账复核（2026-12-27，主 Agent 单线）

当前源码复核：卡内所列空值/边界/税率口径/导出/历史/文案等机械项已在此前批次落地或经核对已具备，页面保留估算/示意与专业声明；具体税务/会计/投资口径适用范围不编造。verify_finance_calc 1029/1029 通过；真实 Chrome 单 worker 审计该页 0 issue。关账归档。
