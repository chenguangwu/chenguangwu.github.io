# Flexbox 布局生成器修复任务

- 工具页：`tools/design/flexbox-generator.html`
- 行业目录：`design`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：Flex布局预览难以演示拉伸及垂直对齐

# Flex 布局：预览难以体现部分对齐选项

- 受影响工具：`tools/design/flexbox-generator.html`
- 问题：预览固定 3 个项目，公共样式给每个项目固定 54px 高度；在横向布局选择 `align-items: stretch` 时，固定高度阻止项目沿交叉轴拉伸。垂直布局预览容器只有最小高度，项目与间距可能撑开容器，使主轴对齐选项缺少可分配空间、效果不明显。以上依据 CSS 和页面源码，待浏览器复核。
- 解决方案：允许调整容器尺寸、项目数量和项目尺寸，提供可拉伸项目及不同内容高度的示例；实时标示主轴和交叉轴，并确保预览与复制代码的条件清晰一致。

## 复核失败补充（静态推导，未实测）

- 证据：`tools/design/flexbox-generator.html:124-127,284-295,303-312`。`row` / `wrap` / `stretch` 时，预览额外设置 `align-content: flex-start`，导出省略该属性；等高度容器内多行弹性容器的交叉轴拉伸条件因此不同，页面说明未列明这一差异。

## 归档说明（2026-12-03，p17 复核回迁）

**状态：待专业裁断，未改源码。**

### 复核结论
可交互演示增强（独立拉伸/垂直对齐演示）属产品设计项，需独立批次裁断。

### 剩余限制
该问题涉及设计/规则/时序口径或需真机浏览器、真机键盘、真机音频/输入法核验，本批静态源码无法自证，保留为待裁断项；未对源码做改动。

### 二次修复（2026-12-03）

**复核范围**：本卡原「待专业裁断」条目对照当前源码二次核验；原“待裁断”文本与结论保留。

**仍保留裁断**：设计规则/预设与收藏、历史快照时序、取色/合成口径、无障碍名称待专项核验。本批未改源码，继续待专业裁断；验证：`node scripts/verify_design_calc.js` 501/501，基线未下降。

---

## 分片3保留记录（2026-12-24，fix/review-shard3）

- 保留原因：设计规则/预设与收藏、历史快照时序、取色/合成口径、无障碍名称待专项核验，本批未改源码。
- 已核对源码位置：`tools/design/flexbox-generator.html`（见卡内历次源码定位）。
- 基线 verify：`node scripts/verify_design_calc.js` 540/540 全绿（无回归）。
- 未覆盖/待裁断：基线 verify 保持。
## 主Agent复核修正（2026-12-25）

- 复核源码 `tools/design/flexbox-generator.html`：卡面两项问题均已落地——`.flex-prev .fp-item` 已为 `height:auto`，项目高度改用 `min-height`，`align-items: stretch` 可正常拉伸；预览容器固定 `height: prevH`（默认 240、范围 160–420），垂直方向的 `justify-content` 有可分配主轴空间；新增仅预览控件 `prevH` / `itemCount`（1–6）/ `itemH`（24–120），各项目以不同高度比例展示基线差异；页面与导出代码均不含 `align-content`，预览与导出一致性由页内 `fp-note` 明示“容器高度、项目数量与基准高度只影响预览，不写入上方 CSS”。
- 回归：`scripts/verify_design_calc.js` 新增 `FLEXGEN` 用例：column + stretch + space-between + prevH=320 + 6 项目 + itemH=60，断言预览含 `height:320px`、6 个 `.fp-item`、主轴/交叉轴标注且无 `align-content`，导出 `__flexCss` 不含 `height` / `align-content`；row + wrap + stretch + 4 项目同理；并静态断言 `height:auto` 与 stretch 说明文案存在。`node scripts/verify_design_calc.js design/flexbox-generator` 通过；`python _build.py` 重建完成。
- 未覆盖：未在真实浏览器中逐像素测量 baseline 对齐与 wrap 多行交叉轴拉伸的渲染差异（源码层面已移除 `align-content` 差异并保留明确说明）。
