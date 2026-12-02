# 复核未通过：凝血 INR 历史回放适应症状态不一致

- 原记录：`plan/已修复/凝血INR-适应症未保存导致历史回放错判.md`
- 工具：`tools/clinical-lab/coagulation-inr.html`
- 复核方式：静态审查；未进行浏览器或医学专业验证。

第 443–452、487–498 行会快照并回填隐藏的 `targetSel`，但回放后直接 `calc()`，没有同步 `currentTarget` 或重建可见适应症按钮；第 274–297 行显示按钮依赖 `currentTarget`，计算则优先读取隐藏选择。回放另一适应症记录后，显示的选中项和实际判读依据可能不同。旧记录缺少适应症时也未明确提示不能可靠回放，而可能继续使用当前选择。历史结果第 455–461 行仍截取前 80 字，原方案未完成。

## 修复记录（2026-12-02）

### 原问题
历史回放只回填隐藏 `targetSel` 后直接 `calc()`，未同步 `currentTarget` 与可见适应症按钮；回放另一适应症记录后，按钮选中项与实际判读依据可能不一致。旧记录缺适应症时沿用当前选择，未提示不可靠回放。

### 修复位点
- `tools/clinical-lab/coagulation-inr.html` 历史 `mount` 回调：回填输入后，若 `rec.targetSel` 命中 `TARGETS`，则同步 `currentTarget`、select 值并 `buildTargets()` 重建可见按钮，再 `calc()`。

### 验证证据
- clinical-lab verify：204/204；INRHIST 源码探针断言 `currentTarget=rec.targetSel`、`buildTargets()` 与 TARGETS 校验分支存在。

### 剩余限制
- 早于适应症快照的旧历史记录不含 `targetSel`，回放时沿用当前选择（界面不弹出告警）；结果文本仍按全站惯例截取前 80 字入历史。
