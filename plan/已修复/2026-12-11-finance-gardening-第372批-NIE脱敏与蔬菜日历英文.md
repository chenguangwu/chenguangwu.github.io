# 第372批：NIE 默认脱敏与蔬菜日历英文导出

## 复核卡

- `plan/复核失败/西班牙NIE验证-结果回显及旧历史未清理-2026-12-08.md`
- `plan/复核失败/蔬菜日历-英文导出仍是中文.md`
- 移出：`plan/复核失败/草坪养护周期-跨休眠季排期未处理.md`

## 修复

### 西班牙 NIE `tools/finance/nie-validator.html`

- 结果区默认脱敏：输入显示首字母 + `••••••` + 末位字母，数字部分固定显示 `•••••••`，完整 9 位号码不再回显。
- 增加说明“完整号码不回显；历史与导出仅保存脱敏形式”。
- 历史与导出继续复用 `__nie_validatorResText()` 的结果文本，因此新记录只含脱敏形式；旧记录清理条件（数值段 ≥6 位或格式不符）保留。
- 长度、格式错误、校验位等提示不变。

### 蔬菜日历 `tools/gardening/plant-calendar.html`

- 新增结构化英文映射：31 种蔬菜英文名、7 个类别、12 个月份缩写。
- 新增 `__plantEn()`、`__plantName()`、`__plantMonthText()`、`__plantTemp()`：
  - `2-3月 / 8月` → `Feb–Mar / Aug`；
  - `直播` → `Direct sow`，`常年` → `Year-round`；
  - `多年生`（`days=0`）→ `Perennial`；
  - `℃` → `°C`。
- 英文态「复制结果」输出全英文清单（Sowing / Transplant / Harvest / Season length / Temp），不再混入中文提示。
- 「导出种植清单 CSV」改用同一套英文格式化函数，文件名 `planting-list.csv`；中文态保持原样。
- 隐藏导出表头移除 `data-zh`，避免导出首列为中文“分类”。

## 移入待裁断

- 草坪养护周期：休眠季起止、跨休眠季暂停/恢复与南北半球规则需园艺专业口径，页面暂按上次日期加周期并提示核对，不在本次强行定规则。

## 验证

- `node scripts/verify_finance_calc.js`：982/982（新增 `NIEMASK`，完整 `X1234567L` 不回显；原 abc123 用例改为只断言脱敏片段与长度错误）。
- `node scripts/verify_gardening_calc.js`：75/75（新增 `PLANTEN2`：`Tomato`、`Feb–Mar / Aug`、`Direct sow` 与源码英文导出路径）。
- 真机 Puppeteer 复核：`__plantExport()` 输出 `TomatoFruitFeb–Mar / Aug…`、含 `Perennial`、无 CJK；NIE 结果区只含 `X••••••L`。
- `python _build.py` 通过，构建后 grep 确认 VEG_EN / `__plantEn` / 脱敏文案存活。
- `_ux_baseline.py --gate`：全站均分 `8.68 → 8.68`，无回退。

## 收口

- 删除复核卡 2 张、移出 1 张，`plan/复核失败/` 由 806 降至 **803**。
- 本批仅本地提交，未推送。
