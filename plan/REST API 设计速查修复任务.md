# REST API 设计速查修复任务

- 工具页：`tools/it/rest-api-cheatsheet.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：REST速查-分类筛选无法使用键盘

# REST API 速查：分类筛选无法使用键盘

## 问题

分类筛选由普通 `div` 渲染，仅绑定点击事件，没有可聚焦属性或键盘操作。用户无法通过 Tab 选中 GET、POST 或状态码等分类，也无法使用 Enter 或空格触发筛选；当前选中状态同样未向辅助技术暴露。

## 解决方案

使用原生按钮实现分类筛选，暴露当前选中状态并保留清晰焦点样式；筛选重渲染后保持合理焦点。验证 Tab、Enter、空格、屏幕阅读器和移动端触控，保证现有搜索与分类组合仍有效。

## 受影响工具路径

- `tools/it/rest-api-cheatsheet.html`（`renderCategories`）

## 修复记录（2026-12-02）

- 问题定位：`renderCategories()` 用 `<div class="category-tab">` 渲染分类，只绑 `click`，不可 Tab 聚焦，Enter/空格不触发，也无选中态 ARIA。
- 修复位点：`tools/it/rest-api-cheatsheet.html`
  - 分类节点改为 `<button type="button" class="category-tab" data-cat="…" aria-pressed="true|false">`，原生按钮支持 Tab 聚焦与 Enter/空格触发；
  - 选中项用 `aria-pressed` 向辅助技术暴露；
  - 点击重渲染后把焦点还给当前分类按钮（`b.focus()`），保持键盘/读屏流程连续；
  - CSS 补 `.category-tab{font-family:inherit}` 与 `.category-tab:focus-visible{outline:2px solid var(--primary);outline-offset:2px;}` 清晰焦点样式。
- 验证证据：既有 `node scripts/verify_it_calc.js it/rest-api-cheatsheet` **3/3** 保持通过。
- 剩余限制：本页在 verify 桩内探针（`__tbProbe`）不可达，键盘/ARIA 行为未在桩内端到端断言，需真机浏览器复核 Tab 聚焦、Enter/空格触发、`aria-pressed` 朗读与触控；本段未重跑构建产物。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->

---

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/rest-api-cheatsheet` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
