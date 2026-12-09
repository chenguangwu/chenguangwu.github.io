# Barthel 评分：自定义单选组缺少方向键操作

`tools/clinical-nursing/barthel-index.html` 重绘后恢复焦点并使用 `radiogroup`、`radio` 和 `aria-checked`，但按钮未实现单选组方向键与焦点管理；全部选项仍是 Tab 焦点。语义与常见单选键盘交互不一致。

建议采用原生单选控件或实现单选组方向键和焦点规则，验证各项选择、重绘及读屏。静态检查；clinical-nursing 定向校验 19/19，未做键盘或读屏实测。

## 修复记录（2026-12-10，第172批）

- `tools/clinical-nursing/barthel-index.html` 的 `role=radio` 选项组改为 roving tabindex：仅当前选中项（未选时首项）为 `tabindex=0`，其余 `-1`。
- 新增 `barthelKey(event, btn)`：Left/Up 与 Right/Down 循环切换并选中，Home/End 跳首尾，Space/Enter 选中；移动后同步 tabindex、聚焦新项并调用 `click()` 重算，重绘后既有焦点恢复继续生效。
- `scripts/verify_clinical-nursing_calc.js` 新增 BARTKBD 源码守卫；clinical-nursing 311/311，exit 0。
