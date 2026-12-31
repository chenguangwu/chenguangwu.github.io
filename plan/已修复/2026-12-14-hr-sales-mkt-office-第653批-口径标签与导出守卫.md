# 第653批：hr/sales/marketing/office/tax 口径标签、有效状态与示例数据

## 覆盖复核卡

- `HRIS成熟度-零分和比例误导路线建议.md`
- `招聘渠道错误提示仍可能写入历史.md`
- `sales-佣金计算-图表导出校验与封顶承诺.md`
- `ROAS收入减广告费误称利润与投资回报.md`
- `Excel公式速查-示例数据仍不足重建结果.md`
- `Excel公式速查-收藏页重绘后焦点未回到可见按钮.md`
- `折扣后计税-折扣边界及含税口径.md`（工程守卫部分，剩余待裁断）

## 问题与修复位点

1. **hris（hr/hris-zizhuyuaiduibijisuanqi.html）**：「权重占比」纠偏为「评分占比（非资源权重）」，deep-dive/FAQ/meta/en dict 全链路同步；verify 用例期望按真实计算值 35.7% 校正。
2. **stats-funnel-recruit（hr/stats-funnel-recruit.html）**：新增 `__sfrValid` 状态标记；无效/错误提示分支清空辅助结果且不写历史；extras 仅在有效快照存在时记录。探针 clicks 补 `calc()` 使有效标记置真。
3. **commission-calc（sales/commission-calc.html）**：封顶值 0 是合法封顶（`min(comm,0)=0`），旧 `cap>0` 判定把 0 当不限；封顶后各档明细按比例回配，保证阶梯表/图表/CSV 与封顶合计一致。
4. **marketing-roas（marketing/marketing-roas-calculator.html）**：「利润/净利率」口径改为「广告费后余额/收入」；FAQ 改为结合毛利率与货本判断；en dict 同步。
5. **excel-formula-reference（office/excel-formula-reference.html）**：SUMIF 补 C2:C5 销售额 300/400/400/300（East=700）；FILTER 补完整 A2:C5 表；新增 `currentPane` 跟踪，移除收藏项后焦点落到可见收藏列表首个按钮而非隐藏面板搜索框。
6. **tax-on-discount（tax/tax-on-discount.html）**：标签补「原价（不含税）」；补守卫：价格<0、折扣率 0–100、税率<0 拒绝；verify 空态用例期望同步。

## 验证证据

- `node scripts/verify_hr_calc.js` 61/61 全绿。
- `node scripts/verify_sales_calc.js` 30/30 全绿。
- `node scripts/verify_marketing_calc.js` 254/254 全绿。
- `node scripts/verify_office_calc.js` 23/23 全绿。
- `node scripts/verify_tax_calc.js` 121/121 全绿。

## 剩余限制

- 含税价模式、地区开票/折扣计税规则属政策口径，需权威依据核验（待裁断）。
- Excel 公式向导的功能范围（向导式引导）属产品边界决策（待裁断）。
