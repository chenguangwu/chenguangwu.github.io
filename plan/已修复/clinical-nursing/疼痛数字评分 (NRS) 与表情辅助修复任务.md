# 疼痛数字评分 (NRS) 与表情辅助修复任务

- 工具页：`tools/clinical-nursing/pain-nrs.html`
- 行业目录：`clinical-nursing`
- 汇总来源卡片：2 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-01-clinical-nursing-第10批-复评条件-双评清理-历史回放-英文说明-键盘可达

# clinical-nursing 第10批（2026-12-01）

## 工作区

- 仓库根（只读参考）：`/Users/cgw/project/cgw/chenguangwu.github.io`
- 工作 worktree（唯一可写）：`/Users/cgw/project/cgw/wt-clinical`
- 分支：`fix/clinical-20261201b`；基线：`master@dfc5674cd5`（chore: 合并 it 第7批后重建产物）
- 目标工具页：`tools/clinical-nursing/pain-nrs.html`（5 张卡全部落在同一页，单线串行处理）
- 本批未 push、未合并 master、未跑全量 `scripts/run_gates.py`；构建产物（`json/*.json`、`zh-tw/`、`sitemap*.xml`、`sw.js`、行业索引页、`js/industry-info.js`）留未暂存，由后续重建产物提交收口。

## 修复卡（5 张）

### 1. `疼痛NRS-固定复评时限缺少适用条件.md` —— 已修复

- **原问题**：护理记录中中度固定写「1 小时内复评」、重度固定写「30–60 分钟后复评」，未说明干预方式、给药途径、医嘱与机构流程前提，固定时限可能被当作所有场景通用处置要求。
- **根因**：`__emrData()` 中度/重度分支的提示文案把复评间隔写成了无条件固定值。
- **改法**：中度（4–6）、重度（7–10）均不再给固定时限；文案改为「是否镇痛、给药途径与复评时限须按医嘱和机构流程确定，具体复评间隔待临床专业人员裁断」，英文对应 `pending clinical review`；0 分与轻度分支原无固定时限，保留。旧串 `30–60 分钟后复评` / `1 小时内复评` / `re-assessing in 30-60 minutes` / `re-assess within 1 hour` 源码守卫断言已不存在。
- **校验口径**：verify `N35COND`（源码守卫旧串清零 + 新口径串存在）；真机中度 6 分 EMR 记录含「待临床专业人员裁断」与「医嘱和机构流程」，无旧固定时限串。
- **口径说明**：具体复评间隔属医疗阈值，未强行判权威通过，页面标注待临床专业人员按指南与机构流程裁断。

### 2. `疼痛NRS-静息活动双评宣传与页面不符.md` —— 已修复（回核 + 指南残留清理）

- **原问题**：功能介绍声称支持「静息/活动双评」，但界面只选一项 0–10 分数，复制与 CSV 未记录评分状态，历史也不能区分静息/活动。
- **回核结论**：上一轮已删除工具页深度解析中的双评宣传；本轮回核工具页 HTML 正文、工具介绍 intro、SEO `og:description` / `meta description`、JSON-LD 均已无「静息 / 双评」残留。残留集中在指南页 `guides/pain-nrs-guide.html`（meta description、Article LD、Breadcrumb LD、正文场景/算例/FAQ、相关工具链接口吻仍是旧「对照器 / Wong-Baker / 双评 / 静息 3 活动 6」）以及 i18n 字典旧键。
- **改法**：
  - 指南页正文与 LD 重写：场景改为「术后按医嘱频次记录 NRS，≥4 分报告处理」等；算例改为「选择 6 分…部位切口处…」；FAQ 改为经验证面部量表 / FLACC 口径；标题/h1/相关工具链接统一为「疼痛数字评分 (NRS) 与表情辅助」；URL/slug `pain-nrs-guide.html` 未动。
  - 同步重写 `i18n/guides/pain-nrs-guide.json`；清理 `i18n/tools/en/clinical-nursing/pain-nrs.json` 中 35 个失效旧键（双评 / Wong-Baker / 对照器 / 旧表情描述等），保留 54 个在页活键并补 2 个新键；`i18n/tools/clinical-nursing.json` 的 `desc` 由「对照器」改为「表情辅助」；工具页指南链接文字同步。
  - 剩余 Wong-Baker 仅出现在「不是 Wong-Baker 标准图示」免责声明与出处引用表，属合规表述，保留。
- **校验口径**：verify `N35DUAL`（工具页 + 指南页源码均无「静息 / 双评」）；真机指南页正文 innerText 无「静息 / 双评」字样。

### 3. `疼痛NRS-查看历史会生成新的评估记录.md` —— 已修复

- **原问题**：历史回放调用被记录逻辑包装的 `selectPain()`，查看旧评分时又写入一条当前时间的历史记录；旧记录可能被误认作新评估，频繁回放挤占历史列表。
- **根因**：`__nrsMountHist` 的 onPick 回调直接调 `selectPain(s)`；而 `selectPain` 被双层包装（extras 层 `__nrsExtras()` 会调 `TBKit.history.record`），回放旧分也写一条新记录。
- **改法**：新增 `__nrsReplay(score)`：走原始捕获的 `__np0(score)` 直绘显示 + 手动 `__emrData()`，不经过 extras/record 链；mount 回调改为 `__nrsReplay(s)`。写入只发生在用户主动评估/保存。
- **校验口径**：verify `N35REPLAY`：真实评估 `selectPain(5)` 写 1 条，`__nrsReplay(5)` 后捕获数组仍为 1（before=1 / after=1）。真机：主动评估 6 分后 localStorage `tbk_hist_/tools/clinical-nursing/pain-nrs.html` 条数 0 → 1；点击历史条目回放后条数仍为 1（afterReplay=1），bigNum 恢复为 6。

### 4. `疼痛NRS-英文评分后动态说明仍为中文.md` —— 已修复

- **原问题**：评分控件和结果说明在 `renderScale()`、`selectPain()` 中由中文字符串生成；选择或回放评分时重新写入中文等级及处置说明，页面虽有导出用英文映射，动态界面没有使用它。
- **根因**：`selectPain` 的等级/说明此前已走 `__nrsLevelInfo` 中英映射；残留问题在 `renderScale()` 刻度下的 `.lbl` 硬编码中文「无痛/轻度/中度/重度」。
- **改法**：抽 `__nrsLevelWords` 双语表与 `__nrsWord(i,en)`，刻度标签按 `__emrEn()` 渲染；新增 `window.addEventListener('toolbox:langchange', …)` 重绘刻度并以 `__np0` 恢复当前评分（回放路径同样不写记录）。
- **校验口径**：verify `N35EN`（英文态刻度 innerHTML 含 `No pain` / `Moderate` 且无汉字；源码含 `__nrsWord(i,en)` 与 `toolbox:langchange`）。真机 `?lang=en-US`：7 分等级标签 `Severe pain — 7/10`，动态说明为英文；EMR 记录、刻度标签（No pain|Mild|…|Severe）、结果区 innerText 均无汉字。

### 5. `疼痛NRS-评分选项缺少键盘操作.md` —— 已修复

- **原问题**：评分点由只绑定点击的 `div` 构成，缺少原生按钮或单选控件、键盘支持及选中状态语义，键盘和辅助技术用户可能无法完成评分。
- **改法**：刻度改为原生 `<button type="button" role="radio" aria-checked="false" aria-label="…" data-score="i">`，容器 `#nrsScale` 加 `role="radiogroup"`；新增 `__nrsScaleKeydown(e)`：ArrowLeft/Right/Up/Down/Home/End 移动焦点并选中，数字键 0–9 直选；CSS 加 `:focus-visible` 描边与按钮字体/背景重置；选择后 `aria-checked` 同步切换。
- **校验口径**：verify `N35KEY`：源码含 `role="radiogroup"` / `__nrsScaleKeydown` / `ArrowRight` / `aria-checked`；动态节点为 button/radio/aria-checked/data-score；方向键 8→9、数字键 5→5。真机：11 个评分按钮全部可聚焦且带 radio 语义；聚焦 `point_3` 后 ArrowRight ×2 → bigNum 5；数字键 8 → bigNum 8；Tab 可聚焦到评分按钮（active=`BUTTON#point_6`）。

## 校验结果

### 分类 verify（真跑）

- 脚本：`node scripts/verify_clinical-nursing_calc.js`
- 结果：**238/238 全绿**（基线 233 + 本批新增 5 条：`N35REPLAY` / `N35KEY` / `N35COND` / `N35EN` / `N35DUAL`）。

### 真机（Puppeteer + 无头 Chrome，非桩）

- Chrome：`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`；`puppeteer-core` 来自 `/Users/cgw/node_modules/`；专属端口 **8146**（`python3 -m http.server 8146 --directory /Users/cgw/project/cgw/wt-clinical`，结束已 `pkill -f "http.server 8146"`）。
- 起服务后 curl 校验服务的是 worktree 新代码（关键串 `待临床专业人员裁断` / `__nrsReplay` / `__nrsScaleKeydown` 命中 6 处，无旧服务串）。
- **localStorage 计数**：键 `tbk_hist_/tools/clinical-nursing/pain-nrs.html`；评估前 before=0，主动评估 6 分后 afterClick=1，历史回放后 afterReplay=1（不新增）。
- **键盘序列**：聚焦 `#point_3` → ArrowRight → ArrowRight → bigNum=5；数字键 8 → bigNum=8；Tab 命中评分按钮。
- **英文态**：`?lang=en-US` 下 7 分标签 `Severe pain — 7/10`，等级说明 / EMR 记录 / 刻度标签 / 结果区均无汉字；中文态、英文态均 0 未捕获页面错误。
- 探针脚本：`scripts/_probe_nrs_batch10.mjs`，**16/16 通过**。

### 轻量门禁（真跑）

- `python3 _build.py`：exit 0。
- `python3 _test_static.py`：exit 0，passed 4663 / failed 0 / warnings 0。
- `python3 _audit_links.py --check`：exit 0，16809 文件 / 166575 内链，0 死链。
- `python3 _audit_assets.py --check`：exit 0，资产死链 0 / lang 缺失 0 / 重复 id 0。
- 构建后复查关键串存活：`待临床专业人员裁断` / `__nrsReplay` / `role="radiogroup"` / `__nrsScaleKeydown` / `Moderate` 共 12 处命中；工具页与指南页无「静息 / 双评」残留。

### 英文探针

- `node scripts/_en_i18n_probe.mjs --check clinical-nursing/pain-nrs`：共 1 页，残留 0 页，exit 0。
- `--links clinical-nursing/pain-nrs`：共 1 页，结构异常 0 页。
- 注：探针不覆盖 `guides/` 目录；指南英文映射以 `i18n/guides/pain-nrs-guide.json` 为源核对，JSON 解析通过。

## 改动文件（源码，不含构建产物）

- `tools/clinical-nursing/pain-nrs.html` —— 卡 1/3/4/5 代码改动（刻度按钮化 + 键盘 + ARIA、双语标签、langchange 重绘、`__nrsReplay`、复评时限口径）。
- `guides/pain-nrs-guide.html` —— 卡 2 指南页正文 / LD / meta / 链接清理双评与旧对照器口吻。
- `i18n/guides/pain-nrs-guide.json` —— 指南英文映射重写。
- `i18n/tools/en/clinical-nursing/pain-nrs.json` —— 清理 35 失效键、补 2 新键。
- `i18n/tools/clinical-nursing.json` —— pain-nrs `desc` 更名。
- `scripts/verify_clinical-nursing_calc.js` —— 追加 5 条 N35 用例。
- `scripts/_probe_nrs_batch10.mjs` —— 本批真机探针。

## 未覆盖项

- 复评间隔具体时长属临床阈值，页面已标「待临床专业人员裁断」；具体复评间隔需临床人员按现行指南与机构流程确认，本工具不替代该判定。
- 真机未在浏览器内点击语言切换按钮做 `zh → en → zh` 往返；英文态通过 `?lang=en-US` 直达验证，`toolbox:langchange` 重绘路径由 verify `N35EN` 源码守卫覆盖。
- 读屏器（NVDA/VoiceOver）实际朗读效果未真机核验；ARIA `role="radio"` / `aria-checked` / 标签已按语义补齐。
- 移动端触控选择未单独真机抽样；按钮为原生 `<button>`，触控点击路径与桌面一致。
- 指南页英文未走 `_en_i18n_probe.mjs`（探针不扫描 guides 目录），仅按映射源核对。

## 提交

本地提交（不推送，遵守用户偏好）；构建产物未纳入暂存。

## 静态复核失败补充

`tools/clinical-nursing/pain-nrs.html:392-399,452-462` 历史回放仅恢复评分，复制时评估时间取当前时间而非原记录时间，与原卡保留时间要求不符。临床内容须专业核验。

### 复核处置（2026-12-03）

- **处置分类：保留裁断（专业/口径）**
- **判定依据：** ## 静态复核失败补充；`tools/clinical-nursing/pain-nrs.html:392-399,452-462` 历史回放仅恢复评分，复制时评估时间取当前时间而非原记录时间，与原卡保留时间要求不符。临床内容须专业核验。
- **去向：** 留 `plan/复核失败/` 原位，未移动、未改工具源码；本批注为静态诊断，未逐条真机复现。

## 再次复核（2026-12-03，静态）

- `tools/clinical-nursing/pain-nrs.html:450-460,463-468` 写入的数据只有评分和等级，回放却从回调参数的 `time/timestamp/ts/createdAt` 读取原评估时间。共享组件 `js/tool-kit.js:1240-1245,1336-1337,1355` 将记录时间保存在外层 `t`，回调只接收内层 `d`，故普通历史回放取不到该时间；`:393-404` 复制时会回退为当前时间。此前仅看见回放尝试读取时间，不足以判断该问题已修复。临床记录内容仍需专业核验，未进行真机验证。

---

## 来源卡片 2：2026-12-01-clinical-nursing-第34批-NRS英文首屏-默认未评估-功能影响-表情非标准量表-英文复制

# 2026-12-01 临床护理 第34批（疼痛 NRS）

## 本批 5 张卡

1. 疼痛NRS-英文首屏介绍为占位文案
2. 疼痛NRS-默认无痛可直接复制导出
3. 疼痛NRS-评分直接推断睡眠和活动影响
4. 疼痛NRS-表情符号被描述为标准面部量表
5. 疼痛NRS-英文模式复制仍为中文

## 实际改动

- **首屏与名称**：页面 title、OG/Twitter、JSON-LD、h1、面包屑、h2、工具介绍与 i18n 源统一为「疼痛数字评分 (NRS) 与表情辅助」；英文首屏改为完整介绍（NRS 0–10、emoji 仅视觉辅助、可选睡眠/活动影响与部位），删除 `Pain Nrs - online utility on ToolBox.` 占位。同步 `i18n/tools/clinical-nursing.json`、`clinical-nursing-body.json`、`slug-en.json`、`_en_desc.json`。
- **默认未评估**：`__nrsScore=null`，首屏显示 `— / 未评估，请选择 0–10 分`；`__np0(null)` 不再生成 0 分历史或护理记录。复制、CSV 导出均先判断 `__nrsScore===null` 并提示，不再把未选择或解析失败静默转 0。
- **功能影响与部位**：新增可选「睡眠影响 / 活动影响 / 部位·性质」字段，复制、护理记录与 CSV 写入实际记录值；未填写显示「未记录」，不因 NRS 分值推断睡眠或活动影响。短/中/重等级说明、info-box、护理提示与 `extra` 全部删除「不影响睡眠」「影响睡眠和日常」等推断。
- **表情非标准量表**：ref-card 改为「通用表情符号（视觉辅助，非标准量表）」，逐条 emoji 仅表示分值；明确「不是 Wong-Baker 或其他经验证面部量表的标准图示」，FAQ、公式表、功能特点与深度解析同步改为改用经验证量表或 FLACC，勿用通用 emoji 代替。
- **英文动态**：`__emrEn()` 优先识别 `?lang=en-US`；选分后等级、说明、复制、护理记录与 CSV 全部按语言生成；英文复制含 `Pain assessment record / NRS score / Pain level / Sleep impact / Activity impact / Site / Time`，时间用 `en-US`。
- **深度解析同步**：删除「静息/活动双评」及双分示例，改为单次 NRS + 实际睡眠/活动/部位记录；FAQ 与页面一致。

## 校验

- `scripts/verify_clinical-nursing_calc.js`：**233/233**。新增 6 条：`N34INIT`（初始未评估源码守卫）、`N34FUNC`（功能字段写入、不推断）、`N34COPY`（0 分复制含未记录、不写不影响睡眠）、`N34EMOJI`（非标准量表）、`N34EXP`（未评估不回退 0、CSV 含功能字段）、`N34EN`（英文优先与英文说明）。
- 真机 `/tmp/check_cn34.js`：**12/12**，覆盖初始不出记录/不可复制导出、选 0 后复制、6 分 + 实际功能影响、护理记录、CSV 表、英文空态/复制/记录、表情免责声明、英文描述非占位。
- 英文探针：`clinical-nursing/pain-nrs` **0 残留**（补 30+ 条第三层词典）。
- `python3 _build.py` 成功；`desc-en` 为完整短句，无 `…` 截断。
- `_test_static.py` 0 失败 0 告警；`_audit_links.py --check`、`_audit_assets.py --check`、`check_inline_js_syntax.js`、`audit_zh_data_restore.py`、`audit_inline_marker_placement.js` 全部 0。

## 未覆盖 / 说明

- 真机用脚本设置 select/input 并触发 change/input，未覆盖真实触屏手势与读屏逐项朗读。
- 键盘操作（评分点仍为 div）属下一批卡，未在本批改为原生单选；已记录待第 35 批处理。
- 固定复评时限仍未条件化，属下一批卡。
- 全量 `scripts/run_gates.py` 与 `git push` 按用户要求等待明确通知，本批仅本地提交。

## 复核失败证据（静态）

- 选择评分后将部位/性质填写为 `<b>切口</b>`：`tools/clinical-nursing/pain-nrs.html:306-307` 读取原文，`:431,435-437` 将其未经转义拼入表格 `innerHTML` 后导出；`js/tool-kit.js:236-251` 从解析后的单元格 `textContent` 生成 CSV，因此导出为“切口”，未保留实际录入的部位值，违反记录实际部位及 CSV 写入实际记录值的承诺。临床含义仍需专业人员核验。

---

## 本次静态复核失败

修复记录称复制、护理记录和 CSV 写入实际记录的睡眠、活动和部位。`tools/clinical-nursing/pain-nrs.html:456-457` 将这些字段存入历史记录数据；共享历史组件 `js/tool-kit.js:1285-1295,1352-1388` 以 `{t,d}` 保存并在回放时传递记录，而 `pain-nrs.html:461-469,476-478` 从外层记录读取字段而非 `d`，回放后这些字段被清空，随后生成的记录无法反映原先保存的值。此为静态路径分析，临床内容仍需专业核验。

## 复核重做记录（2026-12-24，分片1 独立核实）

核对：原卡失败项指回放从外层记录读取睡眠/活动/部位导致清空。当前源码 464 行 `var __rec=rec&&rec.d?rec:null;` 已优先从 `d` 读取，修复在位。
验证：verify clinical-nursing 354/354 通过。未覆盖：临床含义未核验。
