# 黄金纯度（K金与百分比）换算修复任务

- 工具页：`tools/jewelry/convert-31.html`
- 行业目录：`jewelry`
- 汇总来源卡片：2 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-09-第21批-黄金K数历史有效性

# 第21批：黄金 K 数辅助历史改用计算状态

日期：2026-12-09
来源卡：`plan/复核失败/黄金K数换算空值及范围校验-2026-12-08.md`

## 修复内容

`tools/jewelry/convert-31.html` 的 `__convert_31Extras()` 在快照/历史记录前增加 `if (!__goldValid) return;`：

- 中文越界提示（30K、120%）不再因不含 `Invalid/must be` 等英文失败关键词而被 `__convert_31Score()` 误判为通过；
- 空值、非有限值、越界与非法单位均由主计算统一置 `__goldValid=false`，辅助历史/表格/导出只在成功换算后记录；
- 合法 0K/0% 仍正常换算并写历史。

## 验证

- Puppeteer 真机：18K 有效记录；30K → 提示“K 金数值须在 0–24K 之间”，历史行数 2→2；0K → 正常换算，历史 2→3。
- `node scripts/verify_jewelry_calc.js`：18/18。
- `python3 _test_static.py`：4663 通过 / 0 失败 / 0 警告。
- 行尾：`tools/jewelry/convert-31.html` 保持 LF。

---

## 来源卡片 2：黄金K数换算空值及范围校验-2026-12-08

# 珠宝第十六批：黄金 K 数换算空值及范围校验（2026-12-08）

## 再次复核失败（2026-12-08）

- 主计算已检查空值、有限数与源单位范围，并允许 0；复制检查 `__goldValid`。但 `tools/jewelry/convert-31.html:219-225` 的中文越界提示是“须在…之间”，不含 `:345-348` 的失败关键词；`__convert_31Extras()` 在 `:419` 用该文本评分并记录，因此中文输入 30K 或 120% 可被辅助历史/表格标为“通过”，与主结果矛盾。英文提示中的 `must be` 则被识别。
- 建议辅助历史使用计算状态 `__goldValid` 作为有效性唯一依据，避免靠本地化提示文本推断；检查历史、表格和导出的一致性，并覆盖中英文空值、上下界、越界和合法 0。
- 本次运行 `node scripts/verify_jewelry_calc.js` 18/18；以上为源码推导，未重新做浏览器或 CSV 实测。

## 涉及缺陷卡（plan/jewelry/，已 git rm）

1. `黄金K数换算空值及范围校验.md`（`tools/jewelry/convert-31.html`）

## 根因

- 取值用 `+value || 0`，空值被静默当 0 继续换算并输出 0 结论；脚本末尾的空态守卫只在初始化跑一次，拦不住之后的输入事件。
- 未按源单位做范围校验：负 K、超过 24K、负百分比、超过 100% 都被照常换算。
- 复制出口不查有效状态，无效态仍可复制错误提示。

## 改动文件

- `tools/jewelry/convert-31.html`
  - `calc()` 先取原始字符串：`trim()===''` 出空态提示并置 `__goldValid=false`，不输出 0 或结论；非有限数同样拦截。
  - 按源单位范围校验：K 金 0–24K，百分比 0–100%；越界出范围提示（随语言），不出换算结论。
  - 0 作为合法数值放行（0K/0% 正常换算）；仅成功换算后置 `__goldValid=true`。
  - `copyRes()` 查有效标志：无效态弹警告（随语言）并阻止复制。

## 回归用例

- `scripts/verify_jewelry_calc.js`：
  - GOLD1：留空 → 空态提示、不输出 0 结论（修复前空值当 0 换算 ⇒ BAD）。
  - GOLD2：30K 被 0–24K 范围拦截；GOLD3：120% 被 0–100% 范围拦截（修复前越界照常换算 ⇒ BAD）。
  - 既有合法 18K→75% 用例保留，确认范围校验不误伤合法值。
- 真机探针：空值/负 K/超 24K/超 100% 均被拦截；18K→75% 通过；0K 作为合法数值换算；英文态空态提示无中文。

## 实际跑过的校验

- `node scripts/verify_jewelry_calc.js`：15/15 通过。
- `node scripts/_en_i18n_probe.mjs --check jewelry/convert-31`：英文残留 0。
- `python3 _test_static.py`：失败 0；`python3 _audit_assets.py --check`：0 死链；`python3 _audit_links.py --check`：0 死链。

## 未覆盖面 / 留待后续

- 反向换算（目标单位取某值）与科学计数法展示沿用既有逻辑，本批未改动。


## 修复侧进展（2026-12-09，第21批）

`__convert_31Extras()` 增加 `if (!__goldValid) return;`，辅助历史/表格/导出不再靠中英文提示文本评分；中文 30K/120% 越界、空值、非有限均不写历史，合法 0K/0% 仍记录。详见 `plan/已修复/2026-12-09-第21批-黄金K数历史有效性.md`。

验证：Puppeteer 18K/30K/0K 3 项全过；`verify_jewelry_calc.js` 18/18。

---

### 本次复核记录（分片2，2026-12-24）

- **核查结论**：开放项在位，未改源码。
- **核查依据**：`tools/jewelry/convert-31.html` :250 复制出口查 `__goldValid`；:400 `__convert_31Extras()` 在快照/历史/表格/导出前 `if(!__goldValid) return`；空值/非有限/越界/非法单位置 `__goldValid=false` 不写历史，合法 0K/0% 正常换算并记录。`node scripts/verify_jewelry_calc.js convert-31` 5/5。
- **未覆盖/留限**：反向换算与科学计数法展示沿用既有逻辑；未做真机剪贴板/CSV 复测。
