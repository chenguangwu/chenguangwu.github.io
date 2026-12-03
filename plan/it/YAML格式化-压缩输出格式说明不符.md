# YAML 格式化工具压缩结果并非说明所称的 JSON

- 路径：`tools/it/yaml-formatter.html`。工作原理写“压缩输出每个文档的紧凑 JSON”，Chrome 375px 输入 `name: toolbox` 和 `port: 8080`，压缩结果为 `{name: toolbox, port: 8080}`：这是 YAML 流式映射，不是有效 JSON。源码用 `jsyaml.dump` 的 flow 模式而不是 JSON 序列化。复制到 JSON 消费端会失败。
- 建议方案：若功能定位是压缩 YAML，应将工作原理和三语言介绍改为 YAML 流式形式，明确多文档仍以 YAML 分隔；若承诺 JSON，则需逐文档转换并明确多文档及 JSON 不支持的类型处理，不能静默损失数据。同步检查 FAQ 与结构化描述。
- 验证：对象、数组、字符串、null、非有限数、多文档分别解析结果并检查页面描述；若宣称 JSON，用 JSON.parse 验证。当前仅上述移动端案例已复现。
