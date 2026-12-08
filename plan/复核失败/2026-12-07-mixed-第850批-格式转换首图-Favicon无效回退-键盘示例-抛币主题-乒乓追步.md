# 第850批：格式转换首张有效图、Favicon 无效色清回退、键盘示例预览、抛币主题读取、乒乓低帧率追步

## 复核失败（2026-12-08）

- Favicon 的迟到失败回调在 `showDataUrlFallback()` 之前先调用 `legacyCopy(dataUrl)`；即使颜色已无效，旧式复制仍可能成功并复制旧图。应在所有异步复制出口按当前设置和请求版本检查是否过期，见同目录第52批记录。
- 以上为源码推导，未实测浏览器剪贴板；此复合记录其他工具未全面复核。

- `image-format-converter.html`：缩略图预设改用 `state.files.find(width>0&&height>0)`，第一张解码失败时按第二张有效图比例缩放，不再落 300×300。
- `favicon-generator.html`：`fvApplyColor()` 判定无效时立即 `__fvHideFallback()`，旧 Data URL 回退框随无效色清除；迟到回调也被 `showDataUrlFallback()` 的有效性检查拦住。
- `keyboard-heatmap.html`：`loadSample()` 已改为独立 `#samplePreview`，不改真实输入框、不计统计、不写存储。
- `coin-toss-streak.html`：主题读取包 try/catch，存储禁用时 `__theme=''` 仍执行 `reset()`，游戏可正常开始。
- `pong.html`：固定步长循环上限由 5 提到 8，0.1s 长帧最多 6 个 1/60 步，低帧率不再积压丢时间。

验证：`python3 _build.py`、fun 178/178、design 515/515。
