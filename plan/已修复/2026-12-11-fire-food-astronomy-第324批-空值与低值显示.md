# 第324批：喷淋空值、烹饪微小值、哈勃低值显示

- 日期：2026-12-11；范围：fire-rescue / food / astronomy / metalwork（移裁断）。
- `tools/fire-rescue/calc-time-response.html`：`num()` 空串或非有限值返回 `NaN`，`calc()` 首段统一校验五个温度/RTI/气流字段；空值提示「请填写全部温度、RTI 与气流速度（0℃ 为合法值，空值不按 0 计算）」并清空结果快照，0℃ 仍合法。
- `tools/food/cooking-converter.html`：`__ckRawNum()` 由固定 6 位小数改为 12 位有效数字，`0` 单独返回 `'0'`；微小换算值不再显示为 0。
- `tools/astronomy/hubble-redshift-distance.html`：新增 `fmtBillionLy()`，主结果与明细表的十亿光年字段统一调用；0 显示 `0.0000`，绝对值小于 `0.0001` 用四位科学计数（如 `1.3970e-5`）。
- `tools/metalwork/thread.html`：首选攻丝转速与主结果 `vc` 不一致、铣削按公称直径而非刀具直径，属工艺专业口径，未硬改；卡片 `git mv` 至 `plan/待裁断/螺纹加工-首选转速与工艺方法口径待工艺核验.md` 并登记 `plan/待裁断清单.md`。
- 验证：`node scripts/verify_fire-rescue_calc.js` 64/64、`verify_food_calc.js` 206/206、`verify_astronomy_calc.js` 52/52；`python _build.py` 后三页关键串存活。
- Puppeteer：喷淋清空初始温度后点计算，显示空值提示且 `lastSummary` 为空、无 pageerror；哈勃 z=0.000001、H0=70 时十亿光年字段为 `1.3970e-5`。
- 删除卡片：喷淋RTI-空温度被当作零、烹饪换算-数字输入微小结果仍被归零、哈勃距离低值十亿光年仍显示为零。`plan/复核失败/` 由 962 降至 958（移出 1 张待裁断）。
