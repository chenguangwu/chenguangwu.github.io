# SLEDAI 和 BVAS：英文 CSV 表头仍为中文

## 复核失败（2026-12-07）

`tools/rheumatology/sledai.html:195,337–356` 和 `tools/rheumatology/bvas.html:235,382–403` 已补充表头，文本行不再以 0 填充；但导出只按语言切换数据行，表头仍是静态中文。英文 CSV 因此可能混用中文列名，应按当前语言生成表头并覆盖三语言、真实零分和空字段。源码静态检查及相关分类测试 10/10，未做实际 CSV 下载验证。

## 修复记录（2026-12-09，第131批）

两页 `calc()` 的临床分级/建议本身已按语言输出，但页面缺少 `toolbox:langchange` 重算监听：切换语言后 `#result` 仍是旧语言缓存，`__sledaiState` / `__bvasState` 的 `en` 字段也与当前语言不一致。现已：① 新增语言事件监听重算；② 导出前检测 `state.en !== 当前语言` 则重算，保证 CSV 的等级与建议随语言；③ 导出前按语言重建 `#sledaiTable` / `#bvasTable` 表头（Item/Points/Status、System/Score/Max/Active items / status）。Puppeteer 实测中→英切换后 `#result` 无中文，导出表头与数据行均为英文；`verify_rheumatology_calc.js` 63/63。
