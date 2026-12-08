# 第 902 批（marketing）— CPC/CPM 去固定评级、包邮去“最优”、NPS 指标更名、ROAS 拆余额与毛利

## 本次复核失败

`marketing-roas-calculator.html` 的结果区已区分余额与毛利，但正文基础算例仍把收入减广告费称为“利润”和“净利率”，公式说明也称其为“广告费后利润率”。建议同步修正正文、算例及其数据源与三语，注明未扣货品及其他成本。本次静态复核，未验证浏览器；本汇总卡其余事项未逐项复核。

另发现 CPC 英文参照标签仍称“lower is better”，CPM 英文固定 ¥40 参照仍称“industry baseline”，均与去通用评级或非行业基准口径矛盾；建议统一三语标签为非评级参照并核对结果和导出。

## 处置卡（5 张）
1. `CPC按固定单价给出通用优劣评级.md`
2. `CPM固定评级与行业基准缺少依据.md`
3. `包邮门槛测算宣传最优与FAQ结论过度.md`
4. `NPS净推荐值绝对值误称态度分化度.md`
5. `ROAS收入减广告费误称利润与投资回报.md`

## 修复
- **CPC**：`tools/marketing/marketing-cpc-calculator.html` 删除 `<1/<3/<8` 对应“优秀/良好/一般/较高”的通用评级及历史列同级评级，改为“仅金额（不设通用优劣）”；“相对 ¥5 基准”改为“相对 ¥5 参照刻度（非评级）”，注明不构成优劣或行业排名。
- **CPM**：`marketing-cpm-calculator.html` 删除 `<20/<40/<80` 评级及历史列评级，改为“仅金额（不设通用优劣）”；“行业基准对比”改为“相对 ¥40 参照刻度（非行业基准）”。
- **包邮**：`marketing-free-shipping-threshold.html` 的 meta/OG/Twitter/WebApplication/正文/FAQ 与指南同步改为“评估给定门槛的凑单差额、增量毛利与运费，不分析订单分布、不求解最优门槛”；删除“门槛略低于平均客单价最能拉动凑单”的结论性说法。同步修改 `i18n/tools/marketing.json`、`content_deepdive.json`、`i18n/tools/en/_common.json`、`en/marketing/marketing-free-shipping-threshold.json`、指南页与指南字典。
- **NPS**：`marketing-nps-calculator.html` 将 `abs(推荐者−贬损者)/总数` 的标签由“态度分化度”改为“净推荐者差值绝对值（不衡量分化）”，英文同步。
- **ROAS**：`marketing-roas-calculator.html` 将 `收入−广告费` 明确标为“收入减广告费余额（未扣货品成本）”，`余额/收入` 标为“非利润率”，原“ROI”改为“广告费后余额/花费（非净ROI）”；新增“毛利扣广告费估算（未含其他费用）”行（毛利率已填时）；ROAS 等级改为“仅倍数（不设通用优劣）”，3x 基准改为“相对 3x 参照刻度”。收入为 0 时余额率显示“—”。

## 验证
- `python3 _build.py`：通过（`/tmp/b952.log`）。
- `node scripts/verify_marketing_calc.js`：**233/233**（`/tmp/f961.log`；同步更新 ROAS 两条旧期望：广告费后利润→收入减广告费余额、旧“较差”等级→仅倍数）。
- 英文探针 `node scripts/_en_i18n_probe.mjs --check marketing/<slug>`：CPC/CPM/NPS/ROAS 0 残留；包邮补映射后 0 残留。
