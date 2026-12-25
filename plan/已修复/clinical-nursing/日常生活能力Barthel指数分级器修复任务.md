# 日常生活能力Barthel指数分级器修复任务

- 工具页：`tools/clinical-nursing/barthel-index.html`
- 行业目录：`clinical-nursing`
- 汇总来源卡片：6 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-01-clinical-nursing-第29批-胃管SEO承诺-Barthel初始未评估-完整复制-低分措辞-英文动态

# 2026-12-01 clinical-nursing 第 29 批

## 本批卡片（5）
1. 胃管深度-SEO承诺提升安全性缺少证据
2. Barthel评分-普通复制缺少十项评分依据
3. Barthel评分-低分描述误称所有项目完全依赖
4. Barthel评分-默认满分可被当作真实评估
5. Barthel评分-英文交互选项和结果动态生成中文

## 实际改动
- `gastric-tube-depth.html`：SEO/OG/Twitter/Schema 描述由“提升置管一次到位率与安全性”改为“按 NEX 或身高公式估算、提供位置确认提示；不保证置管成功率或临床安全性”；同步改 `i18n/tools/clinical-nursing.json` intro 与 `i18n/guides/gastric-tube-depth-guide.json` 英文，构建后元数据生效。
- `barthel-index.html`：
  - 十项初始/重置改为 `null` 未选择，总分显示 `—`、等级“未评估”，不生成门诊记录，复制与导出被阻止；新增“示例试算（满分）”按钮，示例态显示“示例：完全自理”并明确“试算示例，非真实评估”。
  - 复制拆为“复制完整评估”（含十项名称、选项、分值、总分、等级、时间）与“复制简洁版”（仅总分/等级/时间），按当前语言输出。
  - 0–20 分描述改为“总分处于完全依赖区间，但并非每一项都完全依赖；请按条目明细核对”，不再断言所有 ADL 完全依赖；EMR 同步。
  - 十项名称与全部选项新增英文 `nameEn` / `textEn`，渲染、未选占位、复制、门诊记录按当前语言动态生成。

## 校验
- 分类 verify：**206/206**（新增 6 条：Barthel 初始未评估、示例标注、完整/简洁复制、低分措辞、英文动态；胃管 SEO）。
- 真机（Chrome headless，2 页 6 项）：**6/6**
  1. 初始 `— / 未评估`，复制被阻止并提示先完成 10 项。
  2. 示例按钮：`示例：完全自理` + “试算示例，非真实评估”。
  3. 完整复制 10 条编号明细，简洁版无条目明细。
  4. 全 0 分描述含“并非每一项都完全依赖”，无“所有ADL完全依赖”。
  5. `?lang=en-US`：`Feeding / Not set / Fully dependent / 0 pts`，无中文残留。
  6. 胃管 meta 不含“提升置管一次到位率与安全性”，含“不保证置管成功率或临床安全性”。
- 英文探针：2 页，残留 **0 页**。
- `python3 _build.py`：两次构建通过；gastric meta 复核为改写后文本。
- `_test_static.py`、`_audit_links.py --check`、`_audit_assets.py --check`、`check_inline_js_syntax.js`、`audit_zh_data_restore.py`、`audit_inline_marker_placement.js`：全部通过。

## 未覆盖/说明
- 全量 `run_gates.py` 与 `git push` 按用户要求等待明确通知，本批仅本地提交。
- Barthel 英文态仅真机抽测 `?lang=en-US` 的十项与进食选项；未逐项点击 10 项英文分支。
- 胃管 SEO 仅改描述性文案，未改变计算与量表内容；NEX/直测命名沿用第 28 批口径。

## 复核失败（静态源码）

- `tools/clinical-nursing/barthel-index.html:394-404` 英文态评分结果仍写中文等级及说明，例如满分显示“完全自理”，与英文动态承诺不符。量表内容须专业核验。
- 本次为静态复核，未运行项目代码或作验收结论。

- 补充复核：`guides/gastric-tube-depth-guide.html:7,14,16,25,74,76` 及 `i18n/guides/gastric-tube-depth-guide.json:5` 仍承诺提升置管成功率与安全性，与本卡指南同步记录不符。临床措辞须专业核验。

## 静态复核失败补充

`tools/clinical-nursing/barthel-index.html:188-192,399` 页面静态说明仍将 0–20 分称为所有 ADL 完全依赖，与动态结果及原卡避免推断所有项目均为零的要求矛盾。临床表述须专业核验。

### 复核处置（2026-12-03）

- **处置分类：保留裁断（专业/口径）**
- **判定依据：** ## 复核失败（静态源码）；`tools/clinical-nursing/barthel-index.html:394-404` 英文态评分结果仍写中文等级及说明，例如满分显示“完全自理”，与英文动态承诺不符。量表内容须专业核验。；本次为静态复核，未运行项目代码或作验收结论。；补充复核：`guides/gastric-tube-depth-guide.html:7,14,16,25,74,76` 及 `i18n/guides/gast
- **去向：** 留 `plan/复核失败/` 原位，未移动、未改工具源码；本批注为静态诊断，未逐条真机复现。

---

## 来源卡片 2：2026-12-01-clinical-nursing-第30批-Barthel趋势显式保存-清除入口-相同总分-焦点语义-英文导出

# 2026-12-01 clinical-nursing 第 30 批

## 本批卡片（5）
1. Barthel评分-本地趋势记录缺少清除入口
2. Barthel评分-选项重绘丢失键盘焦点
3. Barthel评分-英文导出和病历缺少英文选项明细
4. Barthel评分-相同总分的复评未进入趋势
5. Barthel评分-逐项修改被当作多次评估趋势

## 实际改动
- `barthel-index.html`：
  - 趋势改为“显式保存”：逐项选择只更新草稿，不再自动写 `__tbn_barthel`；新增“保存本次评估到趋势”，保存总分、等级、时间与十项分项快照；`calc()` 只渲染历史，不写历史。
  - 新增“清除本地趋势”：删除 `__tbn_barthel`，并尝试调用 `TBKit.history.clear()`，随后重渲染并提示“已清除本地 Barthel 趋势记录”。
  - 趋势渲染改为“暂无已保存评估”空态；相同总分复评各追加一条记录，最多保留 30 条。
  - 选项按钮加 `role="radio"` / `aria-checked`，容器加 `role="radiogroup"` 与 `aria-label`；`renderItems()` 记录当前焦点 `data-key/data-val`，重绘后聚焦同一按钮。
  - 英文 CSV 导出改用 `nameEn` / `textEn`；英文病历的 `optEn` 映射改为按“条目_分值”存英文选项与分值，十项均输出实际英文选项。

## 校验
- 分类 verify：**211/211**（新增 5 条：显式保存、相同总分两条记录、清除趋势、焦点/单选语义、英文导出与病历；含源码守卫）。
- 真机（Chrome headless，1 页 6 项）：**6/6**
  1. 十项逐项选择后趋势 0 条；点保存后 1 条。
  2. 两次同总分（均 5 分）但进食/洗澡组合不同，趋势 2 条且分项快照不同。
  3. 清除后 2→0，显示“暂无已保存评估”。
  4. 刷新后仍 0 条。
  5. 键盘聚焦“进食 0 分”并点击后，重绘后焦点仍在该按钮，`radiogroup` 与 `aria-checked=true` 存在。
  6. `?lang=en-US` 全 0 分：病历含 `Fully dependent` 无中文；CSV 11 行（10 项+合计）全英文选项。
- 英文探针：2 页，残留 **0 页**（补“保存本次评估到趋势/清除本地趋势”两条词典后复跑）。
- `python3 _build.py`：两次构建通过。
- `_test_static.py`、`_audit_links.py --check`、`_audit_assets.py --check`、`check_inline_js_syntax.js`、`audit_zh_data_restore.py`、`audit_inline_marker_placement.js`：全部通过。

## 未覆盖/说明
- 全量 `run_gates.py` 与 `git push` 按用户要求等待明确通知，本批仅本地提交。
- “患者隔离”未实现独立患者档案：仍依赖使用者及时清除趋势，未保存任何患者身份字段。
- `TBKit.history.clear()` 仅在存在该 API 时调用；本页自身趋势已确保删除。
- 屏幕阅读器仅验证 ARIA 属性，未做真实读屏软件测试。

## 复核失败（静态源码）

- `tools/clinical-nursing/barthel-index.html:585-590,605-614` 评估写入同一本地键，没有患者隔离；不同患者共用浏览器会混入同一趋势，未满足原卡要求。临床内容须专业核验。
- 本次为静态复核，未运行项目代码或作验收结论。

## 静态复核失败补充

`tools/clinical-nursing/barthel-index.html:618-623` 清除本地记录时吞掉存储异常，仍提示已清除，无法正确反馈清理失败。

## 静态复核失败补充

- `tools/clinical-nursing/barthel-index.html:455,493-501` 英文病历仅显示题号、英文选项和分值，缺少英文项目名；例如进食项显示 `Q1 Independent (10 pts)`，未满足原卡要求同时列出项目、实际选项和得分。

### 复核处置（2026-12-03）

- **处置分类：保留裁断（专业/口径）**
- **判定依据：** ## 复核失败（静态源码）；`tools/clinical-nursing/barthel-index.html:585-590,605-614` 评估写入同一本地键，没有患者隔离；不同患者共用浏览器会混入同一趋势，未满足原卡要求。临床内容须专业核验。；本次为静态复核，未运行项目代码或作验收结论。；## 静态复核失败补充；`tools/clinical-nursing/barthel-index.html:618-623` 清除本地记录
- **去向：** 留 `plan/复核失败/` 原位，未移动、未改工具源码；本批注为静态诊断，未逐条真机复现。

## 再次复核失败（2026-12-03，静态）

- `tools/clinical-nursing/barthel-index.html:590-593,614-619` 看似按 `biPatientTag` 筛选并保存趋势，但当前页面没有定义该 id 的控件；因此取不到标识时均使用“默认”，不同患者依次保存仍会混入同一趋势。此项不满足原卡要求的患者隔离方式。临床使用须专业核验，未运行页面。

---

## 来源卡片 3：2026-12-05-clinical-nursing-第425批-Barthel按评估对象清除趋势

# fix(clinical-nursing): Barthel按评估对象清除趋势

## 原问题
- 提交 `31ef92bc93`（2026-12-05 18:44），批次 425：fix(clinical-nursing): Barthel按评估对象清除趋势
- 具体反例以提交 diff 和对应 `plan/复核失败/` 原卡为准；本记录按提交可证范围补记，不臆造细节。

## 修复位点
- `tools/clinical-nursing/barthel-index.html`

## 验证证据
- `scripts/verify_clinical-nursing_calc.js`
- 归属文件：工具页 1、指南 0、i18n 0，总改动 2 个文件。
- 当时完整构建/门禁输出未留档，本补记不声称全量门禁通过；收口时统一补跑。

## 剩余限制
- 提交范围外的专业口径、真机交互或未覆盖边界，以原卡剩余项为准。

---

## 来源卡片 4：2026-12-05-clinical-nursing-第426批-Barthel清除按钮文案与行为对齐

# docs(clinical-nursing): Barthel清除按钮文案与行为对齐

## 原问题
- 提交 `432776ba3f`（2026-12-05 18:51），批次 426：docs(clinical-nursing): Barthel清除按钮文案与行为对齐
- 具体反例以提交 diff 和对应 `plan/复核失败/` 原卡为准；本记录按提交可证范围补记，不臆造细节。

## 修复位点
- `tools/clinical-nursing/barthel-index.html`

## 验证证据
- 提交未包含 verify 脚本变更；当时验证输出未留档
- 归属文件：工具页 1、指南 0、i18n 1，总改动 3 个文件。
- 当时完整构建/门禁输出未留档，本补记不声称全量门禁通过；收口时统一补跑。

## 剩余限制
- 提交范围外的专业口径、真机交互或未覆盖边界，以原卡剩余项为准。

---

## 来源卡片 5：2026-12-14-clinical-nursing-Barthel匿名标识隔离

# Barthel 评分：空对象标识仍可能混入同一趋势

`tools/clinical-nursing/barthel-index.html` 已提供对象标识并按其筛选趋势，但 `saveAssessment()` 将空标识统一回退为“默认”；不同患者未填写标识时仍混入同一趋势。原记录要求避免跨患者混合，当前仅在用户正确填写不同标识时成立。

建议保存趋势前要求非空的本地匿名标识并说明隔离边界，避免收集不必要的身份信息；对旧默认数据提示无法判定归属，验证跨对象切换和清除。静态检查；clinical-nursing 定向校验 19/19，未实测存储。

## 专业裁断
- 不同评估对象的 Barthel 趋势必须按非空本地匿名标识严格隔离；原 `saveAssessment()` 把空标识回退“默认”，会让未填标识的不同患者混入同一趋势，已取消回退：空标识禁止保存并聚焦提示。
- 页面标签/占位/说明改为要求本地匿名编号（如 A-01），明确勿填真实姓名/住院号；查看与清除趋势同样要求非空标识，并只按精确 p===tag 过滤。旧版 p 为空或“默认”的历史无法判定归属，不并入任何对象趋势，在趋势区提示数量。
- verify 新增 BIEMPTYTAG/BILEGACY 探针，342/342。

---

## 来源卡片 6：Barthel评分-单选组方向键与焦点待核

# Barthel 评分：自定义单选组缺少方向键操作

`tools/clinical-nursing/barthel-index.html` 重绘后恢复焦点并使用 `radiogroup`、`radio` 和 `aria-checked`，但按钮未实现单选组方向键与焦点管理；全部选项仍是 Tab 焦点。语义与常见单选键盘交互不一致。

建议采用原生单选控件或实现单选组方向键和焦点规则，验证各项选择、重绘及读屏。静态检查；clinical-nursing 定向校验 19/19，未做键盘或读屏实测。

## 修复记录（2026-12-10，第172批）

- `tools/clinical-nursing/barthel-index.html` 的 `role=radio` 选项组改为 roving tabindex：仅当前选中项（未选时首项）为 `tabindex=0`，其余 `-1`。
- 新增 `barthelKey(event, btn)`：Left/Up 与 Right/Down 循环切换并选中，Home/End 跳首尾，Space/Enter 选中；移动后同步 tabindex、聚焦新项并调用 `click()` 重算，重绘后既有焦点恢复继续生效。
- `scripts/verify_clinical-nursing_calc.js` 新增 BARTKBD 源码守卫；clinical-nursing 311/311，exit 0。

---

## 本轮静态复核失败

- 来源卡 5 承诺旧版标识为空或“默认”的记录不并入任何对象趋势。`tools/clinical-nursing/barthel-index.html:628-637` 虽将 `p === '默认'` 判为无归属旧记录，筛选当前趋势时却仍使用 `h.p === tag`；用户输入匿名标识“默认”即可看到这些旧记录。`:648-658` 也允许按该标识保存新记录，进而混合。静态推导，未运行页面；临床应用需专业核验。

## 复核重做记录（2026-12-24，分片1 独立核实）

未修改，保留在 `plan/复核失败/clinical-nursing/`。
原因：核实 `barthel-index.html:628-633,658-660`：趋势筛选仍用 `h.p===tag`，用户输入匿名标识「默认」仍会混入旧记录、保存也允许该标识，原卡失败项仍在。
本轮仅跑基线：`node scripts/verify_clinical-nursing_calc.js` 354/354 通过（既有用例，不代表本卡残留项已修）。

---

## 第139批复核记录（2026-12-25，主 Agent 单线）

- 保留旧标签“默认”禁止保存、清除，趋势筛选排除 legacy（即使输入“默认”也不显示旧记录），清理容量统计按精确标识，新增 BIRESERVED 探针。
- `node scripts/verify_clinical-nursing_calc.js` 358/358 全绿，内联 JS 语法检查与 `_build.py` 通过。
