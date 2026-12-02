# clinical-nursing 第 25 批（2026-12-01）

本批处理 5 张卡、5 个页面：

1. `gastric-tube-depth.html` 身高公式被默认 NEX 43 cm 覆盖：`noseXiphoid` 默认值清空；身高公式法优先用身高，仅身高留空时才用可选 NEX；`__EMR_SUM.used` 记录实际来源，复制按来源输出公式。
2. `reminder-time-1.html` 无效参数被静默改写：新增 `__readPlan()` 严格校验空值、非有限数、小数、越界；预览显示红字原因、`__planValid=false`，`startSession()` 阻止启动，不再把空值补 20、25 截成 20、`parseInt` 截小数。
3. `cycle-7.html` 本地保存失败仍提示成功：`save()` 返回布尔，写入异常时置 `__c7PersistFailed=true` 并提示“本地保存失败，记录仅在本页，请先导出/复制”；开始与松解成功提示仅在 `save()` 成功时显示。
4. `oxygen-concentration.html` 文丘里手动流量被覆盖：切换文丘里、切换阀值均不再改写 `flowRate`；只在输入框 placeholder 与 `venturiNote` 标明阀值表推荐流量、当前输入和“可手动修改/不会被自动覆盖”，计算描述提示与推荐值不同。
5. `pressure-injury-description.html` 导出缺分期/滞后：历史结果不再截 80 字；历史表新增“分期”列；`generate()` 与 `selectStage()` 都触发快照，修改尺寸/预设/部位后保存当前 `__stage` 与完整结果；移除“通过/未通过”列与 `__tbScore`。

## 校验（实际）

- 分类 verify：**185/185**（新增 5 条：身高公式优先身高、冷敷空值阻断、约束保存失败提示、文丘里手动流量保留、压疮历史分期与完整文本）。
- 真机 **7/7**（`/tmp/check_cn25.js`）：180 cm + NEX 43 → 55 cm 且复制标身高公式；冷敷空值/25/2.5 均阻止、20 可启动；存储异常报错且不提示成功；文丘里 9 L/min 经换阀仍为 9 并提示推荐值；压疮 4×3×1 骶尾 2 期记录完整且表头含分期。
- 英文探针 5 页残留 0（`gastric-tube-depth`、`reminder-time-1`、`cycle-7`、`oxygen-concentration`、`pressure-injury-description`）。
- `_test_static.py` 0 失败；死链 0（16831 文件/166822 内链）；资产 0/0/0；inline JS 全过；data-zh PASS；marker 违规 0。
- `_build.py` 重建后关键串存活：`used='height'`、`function __readPlan`、`__c7PersistFailed=true`、`__oxyVenturiHint`、`en?'Stage':'分期'`。

## 未覆盖面

- 冷敷参数校验只覆盖空值、越界、小数与有效 20；未逐一穷举 5/20、30/120、2/15 边界，但逻辑为同一 `__readPlan` 分支。
- 约束保存失败只验证内存捕获与提示；未真机模拟浏览器隐私模式/配额耗尽的持久失败，导出/复制入口仍由原页面提供。
- 文丘里流量保留手动值后，若实际设备流量与阀值不匹配只在描述提示，不强制阻断；需按设备说明核对。
- 压疮历史仍为“每个变化触发快照”的去重记录，可能产生多条相近历史；导出对象是表格当前 10 条历史，不是单一“当前记录”PDF。
- 胃管可选 NEX 与身高同时填写时以身高为准，复制会明确标注；若用户确需 NEX 优先，应改用测量法。
- 未跑全量 `run_gates.py`、未 push。


## 再次复核（2026-12-02）

- `tools/clinical-nursing/pressure-injury-description.html:393-400,689-717,737-743` 更改分期后，一秒内再次修改分期或部位被节流且无尾随保存，导出仍可能是旧分期与描述，未满足本批第 5 项保存当前分期和完整结果的承诺。
- 以上为静态源码推导，未运行页面或项目代码；临床与工程结论需专业核验。

- 补充复核：`tools/clinical-nursing/gastric-tube-depth.html:350-363,427-438` 身高 180 cm 和直测 43 cm 同时输入时按身高计算 55 cm，护理记录却写直测 43+10，公式与结果不一致。临床内容须专业核验。

### 复核处置（2026-12-03）

- **处置分类：保留裁断（专业/口径）**
- **判定依据：** ## 再次复核（2026-12-02）；`tools/clinical-nursing/pressure-injury-description.html:393-400,689-717,737-743` 更改分期后，一秒内再次修改分期或部位被节流且无尾随保存，导出仍可能是旧分期与描述，未满足本批第 5 项保存当前分期和完整结果的承诺。；以上为静态源码推导，未运行页面或项目代码；临床与工程结论需专业核验。；补充复核：`tools/clin
- **去向：** 留 `plan/复核失败/` 原位，未移动、未改工具源码；本批注为静态诊断，未逐条真机复现。
