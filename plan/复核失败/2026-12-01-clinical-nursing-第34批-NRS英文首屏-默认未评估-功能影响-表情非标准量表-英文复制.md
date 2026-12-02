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
