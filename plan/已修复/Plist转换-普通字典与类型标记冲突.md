# Plist 转换：普通字典与类型标记冲突

## 问题

工具用 `{"__plistType":"date","value":"..."}` 等普通 JSON 对象表示 plist 专有类型，反向转换时只检查对象键数及 `__plistType`，无法区分用户本来就有的字典。例：合法 plist 字典含 `__plistType` 为 `date`、`value` 为 `2026-01-01T00:00:00Z` 两个字符串字段，转 JSON 再转回 plist 后会变成单个 `<date>`，字典结构和字段丢失。直接输入同形状 JSON 也会发生相同误转换。

## 解决方案

设计明确且无歧义的类型封装与转义机制，对与保留标记冲突的普通字典进行转义；或提供用户可见的类型选择并在冲突时拒绝静默转换。覆盖四类标记、嵌套同名字段及普通字典的完整往返。

## 受影响工具路径

- `tools/it/plist-parser.html`（`plistTyped`、`isPlistTyped`、`toPlistNode`）

## 修复记录（2026-12-02）

- 问题定位：旧扁平信封 `{__plistType, value}` 与普通字典同形，`isPlistTyped` 仅按「两键 + __plistType 取值在四类内」判定，用户字典恰好含这两个键即被误还原为原生标签，dict 结构与字段丢失。
- 修复位点：`tools/it/plist-parser.html`
  - `plistTyped()` 改为嵌套信封 `{__plistTyped:{type,value}}`；
  - `isPlistTyped()` 只识别嵌套在保留键 `__plistTyped` 下、`type` 属于 real/date/data/integer 且含 `value` 的对象；
  - `toPlistNode()` 标记分支从 `v.__plistType/v.value` 改读 `v.__plistTyped.type/value`；
  - 旧扁平形状不再被识别为类型标记，落到普通 dict 分支，键名与结构完整保留。
- 同步：`i18n/tools/en/it/plist-parser.json` 说明段中文键与英文译文更新为嵌套信封口径；既有 PLREAL/PLBIG 探针输入改为新信封；新增 `PLCOLLIDE` 用例断言普通字典 `{__plistType:"date",value:...}` 回写为 dict（保留两键、不输出 `<date>`）。
- 验证证据：`node scripts/verify_it_calc.js it/plist-parser` click 类 5/5 通过（PLREAL/PLBIG/PLCOLLIDE/PLCTRL/a:1）。
- 剩余限制：5 个 `htmlDom` 解析用例（PLPROTO/PLDUP/PLMISS/PLORPHAN/PLTYPE）在 master 基线即失败（桩内 DOMParser 限制），非本卡回归，未在本段处理；旧版扁平信封导出的 JSON 再次回写会按普通 dict 处理，不再自动还原原生标签。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
