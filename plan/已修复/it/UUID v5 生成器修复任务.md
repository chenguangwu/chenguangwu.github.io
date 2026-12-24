# UUID v5 生成器修复任务

- 工具页：`tools/it/uuid-v5-generator.html`
- 行业目录：`it`
- 汇总来源卡片：2 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-09-第75批-UUIDv5异步生成代次令牌

# 第 75 批：UUID v5 异步生成用代次令牌防交叉覆盖

日期：2026-12-09

## 来源复核卡

`plan/复核失败/UUIDv5-异步生成仍会交叉覆盖.md`

## 修复位点

- `tools/it/uuid-v5-generator.html`
  - 新增代次计数 `__v5Gen`；`__v5Invalidate()`（命名空间/名称输入变化）递增代次，清空结果并使等待中的请求作废。
  - `generate()` 进入计算前取 `gen=++__v5Gen`，每次 `await uuidv5()` 返回后与收尾写界面前各比对一次；只有当前代次能更新 `output` 与 `lastCopyLines`。
  - 结果先累积到本次调用局部的 `lines`，完整成功后才一次性提交，避免半批结果污染复制列表。
- `scripts/verify_it_calc.js`
  - 新增 `V5GEN OK` 源码守卫：`generate` 必须取代次、至少两处 await 后比对、并以局部 `lines` 一次性提交。
  - 原 `V5LINES` 用例的输入改为真实两行 `example.com\nexample.org`（原先单行输入与 n=2 断言不匹配），并延后到首屏自动生成完成后再执行，避免与 Boot 并发。

## 验证

- `node --check scripts/verify_it_calc.js` 通过。
- `node scripts/verify_it_calc.js`：**3156/3156 通过**（uuid-v5 单页 10/10）。
- Puppeteer 真机：slow 请求延迟 400ms、随即发起 fast，等待 700ms 后输出与 `lastCopyLines` 均只含 fast，无 pageerror。
- `python _build.py` 通过；页面 CRLF=0，构建后仍 3156/3156。

## 限制

verify 内用源码守卫而非时序桩，异步交错由 Puppeteer 真机补充；未覆盖真实网络/极大批量下的性能表现。

---

## 来源卡片 2：UUIDv5-异步生成仍会交叉覆盖

# UUID v5：异步生成仍会交叉覆盖

- 工具：`tools/it/uuid-v5-generator.html`。
- 复核证据：`generate()` 循环内等待异步 `uuidv5()`，之后直接向共享 `lastCopyLines` 写入并在末尾覆盖 `output`；`__v5Invalidate()` 仅清空当前列表和界面，没有令等待中的请求失效，也没有请求序号。两个生成请求交错时复制列表可能混入两批，较早请求晚完成还会覆盖新结果；修改输入后旧请求也可重新显示。
- 修复建议：每次生成使用局部结果数组和递增代次，输入、预设或相关选项变化时使代次失效；仅当前代次完整成功后一次性更新界面及复制列表。
- 验证建议：控制摘要完成顺序，覆盖连续生成、输入和选项变化、失败后旧请求完成，核对输出与复制一致。依据异步源码时序推导，未浏览器实测。

## 修复侧进展（2026-12-09，第 75 批）

- 已改 `tools/it/uuid-v5-generator.html`：新增 `__v5Gen` 代次，`__v5Invalidate()` 与每次 `generate()` 递增；`await` 后及收尾写界面前均比对，仅当前代次可更新 `output`/`lastCopyLines`，结果先入本次局部数组后一次性提交。
- verify 新增 `V5GEN OK`；原 `V5LINES` 改为真实两行输入并等待首屏自动生成完成；`verify_it_calc.js` 3156/3156。
- Puppeteer：慢请求延迟 400ms 后被新请求覆盖，最终仅保留 fast，无 pageerror。
- 记录：`plan/已修复/2026-12-09-第75批-UUIDv5异步生成代次令牌.md`。

---

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/uuid-v5-generator` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
