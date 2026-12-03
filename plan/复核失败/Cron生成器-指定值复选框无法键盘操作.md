# Cron 生成器：指定值复选框无法键盘操作

- 受影响工具：`tools/it/cron.html`。
- 状态：源码分析，键盘及屏幕阅读器行为待实测。

## 问题

可视化“指定”模式生成的复选框被 `.checkbox-grid input { display:none; }` 隐藏，标签本身没有键盘交互。键盘用户无法聚焦并选中分钟、小时、日期、月份及星期的指定值；隐藏输入也可能使辅助技术无法获得其状态。面板切换已有键盘处理，但不解决这些具体值选择。

## 建议及验证

使用可聚焦的原生复选框并保留选中、焦点可见样式；避免每次更新后丢失键盘焦点。验证 Tab、空格、多项选择及屏幕阅读器的名称和状态，兼顾窄屏。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- `tools/it/cron.html` CSS 移除 `.checkbox-grid input { display:none; }`，改为 `position:absolute; opacity:0; 1px` 视觉隐藏但保留可聚焦原生 input；`label` 加 `position:relative` 与 `:focus-within` 焦点轮廓。

### 验证证据
- verify 新增 KB 源码守卫（无 display:none 规则、含 focus-within）；cron 30/30 通过。

### 剩余限制
- 屏幕阅读器名称/状态与窄屏焦点顺序待真机辅助技术复核。

## 再次复核（2026-12-03）

原卡要求指定值选择更新后避免丢失键盘焦点。当前 `tools/it/cron.html:463-477` 的复选框在变化时调用 `toggleSpecify()`；`:537-545` 随后调用 `renderFieldInput()`，而 `:534` 通过 `innerHTML` 重建整个输入区，未恢复原焦点。键盘聚焦复选框并按空格切换后，原 input 被销毁，连续键盘多选的焦点无法保持。此为静态事件路径推导，未运行浏览器或辅助技术。
