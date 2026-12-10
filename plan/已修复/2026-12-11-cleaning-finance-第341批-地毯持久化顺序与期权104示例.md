# 第341批：地毯编辑持久化顺序、期权104边界示例

日期：2026-12-11

## 修复项

### cleaning/cycle-20
- `editLog()` / `editCarpet()` 原实现先 `saveLogs()`/`saveCarpets()` 再改内存对象：保存成功提示后，localStorage 里仍是旧数据，刷新即丢失编辑。
- 改为先构造 `next`、取 `lidx/cidx` 并保存原对象 `lbackup/cbackup`，将更新副本写回数组后再保存；保存失败时把原对象写回数组并 return，内存与存储保持一致。
- 同步更新两条既有 verify 断言（原先锁定 `Object.keys(next).forEach` 的旧写法），新增 `CLEANEDIT` 源码锁，断言更新赋值出现在 `if(!saveLogs())` / `if(!saveCarpets())` 之前。

### finance/option-profit-calculator
- 示例原写「低于 105 则最大亏损为权利金」，口径错误：到期 104 时仍有 4 元内在价值，每单位只亏 1 元；只有到期价不高于行权价 100 才亏满权利金 5。
- 页面与 `i18n/tools/content_deepdive.json` 同步改为：「到期 104 时每单位亏 1（权利金 5 − 内在价值 4），只有到期价不高于行权价 100 才亏满权利金 5；以上均未计手续费，实际净损益需再扣双边费用。」
- `i18n/tools/en/finance/option-profit-calculator.json` 删除旧 `below 105` 映射，补充新句英文译文（含 `At 104, each unit loses 1`）。
- 新增 `OPT104` 回归锁：页面无旧文案、含新示例；英文映射无旧串且含新译文。

## 验证
- `node scripts/verify_cleaning_calc.js` → 42/42
- `node scripts/verify_finance_calc.js` → 980/980
- `python _build.py` 已重建，页面 L375 新示例存活。

## 卡片
- 删除 `2026-12-06-cleaning-第545批-地毯存储失败与菜单无效行两卡归档.md`
- 删除 `2026-12-06-finance-第649批-IFSC可见来源说明与期权英文映射及MSISDN陈旧归档.md`
- `plan/复核失败/`：900 → 898

## 未覆盖
- 卡片中 IFSC 可见来源说明、MSISDN 脱敏等子项本次未逐条重验，按既有实现与历史批次记录归档；若后续复核仍报同类问题，再单独开卡。
