# HTTP 状态码修复任务

- 工具页：`tools/it/http-status.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-14-it-第605批-HTTP状态码展开状态

# HTTP 状态码：语言切换重绘把已展开详情全部折叠

- 卡名：`HTTP状态码-切换语言未重绘动态列表和图表`
- 工具：`tools/it/http-status.html`

## 复核定位
`renderList()` 每次整段替换 `#statusList`，每张卡片写死 `aria-expanded="false"` 且无 `expanded` 类。语言事件已能触发重绘（`toolbox:langchange → renderList()`），但已展开的详情在重绘后一律折叠 —— 搜索、分类切换同样如此。

## 修复位点
- 新增按状态码维护的展开集合 `__httpExpanded`（`Set<string>`）。
- `toggleDetail()` 同步维护集合：展开 `add(code)`、折叠 `delete(code)`。
- `renderList()` 生成卡片时按集合写下 `expanded` 类与 `aria-expanded="true|false"`，重绘后恢复原展开态。
- 筛选/搜索隐藏后再出现的卡片：仍按集合还原（集合只增删于用户点击，不受筛选影响）。

## 验证证据
- 新增 `HTTPEXP`：源码须含 `__httpExpanded.has(String(s.code))`、`__httpExpanded.add(String(code))`，且不再存在写死 `aria-expanded="false" onclick="toggleDetail(this)"` 的模板（旧实现 ⇒ BAD）。
- `node scripts/verify_it_calc.js http-status` 全绿；`node scripts/verify_it_calc.js` 全行业 **3226/3226 通过**。

## 剩余限制
- 桩 DOM 不模拟真实 `classList` 语义，展开态端到端以源码判据 + 既有列表用例覆盖，未做浏览器真机的中/英/繁切换与 CSV 一致性复核。

---

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/http-status` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
