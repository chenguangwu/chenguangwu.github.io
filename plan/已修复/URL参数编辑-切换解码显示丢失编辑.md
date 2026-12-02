# URL 参数编辑：切换解码显示丢失编辑

## 问题
修改参数行或导入 JSON 后切换“值解码显示”，函数重新从原始 URL 输入解析并覆盖参数行，尚未提交的编辑、新增参数或导入内容会无提示丢失。

## 解决方案
将当前参数行作为状态来源，在切换时只调整显示编码，保留编辑内容、参数顺序和重复键；验证新增、编辑、导入后切换及切回。

## 受影响的工具路径
- `tools/it/url-params.html`

---

## 修复记录（2026-12-02）

**修复位点**：tools/it/url-params.html `toggleEncoding()`：旧实现切换开关后调用 `calcTool()`，从 urlInput 重新解析并覆盖参数行，未提交的编辑、新增参数、JSON 导入与重复键丢失。改为以当前参数行为状态来源，仅遍历行在解码/原始形态间转换（关态 encodeURIComponent、开态 urlParamsDec），保留顺序与重复键，最后 `renderUrl()`，不再 `calcTool()`。

**验证证据**：verify_it_calc.js `TOGGLE OK` 源码守卫：toggleEncoding 函数体不含 `calcTool()`、含 `renderUrl()`。定向验证 60/60 通过。

**剩余限制**：harness 桩不建模 text/template 行模板，参数行 DOM 渲染未在桩内覆盖；编辑后切换的真机集成态留待浏览器复核。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
