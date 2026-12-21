# 第676批：cardiology + clinical-lab 英文态（静态 + 动态）清零

- 日期：2026-12-14
- 范围：`tools/cardiology/`（23 页）、`tools/clinical-lab/`（22 页）
- 结果：`--check` 0 页残留、`--roundtrip` 0 页不一致、`--links` 0 页异常；`--smoke --en` 0 页异常。

## 改动

1. **`cardiology/echo-report.html`**：输出行 `WMSI 选择：…（区间选项，非实测值）` 改为 `__(en?'WMSI selection: ':'WMSI 选择：') + wmsiBand + (en?' (band option, not a measured value)':'（区间选项，非实测值）')`，修英文态动态残留。
2. **`clinical-lab/autoantibody-interpretation.html`**：整页输出英文化 —— `ENA` 数据补 `nameEn/sigEn`、`PATTERN_INFO` 补 `nameEn/dxEn`、`interpret()` 与 `buildENA()` 全部输出改双语；新增 `__abIsEn()` 守卫（`window.TBKit` 未就绪时返回 false），修桩内 `TBKit is not defined` 初始化失败。
3. **`i18n/tools/en/cardiology/*`（14 页）+ `clinical-lab/*`（4 页）**：补 70 条静态译文，并 `--reindex` 两个行业。

## 踩坑记录（重要）

- **字典键必须与 DOM 文本一致，而不是与页面源码一致**：`<div class="info-box">提示：…</div>` 在运行时先被前缀层译成 `Note: …`，再查 per-page 字典时就永远查不到「Note:」开头的键。正确键是源码里的 `提示：…`（整串）。同理 `dd-ex-body` 的「输入：…工具输出：…提示：…」必须作为**一整条**键，不能拆成 `Input:`/`Tool output:` 片段。
- 批量把 `Note:` 键改写为 `提示：` 时，会连带改写同一行业其它页面已有的同前缀键；逐页复核 `--check` 才能确认没有改坏（本批 cardiology 23 页复查 0 残留）。
- 清理旧近似键时若按子串（如 `'心肺运动试验(CPET)'`）删除，会误删同页 h2 与 intro 的合法条目 —— 删键要用精确匹配，删完必须再跑一次 `--check`。

## 验收

- `--check cardiology` 0/23、`--check clinical-lab` 0/22；roundtrip / links 均 0。
- `verify_cardiology_calc.js` 166/166；`verify_clinical-lab_calc.js` 222/222。
- 构建后核对 `sw.js` BUILD 已更新、`__abIsEn` 存活。
- `_test_static.py` 0 失败 0 告警；`_audit_links.py --check` 0 死链；`_audit_assets.py --check` 0 异常。
