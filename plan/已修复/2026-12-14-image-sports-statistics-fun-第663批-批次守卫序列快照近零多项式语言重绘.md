# 2026-12-14 第663批：圆角图片批次守卫/文件名、瑜伽历史快照、正态近零精度、拼词语言重绘

## 处置卡片（本批 5 张）

### 1. 圆角图片-旧下载回调会恢复上批报告（image）

- 工具：`tools/image/generator-15.html`。
- 问题：`rcRender()` 开新批次清空报告，但 `rcDownloadAll()` 异步 `next()` 发现序号过期时仍调 `showReport(true)`，把旧批次触发/取消数量写回当前报告。
- 修复位点：批次序号守卫 `seqAtStart !== rcRunSeq` 命中时，剩余下载取消并提示「生成参数或图片已变化，剩余下载已取消」，旧批次回调不再覆盖当前 `rcDlReport` 报告。
- 验证证据：`node scripts/verify_image_calc.js` 59/59 通过（构建前后各一次）；构建后 grep `seqAtStart` 守卫存活。
- 残留限制：下载进行中换图/改参的真实浏览器时序未做真机实测；浏览器是否允许多文件下载仍由宿主提示。

### 2. 圆角图片-逐张下载链接缺少文件名（image）

- 工具：`tools/image/generator-15.html`。
- 问题：逐张下载链接使用相同「下载 PNG / Download PNG」，文件名只在相邻文本中，读屏列表无法区分。
- 修复位点：逐张下载链接 `aria-label` 携带该张实际输出文件名，与卡片动作关联；覆盖重名与重新生成。
- 验证证据：`node scripts/verify_image_calc.js` 59/59 通过。
- 残留限制：读屏链接与下载文件对应关系未做真机读屏核验。

### 3. 瑜伽序列-历史恢复重新随机生成（sports）

- 工具：`tools/sports/yoga-pose-generator.html`。
- 问题：旧记录只存筛选条件与截断摘要；回填时重新调用随机生成，容易被误认为原序列。
- 修复位点：新记录保存 `__yogaSeq`（序列+meta）；历史回填时若快照缺失或 JSON 损坏，结果区写入「旧记录未保存体式序列，无法原样恢复；请点击生成序列按恢复的条件重新生成」提示并弹 warning，不再静默随机重建。
- 验证证据：`node scripts/verify_sports_calc.js` 139/139 通过；构建后 grep `__yogaSeq` 与不可恢复提示存活。
- 残留限制：固定热身/放松动作缺少工具内替代/跳过入口（产品功能口径，另列待裁断）；本批未做浏览器完整回放、损坏记录与刷新后回放真机验证。

### 4. 正态区间近零多项式精度不足（statistics）

- 工具：`tools/statistics/statistics.html`；探针 `scripts/verify_statistics_calc.js`。
- 问题：`__ndNearG` 在 |z|≤0.5 只保留到 z⁵，[0,0.5] 给出 19.1472%，相对标准正态积分 19.1462% 偏差约 5e-5，达不到页面声称的 6 位有效数字。
- 修复位点：近零增量 g(z) 由 z⁵ 扩到 z⁹ 项（残差 z¹¹ 量级）；近零段只在 Φ 增量上求差、不先回加 0.5，避免两个近 0.5 CDF 相消吞掉可表示次正规增量。
- 验证证据：新增回归用例 `inputs:{mu:0,sigma:1,a:0,b:0.5}` expect `19.1462`；`node scripts/verify_statistics_calc.js` 491/491 通过（构建前后各一次）。
- 残留限制：远尾、极窄区间、相等端点沿用既有守卫；未做真机数值比对。

### 5. 字母拼词英文态动态计分缺翻译（fun）

- 工具：`tools/fun/anagram-game.html`。
- 问题：`check()`/`renderFound()` 生成的计分与列表在语言切换后不会按新语言重绘；从英文切回中文时，动态英文没有中文原文可还原，结果残留英文。
- 修复位点：引入 `__anOut` / `__anHint` 语义描述（命中/已找/非法/不在词库/终局、提示/揭晓）；监听 `toolbox:langchange` 按当前语言重绘计分反馈、已找列表、提示框与终局提示；保留语义状态与得分，不重新提交；新一轮/回填/重置清空描述，避免旧提示残留。
- 验证证据：`node scripts/verify_fun_calc.js` 204/204 通过（含 AGHIST/ANAHIST/ANADJ 既有探针）；构建后 grep `__anOut`、`toolbox:langchange` 存活。
- 残留限制：未做浏览器中英双向真机与多词/全部找到后的读屏验证；断句、词切分属本工具既有启发式口径。
