# SHA：切换文本与文件后摘要与算法选项不一致

## 问题

`tools/it/sha.html` 的算法和大小写开关由文本、文件两个模式共用，但开关变动时只重算当前可见模式，`switchMode()` 则只切换显示，不重算或失效目标模式。例如先生成文本 SHA-256，切换文件后改选 SHA-512，再返回文本：文本仍展示和复制此前 SHA-256 摘要，尽管界面当前选中 SHA-512；大小写同理。文件模式也可能保留与当前选项不符的旧摘要。

源码静态分析，待浏览器核对；主工作区对应实现一致。

## 解决方案及验证

模式或共享选项改变时按目标模式当前输入重新计算，或明确失效并禁用旧摘要操作；保证复制与导出使用当前有效状态。覆盖双向切换、算法增删、大小写和异步计算中切换。

## 修复记录（2026-12-02）

- **问题位点**：`switchMode(mode, btn)` 只切换 `mode-text`/`mode-file` 显示与 `active` 类；算法复选框与大写开关的 `change` 监听只重算当前可见模式，目标模式沿用旧模型。
- **修复**：
  - 新增 `__shaRecomputeAll()`：先 `calcText()`，若 `__shaCurrentFile` 存在再 `calcFile(__shaCurrentFile)`，两个模式都按当前选项重算。
  - 算法复选框、`uppercase` 的 `change` 事件改接 `__shaRecomputeAll()`。
  - `switchMode()` 切到文本模式调 `calcText()`，切到文件模式且已有文件时调 `calcFile(__shaCurrentFile)`，返回目标模式即按当前选项刷新摘要。
  - 异步竞态仍由既有 `__shaTextRun`/`__shaFileRun` token 守卫拦截。
- **验证证据**：既有 6 例（SHA-256/384/512、复制、导出、无算法）保持通过；新增 `SHAMODE` 源码断言（`__shaRecomputeAll` 存在、`switchMode` 双向重算、选项事件已接线）。`node scripts/verify_it_calc.js it/sha` 9/9 通过。
- **剩余限制**：桩内无法模拟真实 `crypto.subtle` 与模式切换交互，双向切换、算法增删、大小写与异步计算中切换的真机表现待浏览器复核；文件模式无已选文件时不重算（与原行为一致）。
