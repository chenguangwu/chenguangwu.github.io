# CSS 圆角：模式切换、预设和收藏缺少键盘操作

- 受影响工具：`tools/design/css-border-radius.html`
- 问题：简单模式与 8 点控制的切换使用带 `onclick` 的普通 `div`，预设和收藏卡片也由 `div` 与 `span` 点击事件实现，缺少键盘可聚焦及激活机制。键盘用户无法直接切换模式、应用预设或管理收藏；依据源码，待浏览器复核。
- 解决方案：使用语义化按钮或完整的标签页模式，提供可访问名称、选中或收藏状态及明显焦点；将应用和收藏设为独立操作，验证 Tab、方向键、Enter、空格和屏幕阅读器。

## 2026-12-01 复核失败（静态证据）

- `tools/design/css-border-radius.html:576-590,593-606,609-639`：收藏或取消收藏后重建预设及收藏按钮区的 `innerHTML`，删除原有焦点元素而未恢复焦点；收藏区的取消收藏按钮没有 `aria-pressed`，与预设区不同。
- 本次仅静态核对，未进行浏览器验证。

## 修复记录（2026-12-02）

- 现状：模式切换（简单/8点）、预设/收藏标签页、应用预设与收藏按钮均已是 `<button type="button">`，带 `role="tab"`/`aria-selected` 与 `aria-label`，可 Tab 聚焦、Enter/空格激活。
- 修复位点：`tools/design/css-border-radius.html`
  - 收藏区取消收藏按钮补 `aria-pressed="true"`，与预设区收藏按钮一致。
  - `togglePresetFav` 重建后按预设序号把焦点还给对应 `.fav-icon`；`removeFav` 先记录被删项名称，重建后在收藏区按名称找回按钮聚焦，已删项则聚焦收藏区首位，避免键盘焦点丢失。
- 验证：`node scripts/verify_design_calc.js` 445/445；CSSRAD OK 静态守卫断言收藏区 `aria-pressed` 与两处焦点恢复代码。
- 剩余限制：未在真机用 Tab/方向键/Enter/空格与读屏器走查完整焦点序；方向键在标签页/预设网格间的 roving-tabindex 导航未实现，属后续增强。


## 再次复核（2026-12-02）

- `tools/design/css-border-radius.html:200-202,401-411` 模式按钮声明 role=tab，仅提供点击切换，源码未见左右方向键处理；原卡要求完整标签页模式并验证方向键，修复记录也明确方向键导航未实现。
- 以上为静态源码推导，未运行页面或项目代码。
