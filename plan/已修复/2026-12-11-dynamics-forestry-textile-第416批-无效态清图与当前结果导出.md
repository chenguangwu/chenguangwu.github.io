# 第416批：终端速度无效态清图、经济林预览与保存分离、纱支导出绑定当前模式

日期：2026-12-11　行业：dynamics、forestry、textile

## 修复位点

- `tools/dynamics/terminal-velocity.html`
  - 新增 `__tmvInvalidate()`：统一把 `__tmvValid` 置 false，清空 `terminal_velocityTable`，清空并隐藏 `tmvChart`。
  - 通用输入守卫与数值非法分支都改为调用该函数，已有图表后清空任一字段不再残留旧曲线。
  - 导出入口增加 `__tmvValid !== true` 守卫，无效输入不导出旧表。
- `tools/forestry/yield.html`
  - `calc()` 改为纯预览，不再每次输入自动写本地历史；新增“💾 保存本次结果”按钮，只有显式保存才调用 `saveHistory`。
  - 历史容量由 5 条提升到 20 条；回放走 `calc()`，不会新增记录。
  - 导出改为基于当前有效结果生成 `yield-current.csv`（总株数/有效株数/总产量 kg 与吨/总产值元与万元/亩产/亩产值，均带单位），不再导出共享历史表。
  - 结果注释明确两次向下取整：`总株数=⌊面积×密度⌋`、`有效株数=⌊总株数×投产率⌋`。
- `tools/textile/thread-count.html`
  - `calc()` 记录 `__tcValid` 与当前模式 `__tcMode`；无效分支提前 return，保持 false。
  - 模式按钮切换时清空结果区与数据表并置 `__tcValid=false`。
  - 导出先校验当前模式有效，再从 `#result .result-block` 生成 `thread-count-current.csv`（项目/数值），不再导出历史表冒充当前结果。

## 验证

- `node scripts/verify_dynamics_calc.js terminal-velocity` → 4/4（新增空输入清图用例）。
- `node scripts/verify_forestry_calc.js yield` → 2/2（新增预览不写历史、显式保存才记录用例）。
- `node scripts/verify_textile_calc.js thread-count` → 5/5（新增模式切换状态失效用例）。

## 剩余限制

- 导出均为浏览器本地 CSV，未做真实下载文件内容比对（列结构由结果块/当前快照生成）。
- 经济林产量模型仍为面积×密度×单株产量×单价的经验估算，未新增专业产量模型依据。
