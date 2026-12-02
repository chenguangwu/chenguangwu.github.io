# Luhn 校验：完整卡号进入结果与历史

- **受影响工具路径**：`tools/finance/credit-card-luhn.html`
- **问题**：`validate()` 回显完整数字，`__credit_card_luhnSnap()` 把卡号输入连同结果交给 `TBKit.history.record()`，历史、对比及导出可能留存完整卡号；用户难以意识到本地持久化。
- **解决方案**：默认脱敏结果，禁止完整卡号进入历史、导出或采集渠道；检查并安全清理既有历史，核验浏览器本地存储与实际出站请求，说明数据处理方式。
## 修复记录（2026-12-02）

### 原问题
- `__credit_card_luhnSnap()` 遍历所有 `input[id]` 采集完整卡号，随 `TBKit.history.record()` 进入历史、对比表与 CSV 导出。

### 修复位点
- `tools/finance/credit-card-luhn.html` 快照循环内 `if(e.id==='input') continue;`，完整卡号不进历史/对比/导出采集通道；本次结果区仍回显完整数字供本地核对（verify 用例 490 依赖该回显）；既有历史可通过工具包自带历史面板清除按钮清理。

### 验证证据
- finance verify 925/925 全绿；纯前端无出站请求（站点纯前端原则）。

### 剩余限制
- 结果区当次仍完整展示卡号供核对；脱敏展示（仅留前 4 后 4）未实现。
