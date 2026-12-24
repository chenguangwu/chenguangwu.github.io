# Code128 条形码修复任务

- 工具页：`tools/it/barcode-code128.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-14-it-第605批-Code128描述元数据

# Code128：描述/OG/Twitter/WebApplication 仍称「选择单一 A、B 或 C 子集」

- 卡名：`Code128条形码-GS1说明与导出判定`
- 工具：`tools/it/barcode-code128.html`
- 数据源：`i18n/tools/it.json`

## 复核定位
正文、FAQ 与 JSON-LD 子集条目已经改成「C 用于偶数位纯数字 / B 用于 ASCII 32–127 / 含控制字符时 A/B 动态切换」，导出与状态守卫也在位；但页面 `description`、`og:description`、`twitter:description`、WebApplication `description` 仍取自 `i18n/tools/it.json` 的旧 intro：`工具选择单一 A、B 或 C 子集…`，与库能力及正文冲突。

## 修复位点
`i18n/tools/it.json` 的 `barcode-code128`：
- zh-CN `intro`：改为「按输入自动选择子集（偶数位纯数字用 C，ASCII 32–127 用 B，含控制字符时在 A/B 间动态切换），自动计算校验符并可导出图片」；
- en-US `intro`：`automatic subset selection (C for even-run digits, B for ASCII 32-127, dynamic A/B switching for control characters)`。
构建据此重算 description / og / twitter / WebApplication。

## 验证证据
- 新增 `C128META`：读取 `i18n/tools/it.json`，断言 zh intro 不含「单一 A、B 或 C」且含「自动选择子集」，en intro 含 `automatic subset selection`（旧文案 ⇒ BAD）。
- 构建后页面 `description` / `og:description` / `twitter:description` / WebApplication `description` 均为新口径（grep 复查）。
- `node scripts/verify_it_calc.js` 全行业 3226/3226 通过。

## 剩余限制
- 编码库本体（`js/barcode-lib.js`）的 A/B 动态切换、静区/条宽/打印尺寸与实物扫码仍需标准与真机核验（原卡「待核验」项保留）。

---

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/barcode-code128` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
