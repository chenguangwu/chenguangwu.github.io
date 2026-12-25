# Hill 密码修复任务

- 工具页：`tools/it/hill-cipher.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-07-古典密码工具隐私及交互复核失败

# 古典密码工具局部复查

## 2026-12-07 复核结论

复核失败：Hill、Polybius 和 Playfair 的快照仍遍历 `output`，但私有字段表不含它；Hill/Polybius 还保存结果摘要，Playfair 虽将结果摘要脱敏，仍会通过快照保存完整输出。应统一排除输出及结果原文，核查并清理旧记录中的对应字段；本次未读取实际历史数据。

Polybius 编码空输入仍直接返回而保留旧输出；ROT 预设和历史恢复仍调用 `enc()` 而非同步显隐的 `toggleShift()`；Hill 清空不清 `hillNote`。应失效旧结果、统一同步控件状态及清理说明。密钥警告和其他历史路径保留待交互验证；本次为源码复核，未运行浏览器。

范围：`tools/it/hill-cipher.html`、`playfair-cipher.html`、`polybius-cipher.html`、`rot-cipher.html`。对照两个工作区已有计划，以下为源码静态分析，未做浏览器、移动端、多语言及密码学史实复核；不代表全部扫描完成。

1. **高：希尔及波利比奥工具历史仍写入明密文。** `hill-cipher.html:385–397,465–485`、`polybius-cipher.html:445–457,525–545` 的隐私注释与快照私有表只保护 key 和 input，没有排除 `output`；`rec[rk]=res` 还保存结果前 80 字符。编码时保存密文、解码时保存明文（若通过该页面触发记录），且快照把完整输出存入 `output`。这些古典密码只适合教学，不应因此默认用户允许持久化数据；应按既有隐私设计统一处理输入、输出及旧记录。希尔及波利比奥目前只包装 `enc()`，所以点击 `dec()` 不直接触发通用历史，不能声称每次解密都会写入；后续编码、恢复等流程仍需浏览器验证。
2. **高：Playfair 通用历史快照绕过结果脱敏。** `playfair-cipher.html:809–822,890–932` 声称密钥与明密文不入历史，`__privRes` 也只记录长度，但 `__playfair_cipherSnap()` 遍历所有 textarea 并仅将 `key`、`input` 标为私有，`output` 仍以完整值写入记录。已有清理逻辑只清理 `结果`/`Result` 字段，并未清理旧记录的 `output`。需避免持久化输出并清理旧字段；浏览器复现待核验。
3. **中：ROT 预设和历史恢复未同步移位控件显隐。** `rot-cipher.html:263–266,404–415,472–477` 手动切换调用 `toggleShift()`，预设和历史恢复却仅调用 `enc()`。例如自定义时选 ROT13，移位输入仍可见；反之先切换至 ROT13 再选自定义 ROT7，移位输入仍隐藏。结果按新 mode 计算但控制界面误导；交互待测。
4. **中：波利比奥密钥无效字符警告被覆盖。** `polybius-cipher.html:279–318,403–414` 的 `getGrid()` 在 `gridBox` 中显示密钥忽略字符提示，随后 `renderGrid()` 用新表格替换整个 `innerHTML`。输入密钥 `A!` 时 oninput 调用该函数，警告立即被覆盖；在解码成功后 `polyShowNote('')` 也清除警告。最终方阵使用 A，用户可能未意识到非法字符被忽略；待浏览器验证。
5. **中：波利比奥空输入编码保留旧结果。** `polybius-cipher.html:327–329,364–367` 编码空输入仅 alert 并 return，不清除既有输出；解码空输入则通过 `polyError()` 清空。删除已编码的输入后点击编码仍可复制旧结果；待浏览器验证。
6. **低：希尔清空未清除上次输入处理说明。** `hill-cipher.html:294–295,312–314,329–330,367–370` 成功运算会显示字母数量、忽略数量和填充说明，清空只清输入输出，不清 `hillNote`，可能让旧统计与空白表单并列；应同步清除。

Playfair 清空后旧步骤与说明已由 `plan/it/Playfair密码-清空后仍显示旧步骤信息.md` 登记，不重复。原有希尔大整数问题在已修复计划中，未据此声称再次出现。

## 归档说明（2026-12-03，p17 局部复查卡）

**状态：待专业裁断，未改源码。**

### 复核结论
本卡为 it 工具局部复查，剩余条目涉及：编码/格式化算法与标准规范依据（密码方阵、字符集、plist 整数与根结构、shell/python 词法、uu/xx 行尾、ULID/UUID 时序、SQL/nginx/redis 方言版本等）、统计分布与置信区间口径、随机空间与熵/安全表述、历史快照字段遗漏与回填重新随机化、明细 CSV 为截断历史摘要、敏感字段入历史、Clipboard 拒绝回退、innerHTML 转义、onclick-div 键盘无障碍、英文态译层残留与文案/兼容性宣称等。校验标准、规范版本、阈值系数、专业口径与真机/浏览器行为需权威资料与专项前端核验；本批静态源码无法自证，未改对应源码，条目号见卡内编号。

### 剩余限制
该批条目涉及模型适用边界、标准/规范版本、阈值系数、专业术语、真机行为、i18n 译层、历史快照或前端转义，需对照权威标准、真机浏览器与专项前端核验；本批静态源码无法自证，保留为待裁断项。

### 二次修复（2026-12-03）
- **结论（二次复核 2026-12-03）**：本卡 it 子项经核现源码，剩余条目属专业阈值/算法递推口径、隐私快照重构、英文运行时残留、异步时序、词法/标准规范、文案与资料来源，不在可安全机械落地的范围；既有空态/失效守卫已确认，未改源码，原「待专业裁断」文本保留备查。


---

## r20a 处置归档（2026-12-08）

### 已改动
- **Hill / Polybius / Playfair 历史快照排除输出**：三处 `__*_cipherSnap()` 均新增 `if(e.id==='output') continue`，输出（密文/明文）不再完整写入快照。
- **Hill / Polybius extras 不再存结果摘要**：`__*_cipherExtras()` 删除 `rec[rk]=res`，记录只保留参数（私有字段仍只存长度）；`__tbScore` 保留基于本次结果有效性计算。
- **Polybius 警告不再被方阵表覆盖**：`renderGrid()` 重建 innerHTML 前用正则保留 `#__polyNote` / `#__polyLost` 节点；空输入编码已清空既有输出（源码核对 line 329）。
- **ROT 控件显隐同步**：核对预设回调与历史恢复均已调用 `toggleShift()`（不只 enc()），自定义/ROT13 切换移位框显隐正确。
- **Hill 清空**：核对 `clearAll()` 已调 `setHillNote('')`，旧统计/填充说明一并清除。

### 证据
- 探针 HILLPRIV SAFE / POLYPRIV SAFE / PFPRIV SAFE：快照对象无 `output` 键。
- 探针 POLYNOTE OK：含标点/汉字密钥重建方阵后提示节点仍在；空输入编码输出已清空。
- 探针 ROTSYNC OK：rot13 下移位标签隐藏、custom 下恢复。
- 定向 verify：hill/playfair/polybius/rot 共 41 例全过；`check_inline_js_syntax.js` 全过。

### 残留（如实，未凭空定论）
- Playfair/Hill/Polybius **已落库的旧历史记录**中历史写入的 output/结果字段需做存量数据清理，本次只阻断新增，未迁移旧记录。
- Polybius 警告覆盖、空态清空仅 Node 桩 + 源码守卫核对，未上 Puppeteer 真机；dec() 路径按现有包装不触发通用历史。
- Hill 大整数词素问题在既有已修复计划中，本卡不重复声称。

---

## 复核重做记录（2026-12-24，分片1 独立核实）

未修改，保留在 `plan/复核失败/it/`。
原因：原卡残留问题仍属未闭环项，本轮核对当前源码后未能机械确认可安全落地（或需真机/专业规范核验）。
原卡末尾残留摘要：**结论（二次复核 2026-12-03）**：本卡 it 子项经核现源码，剩余条目属专业阈值/算法递推口径、隐私快照重构、英文运行时残留、异步时序、词法/标准规范、文案与资料来源，不在可安全机械落地的范围；既有空态/失效守卫已确认，未改源码，原「待专业裁断」文本保留备查。
本轮仅跑基线：`node scripts/verify_it_calc.js it/hill-cipher` 通过（既有用例全绿，不代表残留项已修）。

## 主Agent复核修正（2026-12-25，第106批）

- **旧历史敏感字段清理（本轮补齐残留）**：`tools/it/hill-cipher.html`、`polybius-cipher.html`、`playfair-cipher.html` 各新增幂等 `__*_cipherPrivPurge()`：读取 `tbk_hist_<pathname>`，删除记录中的 `output` 字段，并把旧 `结果`/`Result` 明文摘要替换为「已清理（原结果含敏感内容，未保留）」/「Removed (sensitive result was not retained)」；密钥/输入长度摘要保持不变。三者均在 boot 与每次 extras 写入前执行，替换 Playfair 原先只在 extras 运行、只清理 `结果` 且依赖一次性的 `__tbPrivPurged` 逻辑。
- **源码复核确认已修复项**：Hill/Polybius/Playfair `__*_cipherSnap()` 均跳过 `output`，私有字段仅写长度；Hill/Polybius extras 不写 `结果`；Polybius `renderGrid()` 保留警告节点且空输入编码清空旧输出；ROT 预设与历史恢复调用 `toggleShift()` 同步移位控件；Hill `clearAll()` 调用 `setHillNote('')`。
- **新增回归探针**：`scripts/verify_it_calc.js` 末尾新增 `HILLPURGE`/`POLYPURGE`/`PFPURGE` 三条用例，注入含 `output`/`结果`/`Result` 明文的历史后调用 purge，断言敏感串清零、摘要保留且二次调用幂等返回 false。
- **验证**：`hill-cipher` 11/11、`polybius-cipher` 11/11、`playfair-cipher` 15/15、`rot-cipher` 8/8；`check_inline_js_syntax.js` 通过；`python _build.py` 成功且关键函数存活；四页英文探针均为 0 残留。
- **未覆盖范围**：旧历史清理仅在 harness 桩中验证函数行为，未在真实浏览器逐页打开旧 localStorage 数据；大整数 Hill 问题沿用既有已修复批次，不重复声称。
