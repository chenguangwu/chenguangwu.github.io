# YAML 转 TOML 解析异常提示暴露内部实现

- 路径：`tools/it/yaml-to-toml.html`。Chrome 375px 英文态输入 `items:\n  -`，页面显示 `Parse failed:Cannot read properties of undefined (reading 'ind')`。源码在空列表项分支读取下一项的缩进而未检查是否存在；输入可表示一个空值列表项，却返回 JavaScript 内部属性异常，无法指导用户处理。
- 建议方案：由 YAML 解析器按明确 schema 正确解析空列表项，之后对 TOML 无法表示的 null 给出带路径的可理解提示；其他语法错误显示行列和三语言可读说明，将内部异常仅用于开发诊断。成功后的错误状态需清除旧结果和复制缓存。
- 验证：末尾空项、多个空项、嵌套空项及确实格式错误的输入分别检查提示；分别检查简体、繁体、英文及辅助技术播报。当前仅上述英文态实际复现。
