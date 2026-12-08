# AES 历史语言切换与旧记录字段不一致

- 路径：`tools/it/aes-encryptor.html` 的 `__aes_encryptorSnap`、`__aes_encryptorRender`、`__aes_encryptorExtras`。
- 复核证据：新快照已用数值 `__keyLen`、`__inputLen` 并按语言显示；但渲染列由当前快照的键决定，旧中文键与新键不统一取值；结果仍按创建时语言分别保存在 `Result` 或 `结果` 字段，当前语言对应的另一字段可能为空。页面未主动监听语言切换重绘。
- 建议：统一历史内部字段与长度数值，读取时兼容旧中英文键；按当前语言渲染和导出，语言变更只重绘、不写入历史，继续保护口令和内容。
- 验证：分别用旧键及新键创建中英文历史并切换，核对表格和 CSV、确认无敏感内容；本次未实测浏览器或导出。

---

## 归档（2026-12-08 r20a 桶A）
- 处置：代码最小修复（未做顺手重构）。
- 改动：历史结果写语言无关键 __tbResult 并兼容旧 结果/Result；注册 toolbox:langchange 只重绘历史表/图表与下载标签，不重新运算、不写历史。
- 证据：`node scripts/verify_it_calc.js` 全量通过；相关 slug 定向用例通过；inline JS 语法检查通过。
- 未覆盖：异步竞态/FileReader/下载/剪贴板路径未在 Node 桩内实测；英文运行态探针未逐页跑。
