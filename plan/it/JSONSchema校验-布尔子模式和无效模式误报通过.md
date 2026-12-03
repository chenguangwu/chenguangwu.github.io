# JSON Schema 校验器忽略 false items 并接受非法模式

- 路径：`tools/it/json-schema-validator.html`。Chrome 375px 英文态 Schema 为 `{"type":"array","items":false}`、数据为 `[1]`，页面显示通过；空数组才应通过，因为 [Draft-07 的 items](https://json-schema.org/draft-07/draft-handrews-json-schema-validation-01#rfc.section.6.4.1) 将子模式应用于每个元素，而 false 子模式不接受任何实例。源码 `schema.items || null` 把 false 当成缺省。
- 同页输入 Schema `42`、数据 `{}` 也显示通过；数字不是合法 Schema，源码将非对象非布尔直接跳过。其他关键字的参数类型与草案合法性尚未全面核验。
- 建议方案：使用明确支持 Draft-07 的成熟校验器和对应 metaschema，先验证整个 Schema，再对数据求值；不能把未声明、false、null 等不同状态用真假值判断合并。若暂保留部分关键字实现，对无法验证的模式输出未完成而非通过，并说明适用范围。
- 验证：`items` 为 false/true/空对象/数组的各种空与非空实例、数字/字符串/null 根模式及无效嵌套模式，对照 Draft-07 参考实现；验证成功、失败与模式无效三种结果和三语言。当前只实测上述两例。
