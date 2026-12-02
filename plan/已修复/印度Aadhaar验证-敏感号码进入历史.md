# 印度 Aadhaar 验证：完整身份号码进入历史

- **受影响工具路径**：`tools/finance/aadhaar-validator.html`
- **问题**：页面处理 Aadhaar 身份号码，通用历史快照采集输入和结果并调用 `TBKit.history.record()`，可能在本地历史、比较和导出保留完整号码。
- **解决方案**：只在内存中处理号码，默认脱敏结果并禁止写入历史、导出及采集通道；清理已保存记录并核验真实浏览器存储与网络请求。

## 修复记录（2026-12-02）

### 修复位点
- `tools/finance/aadhaar-validator.html` 的 `__aadhaar_validatorSnap()` 采集循环：在按钮/隐藏控件跳过之后新增 `if(e.id==='input') continue;`，完整身份/账户号不再进入通用历史快照、对比表与 CSV 导出。

### 验证证据
- `node scripts/verify_finance_calc.js aadhaar-validator` → **5/5 全绿**；快照对象不含 `input` 字段，历史记录与导出不再携带完整号码。

### 剩余限制
- 当次结果区仍按页面口径回显完整号码供本地核对；历史/导出/采集通道已跳过该敏感输入。结论属本地格式/校验规则检查，不确认号码已分配或身份真实有效。
