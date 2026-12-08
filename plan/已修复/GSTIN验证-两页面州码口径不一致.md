# GSTIN 验证：两个工具的州码规则不一致

## 问题

两页都校验 GSTIN，但 `gst-validator` 将 25、28 标为停用并拒绝，`gstin-validator` 仍将其列为有效州码；相同号码可能得到相反结论，26 的名称也不一致。

## 解决方案

以权威资料核实现行及历史号码的适用状态，统一离线规则、来源和版本；对历史代码区分历史格式与当前登记，避免未经查询就断定号码状态，覆盖两页面相同输入。

## 受影响的工具路径

- `tools/finance/gst-validator.html`、`tools/finance/gstin-validator.html`
## 修复记录（2026-12-02）

### 原问题
- `gst-validator` 把 25/28 列入停用表拒绝，`gstin-validator` 却仍放在现行 `STATE_CODES` 判有效；26 名称两页不一致（半名 vs 合并后全称），相同输入两页结论可能相反。

### 修复位点
- 两页统一同一套现行码表 `STATE_CODES`（含 26 合并后全称 Dadra and Nagar Haveli and Daman and Diu）与停用表 `RETIRED_STATE_CODES`（25→26、28→37）；`__gstStateCheck`/`__gstinStateCheck` 对停用码给出「已停用、现行应使用 N」提示并不计入 `stateOk`；两页州码白名单口径一致（现行 01–24、26、27、29–38；97 Other Territory、99 Centre Jurisdiction 特殊注册码）。

### 验证证据
- 25/28 停用用例、00 未分配码、26/38 现行码、99 特殊辖区用例均不回归；finance verify 923/923 全绿。

### 剩余限制
- 州码表为离线公开代码表口径（2026-11 核对），未逐条对照印度 CBIC 官方登记；历史 GSTIN 对应的登记状态、归属仍须在 GST 门户查询。
