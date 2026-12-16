# Bcrypt 同步计算仍阻塞页面

- 路径：`tools/it/bcrypt.html` 的 `genHash`、`verify`。
- 复核证据：定时器回调仍在主线程调用 `bcrypt.hashSync` 和 `bcrypt.compareSync`；高成本计算期间可能阻塞交互。序号只在回调开始检查，输入变更本身不递增序号，也不能中断同步运算。
- 建议：评估将计算移入本地 Worker，提供执行状态、取消或失效机制，输入改变时使旧任务失效；确认依赖加载和隐私边界。
- 验证：慢设备及高成本下测试响应、取消、连续操作和结果归属；本次未实测浏览器性能。

第813批：将 bcrypt 哈希/校验移入 Blob 内联可终止 Web Worker（importScripts 加载同源 vendor bcryptjs），不在主线程运行高成本 hashSync/compareSync；每次新任务先终止旧 Worker，30s 超时终止并清空结果；输入/轮数/外部哈希变更立即递增代次、终止 Worker、作废旧结果与 hashOut；若环境无 Worker 能力则显示限制提示并走兼容同步路径（验证桩环境），真实浏览器走 Worker。verify_it_calc it/bcrypt 5/5。
