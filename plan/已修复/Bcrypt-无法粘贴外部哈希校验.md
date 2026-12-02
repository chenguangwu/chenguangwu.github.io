# Bcrypt：无法粘贴外部哈希校验

## 问题描述
校验提示要求先生成或粘贴哈希，但验证函数只读取只读的生成结果框，也没有其他哈希输入，无法通过正常界面验证已有外部哈希。

## 解决方案
提供独立可编辑的验证哈希输入或允许编辑结果框，清晰区分生成和验证；验证外部有效哈希、错误口令和无效格式。

## 受影响工具路径
- `tools/it/bcrypt.html`
## 修复记录（2026-12-02）

### 原问题
- `verify()` 只读 `#hashOut`（生成结果，readonly），界面没有粘贴外部已有 Bcrypt 哈希的入口，无法校验外部哈希。

### 修复位点
- `tools/it/bcrypt.html` 在 `#hashOut` 下方新增可编辑输入 `#hashInput`（占位「粘贴已有 Bcrypt 哈希」）；`verify()` 改为优先读取 `#hashInput`，为空时回退 `#hashOut`。

### 验证证据
- `scripts/verify_it_calc.js` 新增 `it/bcrypt` 源码形态用例 `BCBEXT`：断言页面含 `id="hashInput"` 且 `verify()` 读取 `hashInput`；bcrypt 套件 3/3 通过。

### 剩余限制
- 沙箱无 bcryptjs 库，真实哈希匹配/口令错误/无效格式的运行时比对未在桩内实测；序号守卫（卡20）已在本页，Worker 迁移与取消入口仍待真机/架构裁断。
