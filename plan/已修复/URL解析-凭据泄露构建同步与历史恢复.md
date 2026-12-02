# URL 解析：凭据、构建同步与历史恢复

受影响工具：`tools/it/url-parser.html`。以下为源码静态分析，未执行页面；浏览器、剪贴板、存储、语言及 URL 标准待核验。主工作区对应逻辑相同。

## JSON 默认省略字段却保留完整凭据

未勾选“复制 JSON 时包含用户名/密码”时，`copyJson` 只删除对象的 `username`、`password` 属性，保留原始 `href`（约 337–348、408–414 行）。如 `https://alice:secret@example.com/` 的 JSON 仍包含 `href` 中的 `alice:secret@`，提示却说已省略用户名/密码。建议对所有输出字段统一去除 userinfo，并明确查询参数可能含敏感信息；验证编码后的用户名密码和两种选项。

## 扩展历史绕开脱敏选项自动保存原始 URL

页面说明未勾选时默认保存脱敏记录（约 140–149 行），专用 `saveToHistory` 也按选项调用 `redactUrl`；但扩展历史包装 `switchTab` 后读取全部控件，含原始 `urlInput`，记录到本地存储并显示/导出（约 568–579、638–666、688–690 行）。用户解析包含凭据或令牌的地址后切换页签，即可能在未勾选完整保存且未点保存时写入明文。建议取消扩展自动快照或复用明确同意与脱敏策略，覆盖 URL、构建字段、数据表、CSV 和两套历史清理。

## 专用脱敏未覆盖片段和非常见参数名

`redactUrl` 只移除 userinfo 并对固定参数名匹配替换（约 481–488 行），不处理 fragment 及未列入白名单的参数。比如 `#access_token=secret` 或 `?client_secret=secret` 仍会原样留在默认“脱敏记录”。建议避免承诺全面脱敏，默认不持久化敏感 URL，或采用明确的安全策略并提示无法识别的秘密；覆盖片段、参数别名和重复参数。

## 扩展历史恢复时无参切页导致界面失效

扩展历史回调回填控件后调用 `switchTab()`，没有传入 tab（约 613–625 行）；`switchTab` 先清除所有 active，再访问 `tab-undefined` 的 `classList`（约 318–325 行），错误被外层吞掉。结果可能所有内容隐藏，且没有重新解析已回填的 URL。建议恢复时显式选择正确页签并重新解析/构建；覆盖各页签和空字段历史。

## 构建协议变更不刷新显示

构建页协议 select 没有 change 处理，而其他输入绑定 `buildUrl`（约 153–161、438–477 行）；改变 https 为 http 后，页面继续显示旧协议直到点击构建、修改其他字段或复制（复制时重新计算）。建议在协议改变时同步构建结果并统一复制状态。

## 描述承诺解析结果可编辑重组但未建立连接

搜索描述和简介称可编辑查询参数并重新拼装（约 10、125、739 行），实际解析区参数只有复制按钮（约 382–390 行），构建区使用独立的 `buildParams` 和空域名，切页只调用 `renderParams`、`buildUrl`（约 305、318–325、426–435 行），不会把解析后的 URL 或参数导入。建议提供明确的从解析结果导入与编辑流程，或调整描述；验证重复键、空键、片段与凭据处理。

## 默认端口 FAQ 与 URL API 规范化不一致

示例和 FAQ 称显式 `:443` 保留（约 251–255、749–755 行），但 `new URL` 会将 HTTPS 默认端口规范化为空，结果依赖 `url.port`（约 335–342 行）。建议说明默认端口省略与原始输入可能不同，核验 http:80、https:443、非默认端口及结构化 FAQ。

---

## 修复记录（2026-12-02）

**修复位点**：tools/it/url-parser.html：① copyJson 省略凭据时除删除 username/password 外，`out.href=redactUrl(out.href)` 去掉完整地址中的 userinfo；② `redactUrl()` 扩充敏感参数别名（client_secret/access_key/accesskey/secret_key/api_secret/auth_token/bearer 等），并掩码片段内令牌（#access_token=…）；③ 扩展自动快照对 urlInput 未勾选「保存完整地址」时同样走 redactUrl，结果回显先去 userinfo；④ 扩展历史回填按回填字段选 parse/build 页签并重算，不再无参 `switchTab()`；⑤ 协议 select 绑定 `onchange="buildUrl()"`；⑥ 简介/meta 去掉「解析参数可编辑增删后重装」的不实承诺，区分解析复制与独立构建；⑦ FAQ/示例纠正默认端口口径（URL API 规范化 80/443 为空，非默认端口保留）。

**验证证据**：verify_it_calc.js `REDACT OK`（redactUrl 去 userinfo、三处敏感键/片段置 ***）与 `PARSER OK`（onchange 绑定、href 脱敏、无 `switchTab();` 裸调用）。定向验证通过。

**剩余限制**：未列入白名单的参数名/片段键无法识别为密钥，默认记录仍可能残留其值；解析结果与构建页之间未做一键导入，仅文案如实区分。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
