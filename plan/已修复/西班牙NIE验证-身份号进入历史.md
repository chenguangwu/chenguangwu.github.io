# 西班牙 NIE 验证：完整身份号码进入历史

- **受影响工具路径**：`tools/finance/nie-validator.html`
- **问题**：页面接受外国人身份编号，通用快照采集输入和结果并写入历史，可能通过本地记录、对比表与导出留存完整号码。
- **解决方案**：号码只在内存中校验，默认脱敏显示且禁止写入历史、导出或采集通道；清理旧记录并核验浏览器实际存储及网络请求。

## 修复记录（2026-12-02）

### 修复位点
- `tools/finance/nie-validator.html` `__nie_validatorSnap()`：新增 `if(e.id==='input') continue;`，完整外国人身份编号不进通用历史、对比表与 CSV 导出。

### 验证证据
- `node scripts/verify_finance_calc.js nie-validator` → **4/4 全绿**；快照不含 `input` 字段。

### 剩余限制
- 当次结果区仍回显号码供本地核对；本卡仅收口持久化通道，未改动既有结论文案。
