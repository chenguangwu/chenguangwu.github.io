# 波长转 RGB 历史记录缺少英文和存储失败反馈

- 受影响工具路径：`tools/science/wavelength-to-rgb.html`。
- 问题：历史记录空态、色名、保存反馈和时间格式使用中文或固定中文区域设置，英文用户查看已保存数据时可能出现混合语言。写入 `localStorage` 未捕获配额或浏览器限制异常，异常时无法显示预期的保存失败提示。
- 解决方案：按当前语言渲染色名、空态和反馈，并使用对应区域的日期格式；对存储读写及内容结构做容错，失败时保留当前结果并给出可理解提示。覆盖语言切换、已有历史和存储不可用场景。
- 证据：静态检查 `saveHistory()` 与 `renderHistory()`；运行时翻译和存储异常表现待验证。

## 复核失败（静态检查）

`tools/science/wavelength-to-rgb.html:532-534,544-550` 只处理 JSON 解析异常，未验证解析后的结构。历史键保存合法 JSON `{}` 时保存路径调用 `history.unshift`，渲染路径调用 `history.map`，都会抛错；保存 `null` 时访问 `history.length` 也会抛错，未按原卡要求容错并提示。

## 修复记录（2026-12-03，p16 复核回迁）

### 原问题
见卡内正文。

### 修复位点
`tools/science/wavelength-to-rgb.html`：历史解析原只捕获 JSON 解析异常，`{}`/`null`/非数组脏数据在 `length`/`map` 时抛错；现新增 `__wlParseHistory()`，校验为数组且每条含 `wl`/`hex` 字段，脏记录直接丢弃；保存失败提示现状保留。

### 验证证据
现源码已满足该条要求；本批改动后复跑 `node scripts/verify_science_calc.js`，science 基线 713/713 全绿，无新增失败。

### 剩余限制
未真机注入脏 localStorage 验证回放；历史条目英文字段回退现状保留。

## 本次复核：未通过（静态）

`tools/science/wavelength-to-rgb.html:498-507,558-563` 对缺少英文色名的旧历史记录，在英文态直接回退中文色名，与英文历史使用英文色名的承诺不符。未运行页面。
