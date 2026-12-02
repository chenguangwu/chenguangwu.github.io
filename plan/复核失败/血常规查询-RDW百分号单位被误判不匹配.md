# 血常规查询：RDW-CV 百分号单位被误判

- 受影响工具：`tools/clinical-lab/blood-routine-reference.html`
- 问题：批量识别中 `__brKindOf` 将 RDW-CV 识别为 `rdw-cv`，百分号处理却只接受 `rdw`；因此 `RDW-CV 13 %` 会被标记为单位不匹配，而无单位的同一数值可以判读。
- 方案：统一指标标识，按各指标支持的单位转换和校验；覆盖 RDW-CV 带百分号、不带单位及错误单位的输入，并核验其他指标别名。

## 再次复核失败证据（静态）

- 原卡要求校验错误单位。`tools/clinical-lab/blood-routine-reference.html:356-381` 对未列出的单位返回无单位的默认倍率；`:392-426` 对 `RDW-CV 13 kg` 识别数值后继续判读，而非提示单位错误。未运行页面，临床结论仍需专业核验。
