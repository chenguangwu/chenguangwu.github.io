# Slug 预览复制按钮属性转义不完整

## 问题

预览将用户生成的 slug 拼入双引号包围的内联 `onclick` 属性，但转义函数只处理单引号。关闭特殊字符过滤并输入 `a"b` 时属性被截断，复制功能可能失效；可控内容进入 HTML 属性还存在脚本注入风险。

## 解决方案

使用 DOM 节点和事件监听器传递数据，避免拼接内联事件；覆盖双引号、单引号、反斜杠及尖括号，验证各格式预览和复制行为。

## 受影响工具路径

- `tools/it/slugify.html`

## 修复记录（2026-12-02）

- **位点**：多格式预览渲染、复制触发。
- **改动**：
  1. 移除只处理单引号的 `escapeAttr()`；预览按钮不再拼内联 `onclick="copyText('...')"`。
  2. slug 经 `escH()`（转义 `& < > " '`）写入 `data-slug` 属性；按钮文案按语言取「复制 / Copy」。
  3. 在文档级绑定一次委派点击监听：命中 `.copy` 且位于 `#previewList` 内时，读取 `data-slug` 调 `copyText()`，数据经属性而非内联事件传递。
- **验证**：`node scripts/verify_it_calc.js it/slugify` 7/7 通过；新增 SLUGESC 探针断言无 `escapeAttr`、无内联 `onclick="copyText`、存在 `data-slug` 与委派监听。双引号/单引号/反斜杠/尖括号在 `escH` 中均被转义，不截断属性。
- **剩余限制**：复制走 `navigator.clipboard`，桩内未真机校验剪贴板回写；委派监听为文档级，与页面其它 `.copy` 按钮按 `#previewList` 作用域隔离。
