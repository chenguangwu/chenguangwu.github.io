# UUID 生成器修复任务

- 工具页：`tools/it/uuid-generator.html`
- 行业目录：`it`
- 汇总来源卡片：4 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-09-第76批-UUID生成器清理旧通用历史

# 第 76 批：UUID 生成器清理旧版通用历史残留

日期：2026-12-09

## 来源复核卡

`plan/复核失败/UUID工具-旧通用历史敏感信息未清理.md`

## 修复位点

- `tools/it/uuid-generator.html`
  - 新增 `purgeUuidLegacyHistory()`：只删除当前页精确键 `tbk_hist_<location.pathname>`，加载时执行一次；旧版曾把名称、命名空间与完整结果写入该共享历史。
  - `clearHistory()` 现同时删除本页专用历史 `uuid_generator_history`、旧版通用历史键，并调用 `TBKit.history.clear()`（若可用）；不按前缀批量删除，其他工具历史不受影响。
  - 历史页说明同步：明确清空范围包含专用与旧版通用历史，并注明可能含曾保存的名称、命名空间和结果。
- `scripts/verify_it_calc.js`
  - 新增 `UUIDLEG OK` 源码守卫：清理函数必须使用当前页 `tbk_hist_` 精确键，`clearHistory` 必须同时调用旧键清理与 `TBKit.history.clear`。

## 验证

- `node scripts/verify_it_calc.js`：**3157/3157 通过**（uuid-generator 单页 27/27）。
- Puppeteer 真机：预置含 `secret-name`/`secret-ns` 的旧键与其他工具键，加载后旧键为 null、其他工具键仍为 `keep`；调用 `clearHistory()` 后专用历史与旧通用键均为 null，无 pageerror。
- `python _build.py` 通过；页面 CRLF=0，构建后说明段落与函数均存活，仍 3157/3157。

## 限制

本批只清理本页旧通用历史，不迁移历史内容（旧记录含敏感字段，迁移价值低）；未模拟旧浏览器多版本路径差异。

---

## 来源卡片 2：UUID工具-旧通用历史敏感信息未清理

# UUID 工具：旧通用历史敏感信息未清理

- 工具：`tools/it/uuid-generator.html`、`js/tool-kit.js`。
- 复核证据：当前快照已排除名称、命名空间及完整输出，结果文本固定为空，因此不再新增此类通用历史；但未见迁移或清理既有通用历史的逻辑。页面专用 `clearHistory()` 只删除 `uuid_generator_history`；同时 `__uuid_generatorExtras()` 因空结果提前返回，不能依靠该路径挂载通用历史清理入口。先前版本写入通用历史的敏感内容可能继续保留在本地。
- 修复建议：针对本页旧通用历史提供清晰的迁移或删除机制，并明确两套历史范围与清除方式，避免影响其他工具历史。
- 验证建议：预置包含虚构名称、命名空间与输出的旧通用记录，验证升级后清理及刷新、专用历史清空和其他工具数据隔离。仅源码复核，未实测 localStorage。

## 修复侧进展（2026-12-09，第 76 批）

- 已改 `tools/it/uuid-generator.html`：新增 `purgeUuidLegacyHistory()` 只删除当前页精确键 `tbk_hist_<pathname>`，加载时清理一次；`clearHistory()` 同时清专用历史、旧通用键并调用 `TBKit.history.clear()`，不按前缀全删。
- 历史页说明明确清空范围含旧版通用历史（可能含名称/命名空间/结果），其他工具历史不受影响。
- verify 新增 `UUIDLEG OK`；`verify_it_calc.js` 3157/3157。Puppeteer 预置旧键与其他工具键：旧键清空、其他保留，专用与旧通用清空均通过。
- 记录：`plan/已修复/2026-12-09-第76批-UUID生成器清理旧通用历史.md`。

---

## 来源卡片 3：UUID工具-语言切换后解析结果未重绘

# UUID 工具：语言切换后解析结果未重绘

- 工具：`tools/it/uuid-generator.html`。源码复核，未实测浏览器语言切换及繁体。
- `parseUuid()` 已为主要字段、版本、变体、错误和 NIL 状态选择中英文，但仅由输入和按钮触发，未监听语言变化；已显示的结果切换语言后仍保留原语言，直到再次输入或点击解析。v1/v7 部分拼接仍含中文标点。
- 建议：语言切换时根据当前输入重绘有效或错误状态，动态标点也随语言选择；验证 v1/v4/v5/v7、NIL、非法输入以及中英文互切和繁体。

---

## 归档（2026-12-08 r20a 桶A）
- 处置：代码最小修复（未做顺手重构）。
- 改动：注册 toolbox:langchange：parseInput 非空时按当前输入重绘解析结果，动态标点随语言选择。
- 证据：分类 verify 通过；源码核对；inline JS 语法检查通过。行为回归留真机探针覆盖。

---

## 来源卡片 4：UUID解析-非RFC变体仍显示RFC版本名称

# UUID 解析：非 RFC 变体仍显示 RFC 版本名称

- 工具：`tools/it/uuid-generator.html`。
- 复核证据：`parseUuid()` 在判断变体前根据版本位赋值 `versionName`，而版本卡片仅对 NIL/MAX 隐藏版本，其余变体均显示 `version + versionName`。例如 `00000000-0000-1000-0000-000000000000` 是 NCS 变体，仍显示 `1 (基于时间)`，与下方“版本位含义以该变体规范为准”不一致。v1/v7 的详细字段已不再对非 RFC 变体解析，但卡片仍套用 RFC 语义。
- 修复建议：非 RFC 变体仅显示原始版本位并明确其含义依变体而定，或显示不适用；保留 NIL/MAX 无版本语义及 RFC 变体对应版本名称。
- 验证建议：覆盖 NCS、Microsoft、保留和 RFC 变体，以及 NIL/MAX 的中英文版本卡片。仅源码复核，未浏览器实测。

---

## 归档（2026-12-08 r20a 桶A）
- 处置：代码最小修复（未做顺手重构）。
- 改动：非 RFC 变体版本卡片只显示原始版本位并注明含义依变体规范，不再套用 RFC v1 基于时间/Time-based 版本名；NIL/MAX 无版本语义保留。
- 证据：分类 verify 通过；源码核对；inline JS 语法检查通过。行为回归留真机探针覆盖。

---

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/uuid-generator` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
