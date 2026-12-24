# CRC、矩阵乘法与向量点积复核失败

复核为源码静态分析及 Node 中运行页面原函数；未做浏览器、实际下载、CRC 外部标准或移动端核验。

## CRC

`tools/it/crc-calculator.html:367-370,393-412,437-455,471-478` 已具备空字节独立计算、自定义字段校验、清除错误、预设重算及读取结果卡片的修复；FAQ 与结构化内容已说明 HMAC/签名。剩余 `:538-575` 一秒节流直接丢弃变更，没有尾随记录，导出仍取历史表，未明确当前结果与历史，快速调整后可能导出旧记录。

方案：保存最终有效计算状态，区分当前 CRC 结果与历史导出，按输入模式、算法与参数结构化记录；验证空字节、预设连续切换、各语言及实际 CSV，标准向量另行核验。

## 矩阵乘法

`tools/it/matrix-multiplier.html:280-290,324-330` 已逐格拒绝空白与非有限输入、接受显式零并阻止缺项历史。Node 运行页面 `getM` 验证空白拒绝、0 接受；运行页面 `calculate`（模拟已构建 1×1 矩阵）输入 `1e200 × 1e200`，乘积溢出，`:297,330-347` 将非有限结果显示为“—”，仍带结果标题，历史阻止标志为 false。原卡要求异常大数验证尚未闭合；浏览器及实际写入历史未测。

方案：计算每项和中间值后检测溢出，明确提示无法表示并阻止成功结果和历史，或使用可验证的大数方案；测试双矩阵空值、0、科学计数、乘积及求和溢出。本次复核确认 `fmt` 对非有限值仍显示“—”，上述问题尚存。

## 向量点积

`tools/it/vector-dot-product.html:286,301-315` 仍直接平方求模及计算点积，未缩放；Node 模拟输入 A=B=(1e-200,0) 运行页面 `calculate`，输出“零向量没有确定方向”，而两向量实际非零且夹角应为 0°。普通小量 `1e-7` 的原修复不能覆盖浮点下溢，其他上溢边界亦需核验。

方案：按最大分量缩放或稳定归一化计算模长、夹角及投影，仅实际全零向量判无定义；不可表示的点积显式提示范围，验证同向、反向、正交、极小和极大输入。


---

## r20a 处置记录

**改动**
- `tools/it/vector-dot-product.html`：模长按最大分量缩放后再求平方和（避免极小分量平方和下溢为 0、极大分量平方和上溢）；夹角余弦改由单位向量点积求得，避免原始点积与模长乘积同时下溢导致 0/0。同向极小向量 (1e-200,0) 正确给出 cos=1、θ=0°。
- `tools/it/matrix-multiplier.html`：乘积矩阵逐项检测非有限值；出现上溢/下溢结果即判失败、置历史阻止标志并提示超出可表示范围，不再把 Infinity/NaN 以「—」作为成功结果展示。

**证据**：`verify_it_calc.js` vector-dot-product 9/9、matrix-multiplier 7/7 通过（含 VDPSCALE 输出断言与 MXOVFL 源码探针）；`check_inline_js_syntax.js` 全过。

**残留（如实保留）**：
- CRC 页一秒节流直接丢弃变更、无尾随记录；导出仍取历史摘要表而非当前完整结果，当前结果与历史导出的结构化区分未做。
- 矩阵/向量未做浏览器真机、实际 CSV 下载与 CRC 外部标准核验；超大数稳定方案（BigInt/高精度）未引入。

## 收口记录（2026-12-22，第676批）

- 遗留项：CRC 计算器导出仍取历史摘要表，且一秒节流对快速连续变更只丢弃不补记（尾随记录已先行存在，本批核对在位）。
- 修复位点：`tools/it/crc-calculator.html` 新增 `__crcLastRows` 当前结果缓存——`calc()` 起点重置、`renderResult()` 追加 `[算法名, 0x值]`、`clearAll()` 清空；`__crc_calculatorExport()` 改为以当前完整结果（含自定义模型卡片）生成临时 CSV 并下载 `crc-calculator-current.csv`，不再取历史摘要表；无有效结果时提示且不导出。
- 回归：`scripts/verify_it_calc.js` 新增 `CRCEXP` 源码守卫；`it/crc-calculator` 17/17；`_build.py` 成功；英文探针 it 334 页 0 残留。

## 主Agent复核修正（2026-12-25）
- 逐项核对源码：CRC 一秒节流已带尾随补记（`tools/it/crc-calculator.html` 声明 `__crcTrail`，节流窗口内 `clearTimeout` 后用 `setTimeout` 回调 `__crc_calculatorExtras()`，并在通过节流后才更新 `__crc_calculator_last=now`）；导出已改用 `__crcLastRows` 当前完整结果生成临时表并下载 `crc-calculator-current.csv`，空结果拦截、清空同步重置在位。
- 矩阵乘法乘积非有限值守卫（`MXOVFL`）与向量点积按最大分量缩放（r20a）经复核仍在位，无需重复改动。
- 回归：`verify_it_calc.js` 新增 CRCTRAIL 源码守卫（断言尾随定时器登记且 `__crc_calculator_last=now` 位于节流分支之后）；`crc-calculator`、`matrix-multiplier`、`vector-dot-product` 合计 93/93 通过。
- 残留如实说明：本次以源码静态核对与 Node 桩验证为主，未做浏览器实际 CSV 下载、外部 CRC 标准复核或 BigInt 大数方案。
