# 第954批：JWT 时间声明有限性、Quoted-Printable 固定 MIME 口径与严格 UTF-8、Markdown 保存状态双语

- 日期：2026-12-07
- 范围：`it/jwt-parser`、`it/quoted-printable`、`it/markdown-editor`
- 卡片：
  - `JWT时间声明-非有限数导致失效判断误导.md`
  - `Quoted-Printable编码-非标准选项与换行口径.md`
  - `Quoted-Printable解码-非UTF8字节静默替换.md`
  - `Markdown编辑器-保存和导入动态提示缺少英文.md`

## 修复内容

### JWT 解析器：时间声明先做有限性与范围校验

- 新增 `jwtTimeReason(ts)`：非 number → `type`，非有限（`1e400` 解析为 Infinity、NaN）→ `nonfinite`，`Math.abs(ts) > 8.64e12` → `range`。
- 新增 `jwtFmtTs(ts)`，非法时间统一显示 `—`，不再输出 `Invalid Date`。
- `badTime(k,label,reason)` 区分三种原因：`时间声明解析为 Infinity/NaN（数值上溢），无法判断有效性`、`时间声明超出 JavaScript 日期可表示范围`、`无效时间声明：必须为数值`。
- `iat`/`nbf`/`exp` 先算 `iatReason`/`nbfReason`/`expReason`；只有无 reason 才进入签发/生效/过期比较。非有限或越界时不再显示“签发于 / 剩余 / 已过期”等结论。
- 公式改为“三个时间字段 iat/exp/nbf，先校验有限数与 Date 范围，再换算并判断”，删除与实现不符的 `auth_time` 和 `*_human` 描述；英文词典同步。

### Quoted-Printable：固定 MIME 选项、CRLF 与严格 UTF-8

- 编码选项改为 MIME 固定：大写十六进制、76 字符软换行；两个复选框改为 `checked disabled`，标签注明“MIME 固定”。`enc()` 内部固定 `upper=true`、`lineWrap=true`。
- `enc()` 先把输入换行规范为 CRLF，再逐字节编码；软换行条件改为 `lineLen + chunk.length > 75` 且当前段不是 CR/LF，避免在已有硬换行前插入软换行。输出原文保存在 `window.__qpRawOut`，`copyResult` 优先复制该原文，保证 CRLF 不被 textarea 的 LF 显示吞掉。
- `dec()`：先去掉 `=\r?\n` 软换行；非法 `=XX` 保留旧输出并提示，不再清空；QP 输入出现非 ASCII 原字符直接拒绝；解码使用 `new TextDecoder('utf-8',{fatal:true})`，失败时输出原始字节的十六进制、标红提示并置 `window.__qpValid=false`，不静默替换为 U+FFFD。
- 新增 `qpEn()`、`qpNotice()`、`qpRawOut`，编码/解码/非法转义/非 UTF-8 字节均有中英提示。
- 公式改为“固定大写、文本 CRLF、75 字符插软换行、严格 UTF-8 且失败保留原始字节”，英文词典同步。

### Markdown 编辑器：保存状态与导入提示双语

- 保存状态改为语言无关枚举 `saveState`（`editing` / `saved` / `failed`），由 `renderSaveStatus()` 按当前语言生成文字，不再把中文写死在 `autoSave()`、输入事件里。
- `mdEn()` 以 `html lang` 为语言切换后的权威状态，避免 `TBKit.util.isEn()` 缓存旧值；`mdT(zh,en)` 统一生成动态文案。
- 语言切换监听在重绘图表之外同时重绘保存状态；存储失败保持 `failed` 语义，切换语言不会变成“已保存”。
- 导入成功/取消 toast 改为在 `FileReader` 回调执行时调用 `mdT()`，文件名原样保留；新增 `__mdSetSaveState`、`__mdT` 供回归用例读取状态。

## 回归用例

`scripts/verify_it_calc.js` 新增：

- `JWTINF`：`exp:1e400` 显示 Infinity 且“无法判断有效性”，不含“剩余/已过期”。
- `JWTRANGE`：`exp:9e12` 提示超出 JavaScript 日期范围。
- `JWTNBF`：`iat/nbf` 非有限均无法判断，不落到“签发于/已生效”。
- `JWTNORMAL`：正常 `exp:1799999999` 仍给出剩余时间，守卫不误杀。
- `MDSAVE`：英文 `Editing...` / `Draft save failed; export a backup`，中文 `编辑中...`。
- `MDTOAST`：`mdT` 在中英文下分别返回 `Imported: ` / `已导入：`。

旧 QP 用例期望同步为大写 `a=3D` / `a=3Db`。

## 验证

- `node scripts/verify_it_calc.js`：**3029/3029 通过**。
- `node scripts/verify_it_calc.js it/jwt-parser it/markdown-editor`：33/33；`it/quoted-printable`：6/6。
- `node scripts/_en_i18n_probe.mjs --check it/jwt-parser it/quoted-printable it/markdown-editor`：**0 残留**。
- `python3 _audit_assets.py --check`：0 资产死链 / 0 lang 缺失 / 0 重复 id。
- `python3 _test_static.py`：通过。
- Puppeteer 真机（无 pageerror）：
  - QP：`a\nb` → raw `a\r\nb`；80 个 `a` → 75 个 `a` + `=\r\n` + 5 个 `a`；`=E9` → 输出 `e9`、`__qpValid=false`、“无法按 UTF-8 解码，已保留原始字节（十六进制）：e9”；`=C3=A9` → `é` 且有效。
  - Markdown：`failed` 状态在语言切换事件后显示 `Draft save failed; export a backup`；`?lang=en-US` 初始状态为 `Draft auto-saved`。
  - JWT：`?lang=en-US` 下 `exp:1e400` 输出 `Infinity` 与英文“cannot judge validity”。

## 备注

- 本批只跑了 IT 分类 verify、英文探针、资产/静态与上述真机用例；全量 `run_gates.py` 留待后续统一运行。
- 本批为本地提交，未 push。
