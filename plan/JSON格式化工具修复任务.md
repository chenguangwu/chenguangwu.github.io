# JSON格式化工具修复任务

- 工具页：`tools/it/json-formatter.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-14-it-第602批-JSON格式化CRLF列号

# JSON 格式化：CRLF 换行后错误列号偏大 1

- 卡名：`JSON格式化-回车换行错误定位不准确`
- 工具：`tools/it/json-formatter.html`

## 复核定位
`__jsonLineCol(text,pos)` 用「最后一个换行匹配的**起始**位置」作基准：`col = pos - last`。
CRLF 占两个码元，`a\r\nx` 中 x 的 pos=3、匹配 index=1 ⇒ col=2（应为 1）；LF/CR 因为只有一码元不受影响。

## 修复位点
`__jsonLineCol` 的扫描行改为 `last = mm.index + mm[0].length - 1`（取最后一个换行序列的**结束位置−1**），三种换行统一。

## 验证证据
- 同批 `57/57` 通过。
- 新增 `FMTCRLF`：直接调用 `__jsonLineCol`，断言 `CRLF|LF|CR` 三种换行下 x 都是 `2,1`（修复前 CRLF 为 `2,2` ⇒ BAD）。
- 既有 `FMTLC`（尾随逗号报行/列）、`FMTWS`（U+00A0 报第 1 行第 6 列）回归通过。
- 构建后 grep 确认 `mm.index+mm[0].length-1` 存活（第 443 行）。

## 剩余限制
- 列口径为 UTF-16 码元（emoji 占 2 列）；textarea 对换行的规范化未在浏览器实测。

---

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/json-formatter` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
