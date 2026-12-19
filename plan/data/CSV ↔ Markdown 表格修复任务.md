# CSV ↔ Markdown 表格修复任务

- 工具页：`tools/data/csv-to-markdown.html`
- 行业目录：`data`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：数据-Markdown转CSV空列保留与单层剥框-2026-12-08

# 数据·第六批：Markdown 转 CSV 单层剥框保留空列 + 预览/导出共享解析（2026-12-08）

## 受影响
- `tools/data/csv-to-markdown.html`

## 对应卡片
- `plan/data/Markdown转CSV重复剥离边界导致空列丢失.md`（⑨）

## 根因与修复
- 旧 `markdownToCSV` 先在调用处剥掉每行两侧管道符，再传给同样会剥两侧管道符的 `splitMdRow`，外框被剥离两次：`| | x |` 首空列被二次剥框吞掉，末列空单元格同样有丢失风险；单元格无条件 `trim()`，无视页面「去除单元格两端空白」选项；预览 `renderPreviewCSV(tableLines)` 另行重新解析，与导出可能出现两套结果。
- 修复：
  - 外框管道符只在 `splitMdRow` 内识别剥离一次；空首列、空末列、中间空列都保留为空字段，列数与表头对齐。
  - `splitMdRow(line, trimCell)` 增加空白处理开关；MD→CSV 跟随页面 `trimCells` 勾选状态，关闭时保留单元格两端空白；预览展示按裁剪后文本渲染。
  - `markdownToCSV` 解析一次得到 `header/body`，CSV 输出与 `renderPreviewCSVData(header, body)` 预览共享同一解析结果，避免显示与导出不一致。
  - 无表格结构时的提示改为双语（英文态输出英文）。
  - 转义管道 `\|` 仍在解析时还原为 `|`，往返后是单个字段，不被拆列。

## 验证
- 桩 verify：`node scripts/verify_data_calc.js data/csv-to-markdown` → 2/2（新增：首/末空列保留 `,x` / `a,`；转义管道往返 `a|b` 单字段）。
- node 复算解析：`| | x |` → `['','x']`；`| a | |` → `['a','']`；`| a | | c |` → `['a','','c']`；无外框 `a | b` → `['a','b']`；`a\|b` → `a|b`；trim 关闭时保留两端空格。
- Puppeteer 真机：
  - 三空列场景：CSV 输出 `苹果,10,` / `,8,新鲜` / `葡萄,,进口`，预览表格同构；
  - 转义管道：`a|b,c`、`x|y,z` 不拆列；
  - 关闭 trim 后两端空格原样保留；
  - CSV→Markdown 方向回归：3 列表头/分隔行/正文齐全，预览与输出一致；
  - 英文态：空列保留、结果区与预览无汉字；无业务 JS 报错。
- 英文探针：`node scripts/_en_i18n_probe.mjs --check data/csv-to-markdown` → 残留 0 页。

## UX 未回退
- 双向转换、对齐方式、表头开关、trim 开关、复制结果、示例、清空、导出明细 CSV、历史表/趋势图均保留；解析层重构未删除既有交互。

## 未覆盖
- 分隔行结构校验仅跳过标准 `:---/:---:---:` 形态；非标准分隔行按普通数据行处理（与既有行为一致）。

---
