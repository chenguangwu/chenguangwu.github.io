# YAML 转 JSON 的布尔类型 FAQ 与实际转换不符

- 路径：`tools/it/yaml-to-json.html`。页面可见 FAQ 和 FAQPage JSON-LD 均称 `yes/no`、`on/off` 转成布尔；Chrome 375px 实测未加引号的这四种值均输出 JSON 字符串，`~` 输出 null。说明会使用户误判配置类型。实际调用本地 js-yaml 4.1.1，不能把旧手写解析函数视为当前行为。
- 建议方案：按当前解析器默认 schema 的实测规则重写 FAQ，列出 `true`/`false`、`yes`/`no`、`on`/`off`、`~` 的具体结果，说明不同 YAML 版本或消费端可能不同；同步三语言可见内容、FAQPage 结构化数据和指南，避免只改其中一处。是否新增可选择的兼容 schema 应另行评估并明确告知类型变化。
- 验证：逐项转换大小写和引号形式，对照页面各语言及 JSON-LD；核验不同 schema 的适用范围后再作标准性表述。本次只实测上述小写无引号输入，其他语言和规则待核验。
