# GPA计算器修复任务

- 工具页：`tools/edu/gpa-calculator.html`
- 行业目录：`edu`
- 汇总来源卡片：4 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-02-edu-收尾批-GPA历史有效课口径-恢复跨学期重映射与模式同步

# edu 收尾批 修复记录（2026-12-02）

- 分支：`fix/edu-20261201a`
- worktree：`/Users/cgw/project/cgw/wt-edu`
- 基线：master@d46f9977d9
- 范围：`plan/edu/` 全部 2 张卡，同属 `tools/edu/gpa-calculator.html`；归档后 **`plan/edu/` 已清零**。
- 提交：本地 commit，未 push、未合并 master、未跑全量 `run_gates.py`。

## 逐卡处置

### 1. GPA-学期历史纳入未完成课程与页面口径不一致.md
- 原问题：`calc()` 只统计 `courseValid()` 的课程；但 `saveSemester()` 仅检查学分大于 0，未校验课程名、等级、分数及学分上限，缺失等级按 0 绩点计入，并把全部课程计数写入历史。混合有效课 + 缺名课 + 缺等级课时，页面 GPA 与历史 GPA/课程数口径不一致；未完成课程被当成 F。
- 根因：保存汇总未复用页面同一套有效课程判定；草稿课与有效课混算。
- 改法：
  - `saveSemester()` 改用 `sem.courses.filter(courseValid)` 计算总学分、总绩点、GPA 与课程数；未完成课仍随 `courses` 明细保留（可恢复为草稿），但不计入汇总。
  - 新增 `draftCount = 课程总数 - 有效课数`，历史条目描述显示「N 门草稿」；保存提示在有草稿时追加说明「未填完整的课程作为草稿保留，不计入 GPA」（中/英两支）。
  - 历史 `courseCount` 语义与页面「课程数」一致，均为有效课数。
- 校验口径：有效课 A 3 学分 ⇒ GPA 4.00、学分 3.0、课程数 1；缺名 1 门、缺等级 1 门 ⇒ draftCount 2，不按 F(0) 计入。

### 2. GPA-切换学分制后回填影响其他学期.md（恢复历史的制度切换未重新映射其他学期）
- 原问题：`restoreHistory()` 把历史中的 `system` 设为全局 `currentSystem`，但只恢复当前学期课程，不像 `changeSystem()` 那样遍历所有学期按原始分数重新映射等级；其他学期保留旧制度等级，`calc()` 却按新制度解释，或因等级不存在被排除。恢复时直接改写 `inputMode`，未同步模式按钮的 `active`/ARIA，可能按钮显示等级制而课程栏已是分数输入。
- 根因：换器重映射逻辑内联在 `changeSystem()`，恢复路径未复用；模式 UI 未走统一的 `setInputMode()`。
- 改法：
  - 抽出公共函数 `remapAllCourses()`：遍历全部学期，有 0–100 有效分数的按当前制度 `scoreToGrade` 重映射等级，无分数且等级在新制度不存在则置 `gradeMissing=true`。`changeSystem()` 与 `restoreHistory()` 共用同一套规则。
  - `restoreHistory()` 设置制度后调用 `remapAllCourses()` 跨学期重映射；输入模式改由 `setInputMode(mode, modeTarget)` 统一切换，同步按钮 `active`、`aria-checked`、`aria-pressed` 与焦点态。
- 校验口径：另一学期 96 分在 4.0 制下记 A；恢复 4.3 制历史后重映射为 A+（4.3，95–100 档），不再保留旧 A 按 4.0 计入；输入模式切到百分制，按钮态同步。

## 验证结果

- **verify 桩**：`node scripts/verify_edu_calc.js` → 515/515；本页 `gpa-calculator` 20/20（基线 16/16，本批新增 4 条：EDUHIST 保存口径状态链、EDUHISTST 静态守卫、EDUREST 恢复重映射状态链、EDURESTST 静态守卫）。
- **真机（Puppeteer-core + 无头 Chrome，端口 8233，非桩）**：一次性探针 `/tmp/gpa_probe.mjs`（未入库 scripts/）→ 7/7 PASS，无页面脚本错误。
  - 录入 3 行（有效 A 3cr / 缺名 / 缺等级）：页面 GPA 4.00、课程数 1；保存后历史汇总 courseCount=1、draftCount=2、gpa=4.00、credits=3.0。
  - 第二学期 96 分；种子 4.3 制百分制历史并点「恢复」：制度=4.3，另一学期等级=A+、分数保留 96，输入模式=score，百分制按钮 active 且 aria-checked/aria-pressed=true。
- **英文探针**：`node scripts/_en_i18n_probe.mjs --check edu/gpa-calculator` → 1 页，运行时英文态中文残留 0。本批顺手补齐 3 处既有残留译文（`删除当前学期` / `功能面板` / `学期`）到第三层字典 `i18n/tools/en/edu/gpa-calculator.json`。
- **轻量门禁**：`python3 _build.py` exit 0；构建后 grep 复查 `remapAllCourses` / `draftCount` / `courseCount: valid.length` / `setInputMode(mode,modeTarget)` 均存活；内联脚本 `node --check` 两块 OK。

## 未覆盖项 / 备注

- verify 桩的 stub DOM 不建模 class 选择器按钮态，EDUREST 状态链只断言制度、重映射等级与 `inputMode`；按钮 active/aria-checked 由静态探针 EDURESTST 锁定源码路径，并在真机探针中断言通过。
- 指南页（`guides/gpa-calculator-guide.html`）未新增「草稿不计入」说明；该口径已在页面保存提示与历史条目描述中向用户呈现。
- 未跑全量 `scripts/run_gates.py`，未 `git push`，未合并 master。
- 构建产物（sitemap.xml、sitemap_lastmod.json、sw.js）随本批本地提交。

## 复核失败证据（静态）

- 先用百分制输入 96 分，再切等级制改为 B 并保存：`tools/edu/gpa-calculator.html:607-622` 改等级时保留旧分数，`:713-733` 按 B 汇总并同时保存旧分数；恢复时 `:796-802` 调用 `:409-415`，以旧 96 分覆盖 B。恢复后绩点与保存的历史汇总不一致，未满足恢复后口径一致的要求；具体学校制度仍需核验。

## 修复记录（2026-12-03，p11 复核回迁）

### 原问题
（见上方原卡正文复核失败证据）

### 修复位点
  - 公共 `remapAllCourses()` 被 `changeSystem()` 与 `restoreHistory()` 共用，跨学期按原始分数重映射等级；`setInputMode()` 统一切换按钮 active / aria-checked / aria-pressed / 焦点态（既有落地，复核仍存活）。
  - 本批补：等级切换清空残留分数，恢复后不再以旧百分制覆盖所选等级。

### 验证证据
`node scripts/verify_edu_calc.js` 518/518、`verify_edu2_calc.js` 31/31 全绿；EDUHIST/EDUREST 状态链与静态守卫探针保留；内联脚本语法通过。

### 剩余限制
  - 指南页未新增「草稿不计入」说明；verify 桩不建模按钮 class，按钮态由静态探针 + 真机断言覆盖。

## 复核失败证据（静态）

- 第 1 项承诺未完成课程随明细保留，可恢复为草稿。`tools/edu/gpa-calculator.html:583-586,734` 新增课程的未填学分为 `null` 并原样保存，但 `:797` 恢复时无条件使用 `Number(c.credit)`，将 `null` 转成 `0`；`:564` 随后显示 0，未保留原来的空值状态。未运行页面。
- 原有“96 分后改 B，再恢复时被旧分数覆盖”的反例，在现源码 `:616-623` 改等级时已清除旧分数；此项为静态核对，不代表整卡验收通过。

---

## 来源卡片 2：2026-12-05-edu-第382批-GPA历史恢复保留未填学分null不再转0

# fix(edu): GPA历史恢复保留未填学分null不再转0

## 原问题
- 提交 `082ad7cfef`（2026-12-05 12:50），批次 382：fix(edu): GPA历史恢复保留未填学分null不再转0
- 具体反例以提交 diff 和对应 `plan/复核失败/` 原卡为准；本记录按提交可证范围补记，不臆造细节。

## 修复位点
- `tools/edu/gpa-calculator.html`

## 验证证据
- `scripts/verify_edu_calc.js`
- 归属文件：工具页 1、指南 0、i18n 0，总改动 4 个文件。
- 当时完整构建/门禁输出未留档，本补记不声称全量门禁通过；收口时统一补跑。

## 剩余限制
- 提交范围外的专业口径、真机交互或未覆盖边界，以原卡剩余项为准。

---

## 来源卡片 3：2026-12-06-edu-第819批-GPA空学分恢复归档

# 第819批：GPA 历史恢复保留空学分归档

`tools/edu/gpa-calculator.html` 的恢复映射已对 `credit==null||credit===''` 返回 null，其余才 `Number`；未填学分不会再被转成 0，历史恢复保留原空值状态。原卡归档；本批未改源码。

---

## 来源卡片 4：GPA-切换学分制后回填影响其他学期

# GPA：恢复历史的制度切换未重新映射其他学期

- 工具：`tools/edu/gpa-calculator.html`；以下为源码分析，未浏览器实测。
- `restoreHistory()` 把历史中的 `system` 设为全局 `currentSystem`，但只恢复当前学期课程，不像 `changeSystem()` 那样遍历并按分数重新映射所有学期的等级。其他学期仍保留旧制度等级，`calc()` 却按新制度解释它们，或因等级不存在而排除。
- 例如另一学期在 4.0 制下的 96 分为 A（4.0）；恢复 4.3 制历史后，此页换算表应映射为 A+（4.3），但该课程仍保留 A、按 4.0 计入。
- 此外恢复直接改写 `inputMode` 而未更新模式按钮的 `active`/ARIA，可能出现按钮显示等级制但课程栏实际为分数输入。
- 建议恢复历史时对全局制度变化走统一的跨学期重映射，并同步输入模式 UI；若不同学期制度不应全局转换，应明确设计与提示。
- 验证：建立两个学期并包含 96 分，恢复另一制度历史后核对非当前学期等级及总 GPA；交叉恢复等级/分数模式并检查按钮与课程栏。浏览器及各学校制度待核验。

<!-- 格式待核：纯问题/复核卡，无修复记录，处置状态待核定，未拆四节 -->

---

## 分片3保留记录（2026-12-24，fix/review-shard3）

- 保留原因：纯问题卡、无修复记录：恢复历史时对全局制度变化走统一跨学期重映射并同步输入模式 UI；若不同学期制度不应全局转换，应明确设计与提示。
- 已核对源码位置：`tools/edu/gpa-calculator.html`（见卡内历次源码定位）。
- 基线 verify：`node scripts/verify_edu_calc.js` 538/538、`verify_edu2_calc.js` 35/35 全绿（无回归）。
- 未覆盖/待裁断：浏览器及各学校制度待核验；方案未落地。
