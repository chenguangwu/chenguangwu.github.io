# 2026-12-07 IT 第951批：XML 良构扫描器、合法 parsererror 与错位标签英文提示

## 问题卡（已删除）
- `plan/it/XML校验器-Chromium错误文档识别导致误判.md`
- `plan/it/XML格式化-合法XHTML同名节点误判与英文提示.md`

## 修复内容
1. **新增 XML 良构扫描器**：`js/tools/xml-wellformed.js` 提供 `tbXmlWellFormed()` / `tbXmlMessage()`，逐字符检查单根、标签配对、属性引号与重复属性、实体引用、注释/CDATA/PI/DOCTYPE 闭合、根后多余内容，并给出行列号；不依赖 DOMParser 错误文档形态。
2. **校验器**：解析前先跑良构扫描器，`<root><x></root>` 直接报「结束标签 </root> 与开始标签 <x> 不匹配（第 1 行，第 17 列）」；扫描通过后再用 DOMParser 取结构。Chromium 错误容器仅在源文档不是 XHTML `<html>` 时判错，合法 XHTML 内用户自有 `<parsererror>` 不再误杀。
3. **格式化/压缩/校验**：共用同一扫描器；合法 XHTML `<html xmlns="http://www.w3.org/1999/xhtml"><parsererror>normal</parsererror></html>` 正常美化并保留 `parsererror` 文本，不再报解析错误。
4. **英文态**：格式化页新增 `xfIsEn()` / `xfMsg()`，错误（含行列）、格式化成功、压缩成功、结果过期、等待输入均中英切换；校验器错误前缀与扫描器原因同样中英切换，行列格式修正为「第 N 行，第 M 列」。
5. 扫描器同时内联进两个页面，保证浏览器与本地 verify harness 在无外部脚本时都能运行；`js/tools/xml-wellformed.js` 为同源维护副本。

## 回归用例（`scripts/verify_it_calc.js`）
- `YXMLXHTML`：合法 XHTML 同名 `parsererror` 判为格式良好。
- `YXMLBAD`：错位闭合判格式错误。
- `YXMLFMTX`：格式化页合法 XHTML 正常美化。
- `YXMLFMTEN`：英文态错位标签显示 `XML parse error` + 行列，合法文档显示 `Formatting succeeded`。

## 验证
- `node scripts/verify_it_calc.js it/xml-validator it/xml-formatter`：16/16。
- `node scripts/verify_it_calc.js`：3010/3010。
- `node scripts/_en_i18n_probe.mjs --check it/xml-validator it/xml-formatter`：0 残留。
- `python3 _audit_assets.py --check`：0 死链 / 0 lang 缺失 / 0 重复 id；`python3 _test_static.py` 通过。
- Puppeteer 中英文真机：合法 XHTML、错位标签、格式化/压缩均无 pageerror，英文错误与行列完整。
