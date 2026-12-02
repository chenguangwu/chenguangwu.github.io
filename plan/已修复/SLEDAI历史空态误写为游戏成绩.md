# SLEDAI 历史空态误写为游戏成绩

## 问题

历史记录不足两条时，中文提示为“游戏 2 局以上后显示成绩趋势图”，与系统性红斑狼疮活动度评估无关；英文也使用 sessions 而未明确是评估记录。这会让用户误解工具内容并削弱专业可信度。

## 解决方案

改为说明至少需要两次 SLEDAI 评估记录才能查看趋势，中英文使用一致的医疗评估表述；同时检查初次评估、第二条记录及语言切换后的空态与趋势展示。

## 受影响的工具路径

- `tools/rheumatology/sledai.html`

## 修复记录（2026-12-03）

### 原问题
历史记录不足两条时，中文空态提示为「游戏 2 局以上后显示成绩趋势图」，与 SLE 活动度评估无关；英文用 sessions 未明确是评估记录。

### 修复位点
`tools/rheumatology/sledai.html`：空态文案改为「至少完成 2 次 SLEDAI 评估后显示活动度趋势图。」/「The activity trend chart appears after 2+ assessments.」。

### 验证证据
- `node scripts/verify_rheumatology_calc.js sledai` → 2/2；语法检查通过；全量 53/53。

### 剩余限制
- 分级阈值体系选定、条目定义与持续活动描述、单次评分给药建议见同目录保留待裁断卡。
