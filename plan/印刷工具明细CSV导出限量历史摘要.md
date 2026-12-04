# 印刷工具：明细 CSV 读取限量历史摘要

- 工具：`tools/printing/analysis-7.html`、`tools/printing/carton-design.html`、`tools/printing/convert-gsm.html`、`tools/printing/box-area.html`、`tools/printing/sheet-calc.html`、`tools/printing/ink-coverage.html`、`tools/printing/estimate-ink.html`。
- 证据等级：七页源码确认导出表来自最近十条历史；本地 Playwright Chromium 简体 375×812 在灯箱亮度页初始状态下载得到仅有历史表头的 CSV，其余页面下载及快速操作待核验。

## 问题与复现

上述页面按钮均称「导出明细 CSV」，但各自渲染函数从 `TBKit.history.list().slice(0,10)` 组装表格，导出函数读取该表。灯箱亮度页面初始打开后直接导出，实得 `时间,lux,结论,结果` 表头，未包含当前测点明细。其他页面的导出同样基于限量历史，不保证完整反映当前输入和结果；一秒节流、历史回放或无效态可能进一步造成数据不同步，实际交互待核验。

## 建议方案

按每页当前有效的结构化输入与结果生成明细 CSV，保留测点、计算模式、数量、单位及对应结果等实际需要的字段；历史如需下载，使用独立入口并明确为历史摘要。无效态阻止导出旧结果，模式切换后重新生成数据；三语标题和单位与界面一致。各页公式和工艺适用范围需另行核验。

## 建议验证

逐页对照界面与实际下载，覆盖两组输入、一秒内快速修改、历史回放、空值和无效值；油墨估算特别覆盖单色与四色模式，分别检查简体、繁体、英文 CSV 的字段、数值和单位。
