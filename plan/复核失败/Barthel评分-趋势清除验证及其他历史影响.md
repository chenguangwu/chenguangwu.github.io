# Barthel 评分：趋势清除验证与影响范围不可靠

`tools/clinical-nursing/barthel-index.html` 的 `__tbnHist()` 读取失败时吞掉异常并返回空数组，`clearTrend()` 再以空数组验证，可能在读取失败时误报清除成功；它还无条件调用 `TBKit.history.clear()`，与按钮只清当前对象趋势的说明不一致，可能影响其他共用历史。

建议区分读取失败与真实空记录，明确清除范围并仅清用户选择的数据；测试读写拒绝、损坏存储及多对象历史。静态检查；clinical-nursing 定向校验 19/19，未实测存储故障。
