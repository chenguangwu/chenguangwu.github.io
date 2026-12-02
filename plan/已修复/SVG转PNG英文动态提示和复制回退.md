# SVG 转 PNG 英文动态提示和复制回退

## 问题
语法解析失败、资源移除提示、加载错误和绘制尺寸等动态文案直接写入中文；英文模式操作时可能出现中英混杂，需在运行态复核。复制 Base64 失败时提示右键复制图片，但复制图片与复制 Base64 文本并不等价，无法完成用户原操作。

## 解决方案
为所有动态状态提供中英文文案并验证语言切换；复制失败时提供可选中的 Data URL 文本或明确可用的文本复制回退，并区分图片复制与 Base64 文本。

## 受影响工具路径
- `tools/design/svg-to-png.html`

## 本次复核失败依据

- `tools/design/svg-to-png.html:348-355,464-480`：转换成功后点击复制，在异步剪贴板请求拒绝前修改 SVG 或尺寸会清空 `lastDataURL`；拒绝回调才读取该变量，手动复制框因而为空，不能复制发起请求时的 Data URL。若期间重新转换，也可能显示新结果。
- 仅静态推导，未运行页面。

## 修复记录（2026-12-02，p1 第 61–100 行）

- 结论：本批已修复
- 证据/位点：copyResult() 开头取快照 var snapshot=lastDataURL；writeText 异步拒绝回调与同步 catch 均把 snapshot 传给 __stpFallbackCopy(snapshot)，避免拒绝前用户清空/改图导致回退框取空或取到新结果。
- 验证：`node scripts/verify_design_calc.js` 全绿（含本批新增静态守卫）。
- 剩余限制：无。
