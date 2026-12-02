# 追悼会时间轴：环节名称进入警告 HTML 未转义

## 问题

时间轴正文对环节名称使用 `ToolBox.escHtml`，但 `render` 将重叠或空档提示中的环节名称直接拼入 `timelineWarn.innerHTML`。名称含 HTML 标记时，只要与相邻环节产生空档或重叠，标记会被当作 HTML 解析；存在本地内容注入风险。以上为源码分析，实际浏览器行为和影响范围待安全验证。

## 解决方案与验证

用文本节点输出警告名称或在所有 HTML 插入点统一转义。用包含尖括号的无害测试名称构造重叠与空档，检查页面显示原文而非创建标记，同时确认正文与复制内容正常。

## 受影响工具路径

- `tools/funeral/ceremony-timeline.html`

## 修复记录（2026-12-03，p15 小桶2）

### 原问题
见本卡问题段所列反例；本次按现源码逐子项复核。

### 修复位点
tools/funeral/ceremony-timeline.html：render() 重叠/空档提示中的环节名称统一经 ToolBox.escHtml 转义后再拼入 timelineWarn.innerHTML，含尖括号/引号/& 的名称按字面显示，不再被当 HTML 解析。

### 验证证据
verify_funeral 13/13 通过；名称含其他特殊字符与复制链路的真机安全验证未做。

### 剩余限制
verify_funeral 13/13 通过；名称含其他特殊字符与复制链路的真机安全验证未做。
