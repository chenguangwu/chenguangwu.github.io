# JWT 解析器：填入生成令牌后旧验签状态仍在

- 受影响工具：`tools/it/jwt-parser.html`。
- 状态：源码分析，待浏览器验证。

## 问题

“填入上方解析器”直接修改 `jwtInput`、`secret` 和 `verifyAlg` 后调用 `parseJwt()`，没有触发 `onJwtInput()` 或 `invalidateVerify()`。成功解析新 Token 时旧验签状态不会清除：先让另一 Token 显示验签成功或失败，再填入新生成的 Token，旧状态仍可能展示；若先前验签尚未完成，其异步结果也可能写入新 Token 的界面。

## 建议及验证

程序化替换 Token 或验签参数前使旧验签请求与结论失效，再解析新 Token；新 Token 应明确显示未验证。验证完成态及延迟完成态，并与手动输入和语言切换区分。
