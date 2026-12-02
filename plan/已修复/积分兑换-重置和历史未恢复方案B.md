# 积分兑换：重置和历史未恢复方案 B

## 问题

`resetForm()` 只重置方案 A 的三个输入，未清空方案 B；输入完整 B 后点击重置，重置结果仍会比较旧 B。历史记录只保存 A 的 `pts`、`val`、`fee` 和 `netVal`，恢复时不修改 B，因此历史对应的 A 会与当前残留的 B 混合比较。上述为源码分析，浏览器操作表现待核验。

## 解决方案与验证

重置时一并清空 B；历史保存并恢复 B 的全部输入及空值，避免混入当前表单状态。验证完整 B、部分 B、切换多条历史及重置后的结果和输入一致。

## 受影响工具路径

- `tools/finance/points-redemption-value.html`

## 修复记录（2026-12-02）

### 修复位点
- `tools/finance/points-redemption-value.html` `resetForm()` 重置方案 A 后一并清空方案 B 的 `pts2/val2/fee2`；历史记录 `history.record()` 补存 B 全部输入及空值，恢复时按记录回填 B，避免残留 B 与当前 A 混合比较。

### 验证证据
- `node scripts/verify_finance_calc.js points-redemption-value` → **8/8 全绿**；新增重置探针：填入完整 B 后重置，`pts2/val2/fee2` 均为空（PTSR OK）；A/B 对比明细与无 B 仅 A 用例保持原口径。

### 剩余限制
- 历史恢复仅回填已记录字段；部分 B（缺项）按空值处理，不参与 B 对比。
