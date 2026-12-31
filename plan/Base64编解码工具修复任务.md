# Base64编解码工具修复任务

- 工具页：`tools/it/base64-converter.html`
- 行业目录：`it`
- 汇总来源卡片：3 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-14-it-第603批-Base64批量重绘与复制

# Base64 批量/历史：切语言重绘只覆盖有结果的情况，复制按钮不绑事件

- 卡名：`Base64批量与历史-切换语言重绘作用域失效`
- 工具：`tools/it/base64-converter.html`

## 复核定位
1. `__b64L()` 每次直接把已翻译字符串写进结果（`r.dst = e.message`），语言切换重绘时无法还原另一种语言。
2. `__b64RedrawBatch` 只在 `window._batchResults` 非空时重绘，空态提示（「结果将显示在这里」）不随语言更新。
3. 批量成功行的「复制」按钮只有 class/style，没有 `onclick` ⇒ 点了没反应。

## 修复位点
- `__b64L(en,zh)` 增加 `__b64Pairs` 双语对照登记（同句的中/英都映射到 `[en, zh]`），并抽出 `__b64IsEn()`。
- `renderBatchResult` 对失败行渲染时取 `__b64Pairs[r.dst]` 并按键当前语言取值；`window.__b64Pairs` 一并暴露。
- `__b64RedrawBatch` 增加 `else __batchInvalidate()`，空态按当前语言重新生成。
- 成功行按钮补 `onclick="copyBatchItem(i)"`（`i` 为结果索引，页面已有 `window.copyBatchItem`）。

## 验证证据
- 新增 `B64CPY`：批量编码后 `#batchResult` HTML 必须含 `copyBatchItem(0)` 与 `copyBatchItem(1)`（旧实现无绑定 ⇒ BAD）。
- 新增 `B64PAIR`：批量解码 `#bad` 产生失败行后，`window.__b64Pairs[r.dst]` 必须存在（旧实现无对照表 ⇒ ReferenceError/BAD）。
- 新增 `B64SRC`：源码须同时含 `__b64IsEn() ? __pr[0] : __pr[1]`、`else __batchInvalidate()`、`onclick="copyBatchItem(` 三处判据。
- `node scripts/verify_it_calc.js base64-converter des`：57/57 通过。

## 剩余限制
- harness 里 `#batchResult` 不在字符串采集集合内，中文→英文重绘的最终文本只做了对照表 + 源码双判据，未做端到端英文文案断言；真机未测。

---

## 来源卡片 2：2026-12-14-it-第603批-Base64标题与文件能力

# Base64：标题被切成「8 中文与 URL 安全字符集」，描述称「文本与文件的编解码」

- 卡名：`Base64编解码-标题截断与文件能力说明不符`
- 工具：`tools/it/base64-converter.html`
- 数据源：`_build.py::_seo_split_clauses`、`i18n/tools/it.json`、`i18n/tools/it-body.json`

## 复核定位
1. `<title>`/og/twitter 由构建从 desc 派生，`_seo_split_clauses` 把 `UTF-8` 按连字符切开，留下候选片段「8 中文与 URL 安全字符集」，被选作标题修饰 ⇒ 悬空 `8`。
2. 中文 desc/intro 与英文 intro 都写「支持文本与文件的 Base64 编解码 / for text and files」，而页面只有「文本解码 + 文件编码」，文件不支持解码 ⇒ 能力说明过宽（`meta[name=desc-en]` 由英文 intro 派生，同样错误）。

## 修复位点
- `_build.py::_seo_split_clauses`：新增 `([A-Za-z])\s*-\s*(\d)` → 占位符保护（与数字区间保护同款），还原时写回 `-`；`UTF-8` 不再被切分。
- `i18n/tools/it.json`（desc + intro）：`支持文本解码与文件编码`；en-US intro：`Decode Base64 text and encode files locally…`（同时驱动 desc-en）。
- `i18n/tools/it-body.json`：英文首段同口径。

## 验证证据
- 构建后页面：`<title>` / `og:title` / `twitter:title` 均为 `Base64编解码工具 - UTF-8 中文与 URL 安全字符集`，`meta[name=description]`、`og:description` 均为「支持文本解码与文件编码…」，`meta[name=desc-en]` 为 Decode/encode 口径。grep 复查源串存活。
- `node scripts/verify_it_calc.js base64-converter des`：**57/57 通过**。

## 剩余限制
- 标题派生对其它「字母-数字」术语（如 ISO-8859-1）同样生效，但未逐页回归全站标题。

---

## 来源卡片 3：2026-12-14-it-第603批-Base64膨胀率英文词典

# Base64：膨胀率改为分方向说明，但英文词典仍是旧文案

- 卡名：`Base64编解码-膨胀率方向基准说明不一致`
- 工具：`tools/it/base64-converter.html`
- 数据源：`i18n/tools/en/it/base64-converter.json`

## 复核定位
公式区已改成「膨胀率分方向：编码方向 / 解码方向」两套基准，但第三层英文词典 `map` 的键仍是旧句「膨胀率 = (输出长度 − 输入字节数)…」，键与源文本失配 ⇒ `?lang=en-US` 时该段整句不翻译（英文态残留中文或干脆空白译文）。

## 修复位点
`i18n/tools/en/it/base64-converter.json`：把旧键替换为新源文本（含 `<~ ~>`、`< 1024` 的 textContent 形态），译文写明 `encoding = (output encoded chars − input UTF-8 bytes) ÷ input UTF-8 bytes × 100%` 与 `decoding` 反向定义，并保留体积单位说明。

## 验证证据
- `python -c` 读取该 JSON 断言 `map` 中存在新键（源码探针 `B64SRC` 一同断言渲染口径）。
- `node scripts/verify_it_calc.js base64-converter des`：57/57 通过。
- 构建后 `_build.py` 重算 SW 版本戳（i18n 子树已纳入），英文探针式确认键可命中（按 runtime `el.textContent.trim()` 口径手工比对：源 HTML 的 `&lt;` 解码后与键完全一致）。

## 剩余限制
- 未跑真机浏览器 `?lang=en-US` 端到端截图；只做了文本级键匹配与 JSON 断言。

---

## 静态复核失败

- 来源卡片 1 承诺批量失败行在切换语言重绘时按当前语言还原错误信息。批量解码 `/w==` 得到非法 UTF-8 字节时，`tools/it/base64-converter.html:475-481,678-684` 抛出固定英文 `invalid utf-8 byte sequence`，没有通过 `__b64L` 登记双语对照。
- `tools/it/base64-converter.html:1088-1092,1102-1106` 保存该错误文本后，在对照表找不到对应项，直接沿用原文；因此切换到中文后该失败原因仍为英文，未实现失败信息的双语重绘。
- 以上为源码静态推导，未运行页面或项目代码。

## 复核重做记录（2026-12-24，分片1 独立核实）

根因：`bytesToUtf8` 抛出的 `invalid utf-8 byte sequence` 未走 `__b64L` 双语登记，切中文后历史/回放失败原因仍为英文。
修复：`tools/it/base64-converter.html` 改为 `throw new Error(__b64L('Decoded bytes are not valid UTF-8 text','解码得到的字节不是有效的 UTF-8 文本'))`。
验证：`node scripts/verify_it_calc.js it/base64-converter` 通过（含本轮 3288 用例总跑）。
