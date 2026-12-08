# Barthel 评分：自定义单选组缺少方向键操作

`tools/clinical-nursing/barthel-index.html` 重绘后恢复焦点并使用 `radiogroup`、`radio` 和 `aria-checked`，但按钮未实现单选组方向键与焦点管理；全部选项仍是 Tab 焦点。语义与常见单选键盘交互不一致。

建议采用原生单选控件或实现单选组方向键和焦点规则，验证各项选择、重绘及读屏。静态检查；clinical-nursing 定向校验 19/19，未做键盘或读屏实测。
