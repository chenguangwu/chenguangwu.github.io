# 2026-11-29 心血管第九批 5 项

## 修复内容

1. **GRACE Killip 缺失清旧标尺**（`tools/cardiology/grace-score.html`）
   - 新增 `clearGraceDerived()`，统一清空 `resultRefBar`、评分表、差异、图表、直方图。
   - Killip 缺失分支与数值无效分支均调用；同时让 `__grace_scoreResText` 遇到 `.tb-guard` 返回空，避免观察器把旧表格重新渲染回来。

2. **HAS-BLED 低分不得表述为可安全抗凝**（`tools/cardiology/has-bled.html`）
   - 0–1 分建议改为“出血风险低，但这只是评分提示，不等于无出血风险或抗凝许可；是否抗凝由专业人员结合适应证/出血/禁忌决定”。
   - 新增“评分不等于抗凝许可”静态提示与结果内提示；分级表 0–1 行改为“低出血风险；仍需结合抗凝适应证、活动性出血与禁忌评估”。
   - 单选守卫改为按 `htn0/htn1…` 的 id 或 name 读取，兼容真实浏览器与测试桩；给 5 组单选项补 id。

3. **JNC 前期高风险随访不再落默认日程**（`tools/cardiology/hypertension-jnc.html`）
   - 风险展示名与随访分类分离：新增 `riskClass`（veryhigh/high/medium/low/average）。
   - 高血压前期合并靶器官损害/临床情况或多危险因素 → `high`，随访 30/90/365 天，与“3 个月复测”一致，不再落 180/365 天默认。
   - 随访标题与说明显示中文分类（很高危/高危/中危/低危/平均风险）。

4. **心脏康复 METs 普通输入不得当峰值**（`tools/cardiology/cardiac-rehab-mets.html`）
   - 新增「METs 来源」：日常活动实测/估算（示例） vs CPET 峰值运动能力（已评估）。
   - 仅峰值来源生成 40–80% 峰值目标；活动来源明确“未提供经评估的峰值 METs，不生成峰值目标”。

5. **METs 仅按活动强度判定康复阶段**（同上）
   - 阶段改为“活动阶段示例”，明确“不代表患者实际康复分期”。
   - 删除“可减少监护/自主运动为主”等确定性表述；住院/门诊/社区/维持期活动均要求康复团队评估病情稳定性、监护级别与安全边界。
   - 公式说明同步改为示例区间，不再用于判定患者分期。

## 验证

- `node scripts/verify_cardiology_calc.js`：**137/137**。
- `python3 _build.py` 构建通过；构建后复查 `clearGraceDerived`、HAS 提示、`__rcLabel`、`metsSource`、CPET 峰值选项均存活。
- 新增用例覆盖：Killip 恢复空值后 refBar/评分表清零、HAS 低分提示、JNC 前期多危险因素 30 天首访、METs 活动来源不生成峰值目标、峰值来源生成 2.4–4.8 METs、阶段示例不判患者分期。
- 未运行全量 `run_gates.py`、未 push（按用户偏好等待明确通知）。

## 涉及文件

- `tools/cardiology/grace-score.html`
- `tools/cardiology/has-bled.html`
- `tools/cardiology/hypertension-jnc.html`
- `tools/cardiology/cardiac-rehab-mets.html`
- `scripts/verify_cardiology_calc.js`
- `i18n/tools/en/cardiology/{has-bled,hypertension-jnc,cardiac-rehab-mets}.json`
- 构建产物（`sw.js`、`sitemap.xml`、`zh-tw/` 等）
