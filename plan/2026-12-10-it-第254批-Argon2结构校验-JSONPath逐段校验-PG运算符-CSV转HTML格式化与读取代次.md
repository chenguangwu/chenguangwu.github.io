# 第254批（it 片）：Argon2 结构校验 / JSONPath 逐段校验 / PG 多字符运算符 / CSV→HTML 零行清统计与读取代次

日期：2026-12-10　行业：it　批次：254　修复卡 5 张

## 一、tools/it/hash-identifier.html —— Argon2 只做形态匹配、参数与编码不合规必须拒绝

- 复核失败点：`$argon2id$v=19$m=0,t=0,p=0$!$!` 被标「结构完整」。原判定是单条正则，只要求 `m/t/p` 为数字、盐与摘要非空且不含 `$`。
- 改法：新增 `argon2Check(str)`，按 PHC 编码串逐项校验 —— 版本仅 `v=16|19`、`m` 为 8…4194304 KiB、`t≥1`、`p` 为 1…16777215、盐 base64 长度 8–64、摘要 16–86 位，允许 `,keyid=` / `,data=` 附加段。
- 文案：`addPrefix()` 的「结构完整」统一改为「结构符合规范（仅形态匹配，未验证有效性与口令）」；Argon2 分支失败时报「结构不完整或参数不合规：<具体原因>」。
- 证据：`node scripts/verify_it_calc.js hash-identifier` 9/9；新增 3 条用例覆盖非法参数串、合法 Argon2id 串、残缺 `$2b$` 前缀。

## 二、tools/it/calc-7.html —— 路径必须逐段紧邻匹配

- 复核失败点：`parsePath` 只检查「最后一次匹配结束位置 === 字符串长度」，`a]b` 中间的 `]` 被正则跳过仍判合法，最后落到「数组下标 b 越界」这类业务错误，掩盖路径写错。
- 改法：循环内新增 `if (m.index !== last) throw`（报「路径语法不合法：位置 N 起存在未识别的字符「…」」），尾部残留改为 `last !== src.length`；原型键守卫（`Object.prototype.hasOwnProperty.call`）原本已在位，未改动。
- 证据：新增用例 `C7MID`（`{"a":[10,20]}` + 路径 `a]b` 必须报语法不合法且指出残留字符）；`calc-7` 5/5。

## 三、tools/it/sql-formatter.html —— PostgreSQL jsonb/数组运算符最长匹配

- 复核失败点：上轮只补了 `@>`、`:=`，`<@`、`?|`、`?&`、`#>`、`#>>` 仍被空格拆散（如 `d < @ arr`、`(z # >> '{a}')`）。
- 改法：词法的多字符表按方言分层 —— `ops3`（`->>`，PG 另加 `#>>`）先匹配，`ops2`（`>= <= <> != :: || -> @> :=`）在 PG 下 concat `<@ ?| ?& #>`；`#` 系列只在 postgresql 生效（MySQL 的 `#` 是行注释，已在更前分支处理）。格式化与压缩共用同一 `sqlTokenize`。
- 证据：新增用例 `SQLPGOP` 断言格式化与压缩输出都完整含 `@> <@ ?| ?& #>> ->>` 且不出现 `@ >` 之类拆分；`sql-formatter` 19/19。

## 四、tools/it/csv-to-html-table.html —— 零行分支必须清统计（卡：空白字段被当成空输入）

- 复核失败点：先输入 `a,b\n\n` 得 2 行统计，再输入仅含 BOM 的内容 ⇒ 解析 0 行，预览提示「未解析到有效数据」，但 `result` 仍显示上一份「2 行 2 列」。
- 改法：零行分支除更新 `htmlOut` 与预览外，追加 `document.getElementById('result').innerHTML=''`，避免把上一次的统计当成本次结果。
- 证据：新增用例 `C2HZERO`（先 2 行、后 BOM，断言结果区清空且预览报「未解析到有效数据」）；`csv-to-html-table` 11/11。

## 五、tools/it/csv-to-html-table.html —— 任意输入变更都要让在途读取失效（卡：异步读取可能覆盖新数据）

- 复核失败点：读取代次只在「选到新文件」时递増，选文件后手动编辑、加载示例、应用预设都不递増 ⇒ 迟到的 `FileReader.onload` 覆盖更新后的文本与分隔符。
- 改法：① 抽出 `__csvInvalidateRead()`（`window.__csvReadSeq++`，含类型兜底），在 `calcTool()` 入口调用 —— 用户输入、示例、预设、分隔符变更、读取成功都会经过它；② 把「校验序号 + 写回文本 + 按扩展名切分隔符 + 重算」收敛为 `__csvApplyRead(seq, text, fileName)`，`onload` 只调用它，序号不符返回 `false` 且不改动任何输入；③ 文件框 change 事件在取消选择（`files` 为空）时也递増序号，避免上一份未完成读取晚到后把输入改回旧文件；`onerror` 改用 `__csvReadSeqValid(seq)` 同一判定。
- 证据：新增用例 `C2HRACE` —— 走真实 `__csvApplyRead`：旧序号返回 `false` 且文本不被覆盖，当前序号返回 `true` 且文本生效。

## 验证与收尾

- `node --check scripts/verify_it_calc.js` 通过；`node scripts/verify_it_calc.js` 全量 **3191/3191 通过**（上轮 3184，+7 新用例）。
- `python _build.py` 已跑，构建后 `grep` 复核四处改动均存活（`argon2Check` 2 处、`isPG` 3 处、`__csvApplyRead`/`__csvInvalidateRead` 5 处、`m.index !== last` 1 处）。
- 未做浏览器真机：本轮改动均为纯函数/词法/状态机，桩内走真实页面函数；`csv-to-html` 的 `FileReader` 时序用真实 `__csvApplyRead` 入口断言，未模拟真实大文件读取。
- 删除复核失败卡 5 张：`哈希识别-前缀匹配未区分格式有效性.md`、`JSON路径解析忽略无效字符和原型键.md`、`SQL格式化-拆散多字符运算符.md`、`CSV转HTML-空白字段被当成空输入.md`、`CSV转HTML-异步读取可能覆盖新数据.md`。
