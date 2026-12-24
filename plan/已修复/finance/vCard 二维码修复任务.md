# vCard 二维码修复任务

- 工具页：`tools/finance/vcard-qr.html`
- 行业目录：`finance`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：vCard二维码-URI转义与行结束符口径-2026-12-08

# vCard 二维码：URI 字段转义及行结束符待修

- 工具：`tools/finance/vcard-qr.html`。
- 姓名和普通文本已转义分号、逗号及反斜杠，且当前七个联系人输入均被历史快照排除。但 `buildVcard()` 对 `URL` 这类 URI 值也套用通用文本转义，例如 `https://example.test/a;b` 生成 `URL:https://example.test/a\;b`，改变 URI 内容；属性类型需分别处理。
- 输出以 `join('\n')` 连接各行，未使用 vCard 3.0 内容行的 CRLF 结束符；可能影响严格解析器。对 UTF-8 和长行折行也需按目标格式验证。
- 建议：根据 vCard 3.0 属性类型区分文本和 URI 编码，保持合法 URL 的语义，按规范生成 CRLF 和必要的行折叠；使用含分号的网址、中文与特殊字符、长行测试多种本地联系人导入器，确认复制和二维码解码一致。
- 验证：Node 执行页面 `buildVcard()`，复现 URL 多出反斜杠和仅 LF；未做扫码导入或外部规范核验。

### 二次修复（2026-12-08，r20b 桶B）

**工程闭环项**：
- 区分属性类型编码：文本字段（N/FN/ORG/TITLE/TEL/EMAIL）仍按 RFC 2426 §3.3 转义 `\` `;` `,` 与换行；URL 属 URI 属性值，新增 `uEsc()`，不再把分号、逗号转义成 `\;` `\,`（二者是 URI 合法保留字符），仅去除换行并转义反斜杠，保持 URL 原样可解析。
- 行结束符：内容行由 `join('\n')` 改为 RFC 2426 §2.4 要求的 CRLF（`\r\n`）连接。
- 新增 verify 锚例：URL 含分号逗号时产物保留原样、无文本转义，且含 CRLF；finance verify 973/973。

**剩余裁断/未覆盖**：vCard 3.0 长行（>75 字节）规范折叠（continuation line 以空格/制表符续行）本轮未实现；UTF-8 与长行在多种本地联系人导入器、扫码解码下的兼容性未做真机/外部规范实测。

**verify**：`node scripts/verify_finance_calc.js` 973/973，基线未下降。

---

## 本次复核记录（分片2，2026-12-24）

- **核查结论**：工程项在位/已闭环，未改源码。
- **核查依据**：`tools/finance/vcard-qr.html` 校验 / 状态拦截 / 导出边界标记在位；定向 `node scripts/verify_finance_calc.js vcard-qr` 5/5 全绿；finance 全量基线 1009/1009 未下降。
- **未覆盖/留限**：vCard 3.0 长行（>75 字节）规范折叠（continuation line）未实现；UTF-8 与长行在多种本地联系人导入器、扫码解码下的兼容性未做真机/外部规范实测。
