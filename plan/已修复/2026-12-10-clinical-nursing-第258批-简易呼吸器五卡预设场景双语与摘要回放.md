# 第258批（clinical-nursing 片）：简易呼吸器 5 卡

日期：2026-12-10　行业：clinical-nursing　批次：258　修复卡 5 张
页面：`tools/clinical-nursing/bag-valve-mask.html`（+ `i18n/tools/content_deepdive.json` 算例）
补丁脚本：`scripts/apply_bvm_batch258.py`（幂等，标记 BVM-B258）

## 一、逐卡改法与验证

### 卡1：复苏预设未切换通气场景

- 现状：页面里有两套预设。页首 `data-tb="preset"` 声明式一组（成人/儿童/婴儿 CPR）由 `js/tool-kit.js` 静默赋值，不调回调、也无法设置变量维护的场景；`#bag_valve_maskPresets` 的运行时一组才带 `after` 回调切场景。用户点页首那组时，先选「转运通气」再点「成人 CPR」，结果仍按转运计算。
- 改法：删掉页首声明式预设，把 `#bag_valve_maskPresets` 宿主放到原位置，统一由 `__bag_valve_maskPresets()` 渲染（带 `after` 回调 → `selectScenario`）；三组 CPR 预设的 `values` 增加 `cprMode:'advanced'`，避免预设后仍停在「未建立高级气道」。
- 验证：`BVMPRESET` 断言页面存在 `id="bag_valve_maskPresets"` 宿主、预设含 `scenario:'cpr', cprMode:'advanced'`、且不再有 `data-tb-presets`。

### 卡2：复制/历史遗漏球囊不匹配警告与双语比例

- 现状：球囊与警告已进复制文本，但 CPR 模式的 `ratio` 固定中文（「连续通气（不计算 30:2）」），英文复制、英文历史结果、英文护理摘要都直接拼这个中文字段。
- 改法：`__bagActive()` 增 `ratioEn`（`30:2 (no advanced airway)` / `Continuous ventilation (no 30:2)`）；`copyResult()`、`__bag_valve_maskResText()`、`__emrData()` 的英文分支改用 `ratioEn`；`__bagDescEn` 补「未建立高级气道」说明的英文；英文护理提示里的年龄改用 `an adult / a child / an infant`，不再出现中文「成人/儿童/婴儿」。
- 验证：`BVMRATIO` 断言中文 `ratio` 与英文 `ratioEn` 各自正确；`BVMENHIST` 断言英文历史文本含 `Continuous ventilation (no 30:2)` 且不含任何汉字。

### 卡3：护理摘要未区分年龄与通气场景

- 现状：`__emrData()` 的 `scz.cpr` / `sce.cpr` 固定写「按高级气道建立后口径 / assumes an advanced airway」，即使选的是未建立高级气道（页面此时只提示 30:2），摘要仍称高级气道。
- 改法：按 `s.mode==='none'` 生成场景名——中文「心肺复苏（CPR，未建立高级气道，30:2 按压通气）」/ 英文 `cardiac arrest (CPR, no advanced airway; 30:2 compressions-ventilations)`；已建立高级气道时写「已建立高级气道，连续通气」。频率与潮气量沿用所选年龄的实际值。
- 验证：`BVMEMR` 在 mode=none 下断言摘要含「未建立高级气道，30:2 按压通气」且不含「已建立高级气道，连续通气」。

### 卡4：历史回放丢失通气场景

- 现状：新快照已存 `__scenario`，但旧记录没有该键时静默沿用当前场景直接重算，用户看不出结果与原记录已不一致。
- 改法：回放无 `__scenario` 时置 `window.__bagSceneUnconfirmed=true`，在 `#bagSceneWarn` 提示「该历史记录未保存通气场景（旧版本记录），已按当前场景「X」重算；引用该结果前请先确认场景」（英文同义）；未确认前 `__bag_valve_maskExtras()` 不写新历史；复制文本追加该注意事项；用户点任一场景标签（`selectScenario`）即视为确认并清除提示。
- 验证：`BVMREPLAY` 断言 `__bagSceneUnconfirmed`、提示文案与 `#bagSceneWarn` 容器均在位。

### 卡5：CPR 节拍与 30:2 并列易误解

- 现状：`:220` 已写「两种模式互斥」，但页末提示仍笼统写「CPR 时按压与通气不可同时进行」，深度解析算例又同时写「按压周期 30:2」和「每 6 秒通气一次」。
- 改法：页末提示改为「30:2 按压通气周期与高级气道建立后的连续通气互斥，不可同时按两种模式执行；按压间歇送气是 30:2 周期的一部分，不等同于同时进行」；`i18n/tools/content_deepdive.json` 的算例改为「按气道状态分述」：选已建立高级气道 → 连续 10 次/分；改选未建立高级气道 → 只提示 30:2、不提供连续节拍。
- 验证：`BVMTEXT` 断言新提示串与深度解析新算例（JSON 源）均在位。

## 二、门禁与回归

- `node scripts/verify_clinical-nursing_calc.js`：**324/324 通过**（本页 20/20，含本批新增 6 条；另同步 1 条旧用例的摘要期望串）。
- `node scripts/selfcheck_false_pass.js scripts`：`all_default=34` / `no_inputs=13` 与基线持平。
- `python _build.py` 已跑，构建后复查 `bag_valve_maskPresets`（4 处）、新提示与深度解析算例均存活。
- 未覆盖：未做真机浏览器点击预设的双语实测；预设按钮外观依赖 `js/tool-kit.js` 注入样式（页面已在原位置保留宿主，样式缺失时仅退化为默认按钮外观）；临床参数与适用条件仍待专业审定（本批只改一致性与措辞，未改频率/潮气量数值）。

删除复核失败卡 5 张：`简易呼吸器-复苏预设未切换场景`、`简易呼吸器-复制结果遗漏球囊不匹配警告`、`简易呼吸器-护理摘要未区分年龄和通气场景`、`简易呼吸器-历史回放丢失通气场景`、`简易呼吸器-CPR节拍与按压通气比例并列易误解`。
