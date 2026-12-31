# 2026-12-07 认知第 6 批：N-back 样本不足口径与建议措辞、Stroop 导出空样本防护与阶段双语

## 涉及卡片
- `Nback训练-缺少噪声样本仍计算辨别力.md`
- `Nback训练-训练建议将自适应升级解释为能力改善.md`
- `Stroop测试-提前结束导出异常及样本口径.md`
- `Stroop测试-英文阶段与结果动态中文.md`

## 根因与改动

### N-back（nback-training.html）
1. **缺噪声/信号样本仍算 d′**：`sdt(hits,signal,fa,noise)` 只守 `signal<=0`，`noise===0` 时用平滑 0.5 伪造虚报率并算 d′。
   - 改动：`signal<=0 || noise<=0` 时 HR/FA/d′ 全部返回 NaN（并带 `missing` 标记）；明细表与结果区既有 NaN 兜底显示「—」，建议分支对不可计算 d′ 给出「样本不足、不计算辨别力等级」说明。
2. **建议把升级写成能力/效果结论**：`buildSuggestion()` 把 `maxN>startN` 解释为「工作记忆负荷承受良好」，并承诺「每日训练看到曲线上扬」「每天 1–2 轮比偶尔高强度更有效」。
   - 改动：升级表述改为描述本轮算法过程与最高 N，明确不单独代表能力或训练改善；频率/效果建议改为非确定性一般建议，删除曲线承诺与有效性断言；d′ 文案只作数值位置参考，不再下「记忆非常稳定」等等级判断。

### Stroop（stroop-test.html）
1. **提前结束导出崩溃 + 样本口径不一致**：
   - 根因：`condStats().errRate` 在零试次时为 `null`，`summarize()` 仍对其 `.toFixed(1)` 抛 TypeError，JSON 导出不产生下载；汇总只要两均值存在就算干扰量，未复用页面「每条件 ≥8 个正确反应」阈值。
   - 改动：
     - `summarize()` 错误率空样本输出 `null`（与结果区口径一致）；干扰量按同一 `cong.n>=8 && incong.n>=8` 阈值判定，无样本输出 `null`，并带出各条件样本数 `congN/incongN/neutN`。
     - `finish()` 记录的均值/错误率同步补 null 守卫。
     - 无计分试次时禁用 JSON/CSV 导出按钮；导出处理器二次守卫，无计分记录不生成下载。
2. **英文态阶段/结果混语**：阶段标签直接拼接中文阶段名；补 `phaseLabel()` 语言映射（练习/Practice、一致块/Congruent block、混合块/Mixed block），阶段行前缀与阶段名统一走语言判定。

## 改动文件
- `tools/cognition/nback-training.html`
- `tools/cognition/stroop-test.html`
- `scripts/verify_cognition_calc.js`（4 条静态守卫：N-back 缺样本不计算 d′ / 无能力改善断言；Stroop 空样本 null / 阈值一致 / 无计分不导出）

## 回归用例
- verify：`node scripts/verify_cognition_calc.js` 33/33 通过（既有 NB-NULL / NB-SIM 判定口径、`__stFinishProbe` 零试次不写历史、`__stBlockProbe` 三条件样本量用例保持通过）。
- 英文探针：两页 `?lang=en-US` 残留 0。
- 静态门禁：`_test_static.py` 失败 0；`_audit_assets.py --check` 0 死链 / 0 lang 缺失 / 0 重复 id；`_audit_links.py --check` 0 死链。

## 真机复现（Chrome headless 375×812）
- Stroop：开始后立即中止 → 结果区「本次无有效计分试次」，JSON/CSV 按钮均禁用，处理器无计分记录不触发下载；零状态不再抛 `null.toFixed` 异常。

## 未覆盖面
- N-back 仅信号 / 仅噪声 / 两类均有 / 零计分四种组合未在真机逐组复现 d′ 与建议文案；现有覆盖为 `__nbScoreTrials` 判定口径用例 + 源码守卫。
- Stroop 每条件 1–7 个正确样本、达到 8 个及完整测试的 JSON/CSV 下载解析未逐档实测；历史趋势表与导出列未新增样本数字段。
- 两页动态建议/明细的完整中英三语（含繁体）文案未逐条真机核对；心理测量学阈值与最少样本量的专业依据未追溯。
