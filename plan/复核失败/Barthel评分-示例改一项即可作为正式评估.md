# Barthel 评分：示例修改一项后可保存为正式评估

`tools/clinical-nursing/barthel-index.html` 的示例填满十项并标记试算，但 `selectScore()` 任意选择一项即设 `__biExample=false`；其余九项仍沿用示例值，随后可复制、导出或保存为真实评估。未逐项确认时可能形成误导记录。

建议追踪每项是否由用户确认，或编辑示例时要求明确转换并逐项核验；正式记录、复制及导出均检查确认状态。静态调用链；clinical-nursing 定向校验 19/19，未做浏览器测试。
