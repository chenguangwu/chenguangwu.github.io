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
