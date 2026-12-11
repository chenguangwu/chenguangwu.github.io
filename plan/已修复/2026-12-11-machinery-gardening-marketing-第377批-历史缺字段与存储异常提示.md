# 第377批：历史记录缺字段提示 + 本地存储写入异常提示

## 已修复

- `tools/machinery/torque.html`
  - 旧历史记录缺少 `ratio` 时不再静默按 0.7 重算：历史摘要显示「未记录（恢复按0.7假设）」，恢复后结果区顶部明确提示原记录实际比例可能不同，要求核对后重算保存。
  - 新记录仍保存真实比例，原 `TQHIST` 交叉恢复用例保持通过。
- `tools/gardening/garden-layout.html`
  - 恢复旧记录时若缺少 `__style` 或风格标识无效，不再把当前风格当作历史值：结果区顶部提示「该历史记录未保存花园风格…请重新选择风格并保存」，附英文提示。
- `tools/marketing/marketing-nps-calculator.html`
  - 保存/删除/清空历史统一走 `__npStoreHistory()` / `__npRemoveHistory()`；`localStorage` 抛错（禁用、配额不足）时提示失败并中止，不再先报成功。
- `tools/marketing/marketing-cpc-calculator.html`
  - 同口径增加 `__cpcStoreHistory()` / `__cpcRemoveHistory()`，保存/删除/清空失败均给出中英文错误提示，不渲染成功状态。

## 验证

- `scripts/verify_machinery_calc.js`：225/225（新增 `TQOLD` 旧记录缺比例提示）。
- `scripts/verify_gardening_calc.js`：78/78（新增 `LAYOUTOLDSTYLE` 旧记录缺风格提示）。
- `scripts/verify_marketing_calc.js`：242/242（新增 NPS/CPC 存储抛错用例，断言失败提示且历史为空）。
- `python _build.py`：成功，四条改动构建后均在源码中存活。
