# 井字棋 AI 先手等待期间玩家可抢先

## 问题

选择 AI 先手后，新局延迟 500 毫秒才执行 AI 落子，但此期间当前回合仍为玩家的 X，棋盘也可以点击。用户快速点击会抢先落子并取消原先的 AI 定时任务，使设置的先手顺序失效。

## 解决方案

依据实际先后手明确维护回合和等待状态，AI 首步执行前禁止玩家落子；检查快速点击、重开及切换模式时的定时任务和回合提示。

## 受影响工具路径

- `tools/fun/tic-tac-toe.html`
## 修复记录（2026-12-02）

### 原问题
- AI 先手 500ms / 回合 400ms 等待期内玩家可抢先落子，旧定时任务也未在重开后取消。

### 修复位点
- tools/fun/tic-tac-toe.html：新增 aiPending 锁步，AI 等待期 makeMove 直接返回；aiToken 令牌使重开/新局后的旧回调作废，aiMove 复位 aiPending。

### 验证证据
- scripts/verify_fun_calc.js 173/173 全绿（探针 TTTPEND 锚定 aiPending 与 aiToken===token）。

### 剩余限制
- AI 难度（easy/medium/hard）策略本身未改动。
