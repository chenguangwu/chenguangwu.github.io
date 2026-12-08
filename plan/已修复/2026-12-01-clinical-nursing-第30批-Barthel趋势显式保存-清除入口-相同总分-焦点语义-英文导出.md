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
