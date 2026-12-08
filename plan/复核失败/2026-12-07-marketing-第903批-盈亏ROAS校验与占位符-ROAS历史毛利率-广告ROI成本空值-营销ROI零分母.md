# 第 903 批（marketing）— 盈亏 ROAS 校验/占位符、ROAS 历史毛利率、广告 ROI 成本空值、营销 ROI 零分母

## 本次复核失败

`calc-1.html` 的 `__calc_1Snap()` 不保存空成本率，回放只覆盖已有字段：保存空成本率记录后先填 40%，再回放该记录，仍保留 40% 并重新计算净利润和盈亏。建议显式保存空值、回放时清空缺失值并兼容旧记录，验证空/0/非零回放。此结论为静态代码推导，未做浏览器实测；本汇总卡其余事项未逐项复核。

另复核 `marketing-roi.html` 时发现营销模式仍将空点击率、转化率、复购率当作 0 并计算收入和 ROI；应明确空值口径并区分明确的 0，覆盖结果、漏斗、历史及导出。此项亦为静态复核。

## 处置卡（5 张）
1. `盈亏平衡ROAS历史保存绕过参数校验.md`
2. `ROAS历史未保存毛利率导致恢复结果变化.md`
3. `盈亏平衡ROAS中文错误提示占位符未展开.md`
4. `广告ROI未填写成本率当作零并给出盈亏结论.md`
5. `营销ROI空值及零分母被当成零.md`

## 修复
- **盈亏平衡 ROAS**（`marketing-break-even-roas.html`）：保存入口与主计算共用 price/margin/currentRoas/targetProfit 校验，空值保存为 null、明确 0 保留；负数/非法值给出具体字段 toast 且不追加记录；回放 null 时清空输入。目标利润率提示由单引号字符串改为模板字符串，`${targetProfit}`/`${margin}` 正常展开。
- **ROAS 历史**（`marketing-roas-calculator.html`）：`saveHistory()` 保存 `grossMargin`（空值为 null、明确 0 保留）并校验 0–100；`loadHistory()` 完整恢复毛利率，旧记录无该字段时清空并弹出“未记录毛利率，请补填”；历史列表显示毛利率或“未记录”，并把“利润”改“收入减广告费余额”。
- **广告 ROI**（`calc-1.html`）：成本率留空不再按 0；此时只输出 ROAS、收入减广告费余额、CPA，ROI/净利润/盈亏平衡显示“需填写成本率”，并明确“无法判断净利润、ROI 与盈亏平衡”。显式 0% 仍按零成本计算。
- **营销 ROI**（`marketing-roi.html`）：营销/广告模式的必填投入、客单价、曝光/展示、点击、转化不再 `parseFloat(...)||0`；留空提示必填。ROI、ROAS、CPC、CPA、CPM、CTR、CVR 各自判断分母，分母为 0 显示“不可计算（…为0）”，明确零输入仍保留合法 0。

## 验证
- `python3 _build.py`：通过（`/tmp/b953.log`）。
- `node scripts/verify_marketing_calc.js`：**233/233**（`/tmp/f962.log`）。
- 真机桩：`calc-1` 成本率留空命中“无法判断净利润”、成本率 0 命中净利润 100.00；`marketing-break-even-roas` 40/50 命中“目标利润率 50% 不低于毛利率 40%”；`marketing-roi` 零转化命中“不可计算（转化为0）”。
- 四页 JS `node --check` 通过；英文探针 0 残留（break-even-roas、roas-calculator、calc-1、marketing-roi）。
