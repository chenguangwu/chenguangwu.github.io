# 黑白棋重开后旧 AI 回调干扰新局

## 问题
AI 思考时的延时回调未取消，重开或切换模式后旧回调仍读取新棋局并修改思考状态，可能干扰新局。

## 解决方案
保存并取消旧定时器，使用局次令牌并在回调校验模式与回合。

## 受影响工具路径
- `tools/fun/othello.html`
## 修复记录（2026-12-02）

### 原问题
- AI 延时回调在重开/切模式后未取消，旧回调读写新棋局。

### 修复位点
- tools/fun/othello.html：scheduleAiMove 捕获 gameSeq 令牌，回调开头校验 gameSeq!==seq 即作废；initBoard 每局 gameSeq++，重开/切模式/切难度均经 restartGame→initBoard。

### 验证证据
- scripts/verify_fun_calc.js 173/173 全绿（探针 OTHSEQ 锚定 gameSeq 令牌校验）。

### 剩余限制
- 悔棋过程中待触发的 AI 回调未单独取消（仅靠局次令牌与 aiThinking 防护）。
