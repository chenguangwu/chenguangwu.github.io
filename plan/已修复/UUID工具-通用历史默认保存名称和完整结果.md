# UUID 工具：通用历史默认保存名称和完整结果

- 受影响工具：`tools/it/uuid-generator.html`、`js/tool-kit.js`。
- 状态：源码确认存在记录路径；具体落盘与界面触发待浏览器验证。

## 问题

生成包装器调用的 `__uuid_generatorSnap()` 收集所有带 id 的非空输入和文本域，包括 v5 名称、隐藏的命名空间及只读 `output`。`TBKit.history.record()` 将快照写入 localStorage；因此 v5 名称及批量生成的完整 UUID 列表可能在未明确提示的情况下保存到通用历史，且快照中隐藏的 v5 字段在生成其他版本时也会被记录。页面专用历史的清空按钮只清理专用键，不能删除这些通用历史数据。

## 建议及验证

明确告知两套本地历史的保存范围与清除方式；默认避免保存不必要的名称、隐藏字段及完整输出，必要时提供明确的用户选择。使用虚构敏感名称检查生成、其他版本生成、两处清空、刷新后的 localStorage 和导出行为。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- 快照排除 name/namespace/output/parseInput；__uuid_generatorResText() 返回空串，不把批量 UUID 列表写进通用历史结果列。

### 验证证据
- scripts/verify_it_calc.js 定向 uuid-generator 25/25、uuid-v5-generator 9/9、uuid-v7-generator 通过；node --check 通过。

### 剩余限制
（原卡未记录，待补）
