# 酒精度换算：合法零糖度不能正确回显

`tools/food/wine-alcohol-converter.html` 已按单位检查 SG 0.9–1.2、Brix/Plato 0–30 并对越界清除旧结果，food 定向 verify 7/7 通过；范围依据仍需专业核验。

静态复核发现边界问题：输入 0 Brix 或 Plato 合法，`toSG` 得到 1，`sgToBrix` 却对 `sg <= 1` 返回 null，结果把两个糖度显示为“—”，并称含酒精不适用。已知输入为零糖度时不应丢失该值或据 SG=1 断言酒精存在。应区分源单位已知的零糖度与仅凭 SG 无法判断的发酵液，在相关转换中保留已知值，并覆盖零、区间上下界及往返换算。未进行浏览器或公式标准核验。

进一步复核：`calcABV()` 对发酵后 SG 大于 1 同样调用纯糖溶液模型反推糖度，未考虑该发酵液也可能含酒精；仅用 SG 是否大于 1 不能判定模型适用。标准引据表虽明确标注酒精表和残糖计算未实现，但实际 Balling 公式只写「家酿经验估算」，未给可核验来源及详细适用范围。应区分纯糖液与含酒精发酵液的转换，明确发酵后读数及酒精修正限制，并补充可核验公式来源；复查中英文与结构化内容。`node scripts/verify_food_calc.js wine-alcohol-converter`：7/7，本次未用浏览器。

## 专业裁断（第787批，2026-12-16）

依据酿造化学通行公式与文献裁断（Balling 真实浸出物关系经 De Clerck 整理，Michael L. Hall 1995 Zymurgy “Brew by the Numbers” 拟合）：ABW% = 76.08×(OG−FG)÷(1.775−OG)，ABV% = ABW%×FG÷0.794（0.794 为 20°C 乙醇相对水密度）；简化式 ABV%=(OG−FG)×131.25。来源表与 FAQ/deepdive 明确标注文献与近似性质、精确值需蒸馏酒度计或实验室分析。

样品区分与边界：
- 单位转换：源单位 Brix/Plato 的 0 是合法已知零糖度，保留 0 并得 SG=1.0000；仅凭 SG≤1 无法区分纯水与含酒精发酵液，仍显示“—”不断言酒精。
- 酒精度页 OG 按未发酵纯糖液反推糖度（SG=1 时记 0）；一旦产酒精（OG>FG）FG 是水-乙醇-残糖混合液，不再用纯糖 SG 模型反推 FG 的 Brix/Plato（标“—”并说明残糖需折光仪+酒精修正或化验）；若 FG 源单位本就是 Brix/Plato 则保留用户输入（含合法 0）。
新增 WINEZERO / WINEFGMIX / WINEKNOWN0 verify 用例并更新 FAQPage JSON-LD、简介、notes、deepdive 与英文第三层字典。验证：food 227/227；EN 探针 0 残留。
