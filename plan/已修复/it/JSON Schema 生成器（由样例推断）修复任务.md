# JSON Schema 生成器（由样例推断）修复任务

- 工具页：`tools/it/json-schema-generator.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-14-it-第602批-JSONSchema时区偏移

# JSON Schema：时区偏移未校验范围，推断结果会拒绝原样本

- 卡名：`JSONSchema日期格式推断会拒绝原样本`
- 工具：`tools/it/json-schema-generator.html`

## 复核定位
`isDateTime()` 只校验日期与时分秒，时区仅按 `(Z|[+-]\d{2}:\d{2})` 的形状匹配：
`2026-01-01T12:30:00+99:99` 形状合法但不是 RFC 3339 时间，仍被推断为 `format:"date-time"`；启用格式校验时生成的 schema 会拒绝生成它的样本。

## 修复位点
`isDateTime()` 增加偏移范围校验：非 `Z` 时取 `±HH:mm` 的时、分，要求 `HH ≤ 23`、`mm ≤ 59`，否则返回 false（保留普通字符串类型）。

## 验证证据
- 同批 `57/57` 通过。
- 新增 `JSTZOFF`：`isDateTime` 对 `+99:99`⇒false、`+05:30`⇒true、`Z`⇒true、`+23:59`⇒true（修复前首项为 true ⇒ BAD）。
- 既有 `DATECHK`（非法日历日/缺时区不标 format）回归通过；第 806 批负数/`__proto__` 用例不受影响。
- 构建后 grep 确认 `tz !== 'Z'` 分支存活（第 537 行）。

## 剩余限制
- 闰秒（`:60`）与 `-00:00` 语义未断言；未接独立 JSON Schema 格式验证器做端到端回读。

---

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/json-schema-generator` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
