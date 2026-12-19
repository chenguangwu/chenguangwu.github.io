# 2026-12-14 cardiology 第622批：GRACE 院内页英文分支、语言重算与正文算例核对

## 处置卡
- `GRACE评分-英文动态结果及空态中文残留.md`（cards 13，grace-score）
- `GRACE院内页-英文动态明细及校验边界不一致.md`（card 16，rater-risk-3）
- `GRACE院内页-正文算例总分与计算不一致.md`（card 17，rater-risk-3）
- `JNC简化分级-输入约束与判断不一致.md`（card 24，calc-1）

## 问题与修复位点

### 1. grace-score（card 13）
- 问题：动态结果/明细/建议已有英文分支，但页面未监听语言切换，已生成结果、复制与导出不会随语言切换重算。
- 修复：在主脚本末尾注册 `document.addEventListener('toolbox:langchange', ...)`，回调内重跑 `calc()`（`calc()` 每次按当前语言取 `isEn()`，复用现有中英分支）。
- 位点：`tools/cardiology/grace-score.html` 主脚本 `__grace_scoreBoot` 之后。

### 2. rater-risk-3（card 16）
- 问题：结果面板、错误提示、明细表头、临床解读原为中文拼接，英文态残留中文；未监听语言切换。
- 修复：
  - `calc()` 顶部读取当前 `en`；错误提示、风险分层、建议、明细表头逐项补英文三元分支；
  - 注册 `toolbox:langchange` 重算；
  - 校验边界保持代码口径：年龄/心率/收缩压整数（1–120 / 1–300 / 1–300），肌酐 0.01–20 mg/dL 最多 2 位小数；控件 `min=0.01` 与代码一致。
- 位点：`tools/cardiology/rater-risk-3.html`。

### 3. rater-risk-3 正文算例（card 17）
- 问题：深读示例按页面自身分项表计算总分应为 144（年龄 61→39、心率 96→15、收缩压 118→43、肌酐 1.0→5、Killip I→0、骤停 0、ST 28、心肌酶 14；合计 144），正文写 147；院内死亡率 seg(144)=5.8%、分层高危与页面一致。
- 修复：数据源 `i18n/tools/content_deepdive.json`（rater-risk-3 示例 body）与 HTML 同步把「总分 147」改为「总分 144」；`json.dump(indent=1)` 口径保持。
- 残留限制：GRACE 分项表/模型版本本身的临床正确性未在本批专业核验，仅对齐页面既有计算口径。

### 4. calc-1（card 24）
- 问题：代码已拒绝 `sbp<90`、`dbp<60` 及 `sbp<=dbp`（相等/收缩压≤舒张压），但输入控件 `min` 仍为 50/30，与判断及错误提示不一致。
- 修复：收缩压 `min=90`、舒张压 `min=60`，与代码守卫、错误文案「收缩压 90–300 mmHg、舒张压 60–200 mmHg，且收缩压应高于舒张压」对齐。
- 位点：`tools/cardiology/calc-1.html` 两个 number 控件。
- 残留限制：JNC 简化风险矩阵来源、正常血压分支归属（cards 20/23）属专业口径，另移待裁断。

## 验证证据
- `node scripts/verify_cardiology_calc.js`：166/166 全绿（基线 164，新增：calc-1 相等读数拦截用例 `120/120` 命中「收缩压应高于舒张压」「本页不据此分级」；rater-risk-3 英文分支/语言监听源码探针 `R3EN OK`）。
- 构建后 `Select-String` 复查：`GRACE total`、`总分 144`、`min="90"`、`toolbox:langchange` 均存活于页面。
- 未覆盖：未跑真机浏览器；英文态临床建议措辞待专业复核。
