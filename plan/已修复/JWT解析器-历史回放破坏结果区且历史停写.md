# JWT 解析器：历史回放破坏结果区并阻断后续历史

工具：`tools/it/jwt-parser.html`；来源：脱敏历史回填复核卡。

历史回放清空敏感输入后，对包含 `#header`、`#payload`、验签控件和 `#claimsCheck` 的 `#result` 直接赋 `textContent`，会移除这些子节点；若结果区原本隐藏，提示也不可见。随后 `return` 跳过 `__jwt_parser_skip=false`，使后续历史记录始终被跳过；回放也未显式使进行中的验签/生成请求失效。Node 桩运行真实回调确认 `__jwt_parser_skip` 保持 true 且整个结果容器文本被替换；子节点移除由 DOM `textContent` 语义及页面结构确认。

应在独立提示节点提示敏感数据未保存，不替换容器；回放时先使旧异步任务和结果失效，恢复开关使用 `finally`，并确保结果显示状态正确。验证回放后重新解析、生成、验签与记录历史，以及回放时仍在进行的异步任务。

验证：`node scripts/verify_it_calc.js jwt-parser` 19/19；回调用 Node 桩复现，未用浏览器。


## 本轮处置（r20a 第22批）
- 修复：历史回放回调改用 `finally{ __jwt_parser_skip=false; }`，清空敏感字段后提前 return 也不会让 skip 永久卡住后续历史写入；提示文案改用 `innerHTML` 单段 `<p>`，不再用 `textContent` 整段替换 `#result` 移除子控件。
- 证据：verify jwt-parser 20/20；探针 JWTMOUNT OK（finally 复位 + 无 textContent 整段替换）；语法全过。未做浏览器真机回放与在途异步任务实测。
