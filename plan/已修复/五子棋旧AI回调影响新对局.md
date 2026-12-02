# 五子棋旧 AI 回调影响新对局

## 问题

AI 思考使用延时回调，但重开、悔棋或切换模式时没有取消旧回调。玩家快速操作后，旧 AI 可能在新棋盘上落子；重开后甚至可能按当前黑方回合落子，破坏对局状态。

## 解决方案

保存并取消待执行回调，执行前校验对局版本、模式、结束状态和 AI 回合；覆盖快速重开、悔棋与切模式。

## 受影响工具路径

- `tools/fun/gomoku.html`
## 修复记录（2026-12-02）

### 原问题
- 重开/悔棋/切模式后旧 AI 回调未取消，版本/模式/结束状态/AI 回合未校验，旧回调在新局落子。

### 修复位点
- tools/fun/gomoku.html：新增 gameSeq 局次令牌与 aiTimer 句柄；回调校验 gameSeq!==seq 即返回；resetBoard 自增 gameSeq 并 clearTimeout(aiTimer)；undoMove 在撤销前 clearTimeout 并复位 aiThinking。

### 验证证据
- scripts/verify_fun_calc.js 173/173 全绿（探针 GOMSEQ 锚定 gameSeq/aiTimer/clearTimeout）。

### 剩余限制
- AI 棋力评估（getBestMove）本身未改动；PvP 模式不启动 AI 定时器。
