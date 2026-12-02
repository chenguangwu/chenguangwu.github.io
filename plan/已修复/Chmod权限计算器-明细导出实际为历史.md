# Chmod 权限计算器：明细导出实际为历史

- 受影响工具：`tools/it/chmod-calculator.html`；两工作区相关逻辑一致，源码分析。
- “导出明细 CSV”导出通用历史表（约第 174、436–448、481–508、511–522 行），不是当前权限勾选、数字与符号的即时明细。历史记录有一秒节流，且首次页面计算发生在包装器安装之前，因此导出可能为空或停留于较早结果。
- 应将当前完整九位权限、特殊位、八进制和符号结果导出；历史导出如保留应单独标注。浏览器和下载文件待实测。

## 修复记录（2026-12-02）

- 修复位点：`tools/it/chmod-calculator.html` 重写 `__chmod_calculatorExport()`：新增 `__chmod_calculatorCurrentRows()` 从当前 `numOut`（八进制）、`symOut`（符号权限）与九个权限位 + setuid/setgid/sticky 复选框快照生成明细行（八进制、符号、特殊位、三组 rwx、`chmod <octal> file`），走 `TBKit.util.exportCsv`，无 TBKit 时拼 CSV 走 Blob 回落；按钮更名「导出当前明细 CSV」。
- i18n 同步：`i18n/tools/en/it/chmod-calculator.json` 旧键「导出明细 CSV」替换为「导出当前明细 CSV」→ Export current detail CSV。
- 验证证据：`scripts/verify_it_calc.js` 新增 CHMEXP 用例，桩内截获 `exportCsv` 行；`quick('755')` 后导出行为 `项目|值 / 八进制权限|755 / 符号权限|rwxr-xr-x / setuid (4)|0 / setgid (2)|0 / sticky (1)|0 / 属主 rwx|rwx / 组 rwx|r-x / 其他 rwx|r-x / chmod|chmod 755 file`；chmod-calculator 6/6 通过。
- 剩余限制：历史表仍保留在历史记录区（未单独做历史导出按钮）；Blob 回落下载未真机触发浏览器下载实测。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
