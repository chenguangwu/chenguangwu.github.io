# 2026-11-29 心血管第十批 6 项（cardiology 收口）

## 修复内容

1. **NT-proBNP 无效输入清旧标尺**（`tools/cardiology/nt-probnp.html`）
   - 新增 `clearNtDerived()`，统一清空 `nt_probnpRefBar`、表格、差异、图表、直方图。
   - 年龄/检测值无效分支调用；`__nt_probnpResText` 遇 guard 态返回空，避免观察器回填旧表。

2. **NT-proBNP 单一指标不再给个人院内死亡率**
   - 删除“院内死亡率 ~1%/~2%/~6%/~12%/~20%”结果卡与明细数字，表格死亡率列改为“研究组水平，非个体预测”。
   - 保留“研究组风险分层”，明确不能当作个人死亡概率；预后需结合住院诊断、病情严重程度、治疗与动态变化，由专业人员判断。

3. **NYHA 步行卡与综合建议矛盾**（`tools/cardiology/nyha-classification.html`）
   - >450m 步行建议删除“预后较佳”，改为仅描述运动耐量、不能据此判定预后。
   - 分级与距离明显不一致（III/IV + >450m 或 I/II + <150m）时提示核对测试与临床判断，由专业人员复核。
   - 静态表“预后意义”列改为“说明（不能单独判定预后）”，各档不再给单条预后结论。

4. **NYHA 步行上限与 550m 参考**
   - 上限由 800m 调整为 2000m；800–2000m 接受并提示核对测试记录，不再直接判无效。
   - 进度百分比标注为“550m 常用参考，非个体预测正常值”；公式说明补充 >800m 属少见高值、需复核。

5. **TIMI 复制被另一标签页空态阻断**（`tools/cardiology/timi-score.html`）
   - 新增 `activeTimiTab()`，按 `.tab-content.active` 选择当前结果，不再同时检查两侧 guard。
   - `copyResult()` 仅校验当前标签结果；当前页无有效结果时 `ToolBox.toast` 明确提示，不静默复制另一页。

6. **TIMI 双结果复制目标**
   - 复制正文按当前激活标签取 `result-nste` 或 `result-stemi`，并加“NSTE-ACS TIMI 评分 / STEMI TIMI 评分”前缀。
   - 复制正文兼容 `innerText`/`textContent`/`innerHTML` 兜底，避免测试桩或部分浏览器取不到文本。

## 验证

- `node scripts/verify_cardiology_calc.js`：**145/145**。
- `python3 _build.py` 构建通过；构建后复查 `clearNtDerived`、研究组风险分层、不一致提示、0–2000 上限、`activeTimiTab`、空态提示均存活。
- 新增用例覆盖：NT 有效→清空年龄后 refBar/表格清零、NT 1200 不再显示 ~6% 个人死亡率、NYHA IV+480m 矛盾提示、900m 复核提示、2001m 拒绝、TIMI 仅 NSTE 可复制、双结果切 STEMI 复制 STEMI、空态 STEMI 拒绝并提示。
- 未运行全量 `run_gates.py`、未 push（按用户偏好等待明确通知）。

## 目录收口

- `plan/cardiology/` 全部 11 个任务文件已删除，空目录已移除。

## 涉及文件

- `tools/cardiology/nt-probnp.html`
- `tools/cardiology/nyha-classification.html`
- `tools/cardiology/timi-score.html`
- `scripts/verify_cardiology_calc.js`
- `i18n/tools/en/cardiology/{nt-probnp,nyha-classification,timi-score}.json`
- 构建产物（`sw.js`、`sitemap.xml`、`zh-tw/` 等）
