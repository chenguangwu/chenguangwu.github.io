# Base64 文件转换选项与结果不同步

## 问题

是否包含 data URI 前缀只在文件读取完成时检查。转换后切换复选框不会更新只读输出，例如取消勾选后复制结果仍含前缀，界面状态与实际数据不一致。

## 解决方案

缓存完整 Data URL，选项变化时即时重新生成输出，并保持复制及还原逻辑一致；验证读取前后切换和空文件。

## 受影响工具路径

- `tools/it/base64-file.html`

## 修复记录（2026-12-02）

- **原问题**：`opt_datauri` 复选框只在 `reader.onload` 里读取一次；转换后切换选项，只读输出与复制内容不随之更新。
- **修复位点**：`tools/it/base64-file.html`
  - 读取成功后缓存完整 Data URL 到 `lastFull`；
  - 新增 `__b64RefreshPrefix()`：按当前复选框状态从 `lastFull` 重新生成 `lastB64` 并回填 `#b64Out`；
  - 复选框 `onchange` 绑定 `__b64RefreshPrefix()`，选项变化即时刷新输出。
- **验证证据**：`node scripts/verify_it_calc.js base64-file` 18/18 通过；`B64F` 断言 `__b64RefreshPrefix` 函数与复选框联动、`lastFull=full` 缓存同时存在。
- **剩余限制**：读取过程中切换选项的竞态由既有 `fileReadSeq` 序号回调守卫；真机切换前后的输出一致性未在沙箱实测。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
