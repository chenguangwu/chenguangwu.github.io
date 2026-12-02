# Favicon 生成器：复杂 Emoji 输入受字符数限制

- 受影响工具：`tools/design/favicon-generator.html`
- 问题：页面支持 Emoji，但文本框 `maxlength="2"` 按 UTF-16 码元限制，许多带肤色、组合连接符的单个 Emoji 超过两个码元，无法完整输入；普通两个非 BMP Emoji 也超过限制。实际输入法表现需浏览器复核。
- 解决方案：按用户可见字符簇限制数量而不是码元，保证组合 Emoji 和中英文均可输入；检测超出画布的文字并提供尺寸调整或适配提示。

## 2026-12-01 复核失败（静态证据）

- `tools/design/favicon-generator.html:454-461,516-523`：`Intl.Segmenter` 不可用时回退 `Array.from` 按码点拆分，再截取前 4 项；单个家庭组合 Emoji `👨‍👩‍👧` 也会被截断，不能保证按可见字符簇限制。
- 本次仅静态核对，未进行浏览器验证。

## 修复记录（2026-12-03，p17 复核回迁）

### 原问题
Segmenter 不可用时的正则兜底保留 ZWJ/肤色/VS16 簇；渲染按 grapheme 上限截取。

### 修复位点
现源码已满足，证据位置见本卡「复核失败证据」对应行号；

### 验证证据
`node scripts/verify_design_calc.js` 全绿：design 498/498、fun 173/173，无新增失败。

### 剩余限制
见本卡原文与上述复核结论；未覆盖的边界场景以真机复测为准。
