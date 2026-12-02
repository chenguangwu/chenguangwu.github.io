# Base58：大小写、前导字符与错误语言说明

- 受影响工具：`tools/it/base58-encode.html`；两工作区相关逻辑一致，源码分析。
- 深度解析称 Base58 用于“不区分大小写”的短标识（约第 209–210 行），但字母表大小写是不同字符，`indexOf` 按字符区分；更改大小写可能改变载荷或产生非法字符。应改为区分大小写。
- FAQ 和 FAQPage 称前导零都编码为 `1`，但 Ripple 字母表首字符是 `r`，源码按当前字母表首字符处理（约第 101、216、254–257、265–282 行）。应区分 Bitcoin/Flickr 与 Ripple。
- 非法字符异常调用 `b58Err()` 时把英文传入中文位置、中文传入英文位置（约第 296–297、311 行），导致内部错误提示语言颠倒；语言显示和浏览器操作待核验。

## 修复记录（2026-12-02）

- **原问题**：① 文案误称 Base58「不区分大小写」；② 前导零首字符一概写成 `1`，未区分 Ripple 字母表首字符 `r`；③ 非法字符异常 `b58Err(zh,en)` 参数位置颠倒。
- **修复位点**：
  - 错误参数：`tools/it/base58-encode.html` 非法字符分支改为 `b58Err('非法字符: ' + c, 'Invalid character: ' + c)`（中文在前、英文在后；`b58Err(zh,en)` 签名未动，另一处「解码失败」参数位置本就正确，未改）。
  - 大小写口径：深度解析场景条目改为「剔除易混字符的短标识……字母表区分大小写，更改大小写会改变载荷或产生非法字符」。深度解析权威源为 `i18n/tools/content_deepdive.json` 的 `it/base58-encode`（scenarios 与 faqs），已在数据源修正；工具页公式区算法条目同步改为按所选字母表首字符表述。
  - 前导零口径：FAQ（页面 `<dd>`）与 FAQPage JSON-LD 均改为「所选字母表首字符：Bitcoin/Flickr 为 `1`，Ripple 为 `r`」。
  - 英文第三层字典 `i18n/tools/en/it/base58-encode.json` 同步更新对应译文键。
- **验证证据**：`node scripts/verify_it_calc.js base58-encode` 10/10 通过；新增 `B58LANG` 断言错误串参数顺序、大小写敏感表述、Ripple `<code>r</code>` 首字符说明同时存在 ⇒ OK。JSON-LD 已 `json.loads` 校验通过。
- **剩余限制**：浏览器中英文错误提示的实际显示未在真机核验；Ripple/Flickr 字母表首字符口径以源码 `getAlpha()` 为准。
