# UUIDv7：复制失败缺少反馈和降级

- 受影响工具：`tools/it/uuid-v7-generator.html`
- 问题：单条和全部复制直接使用剪贴板 API，没有处理 API 缺失或权限拒绝，失败时用户得不到明确反馈。依据源码确认，待浏览器复核。
- 解决方案：复用统一复制能力并处理异步成功、失败和降级，同步中英文提示；覆盖 API 缺失、拒绝和成功。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- 单条与全部复制改用 ToolBox.copyText（成功/失败/降级 toast）；clipboard API 缺失或被拒绝时给出明确「失败/不可用」提示，无 ToolBox 时回退 navigator.clipboard 并提示失败。

### 验证证据
- scripts/verify_it_calc.js 定向 uuid-generator 25/25、uuid-v5-generator 9/9、uuid-v7-generator 通过；node --check 通过。

### 剩余限制
（原卡未记录，待补）
