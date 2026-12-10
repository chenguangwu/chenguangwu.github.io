# 2026-12-11 第321批：贷款尾差明细与菜品定价范围/复制快照

## 原问题
- `tools/finance/loan-amortization.html`：提前还款后余额 ≤0.01 时，未来明细循环 `bal > 0.01` 不生成最后还款行，明细与本金守恒可能不一致。
- `tools/restaurant/menu-pricing.html`：输入控件限 1–95，计算接受 0–98.99，提示又写 0–98；先有效后非法再复制仍能复制旧结果。

## 修复位点
- 贷款摊销：三种未来明细循环条件改为 `bal > 1e-9`，保留 0.01 以下尾差还款行，末期结清不再丢行。
- 菜品定价：毛利率控件统一为 `min=0 max=98 step=0.1`；计算校验改为 `<98`，提示明确 0–98%、接近 98% 敏感、100% 分母为零；`calc()` 开头先清空 `__menuValidText`，任何提前返回都不再保留旧可复制结果。

## 验证证据
- `node scripts/verify_finance_calc.js` 979/979；`verify_restaurant_calc.js` 39/39；`verify_pet_calc.js` 64/64；`verify_edu_calc.js` 525/525。
- Puppeteer：菜品定价 60% 有效复制文本 54 字，改 200% 后 `__menuValidText` 清空、结果区显示 0–98% 提示，无 pageerror。
- `python _build.py` 完成，`bal > 1e-9` 三处与 `max="98"`、开头清快照均存活。

## 未覆盖
- 贷款提前还款的合同结清精度与费用口径未做金融专业核验；菜品毛利率 98% 上限为页面业务口径，非数学上限。
