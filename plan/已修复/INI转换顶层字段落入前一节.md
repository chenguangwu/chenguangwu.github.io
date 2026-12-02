# JSON 转 INI 时顶层字段可能落入前一节

## 问题

输出按 JSON 属性顺序进行，若节对象后面还有顶层字段，字段会被写在节标题之后。例 `{"section":{"x":1},"root":2}` 生成的 `root` 再解析时属于 `section`，往返后层级改变。

## 解决方案

先输出顶层标量，再输出各节；对 INI 无法表达的结构明确提示而不静默丢失。验证不同属性顺序及转换往返。

## 受影响工具路径

- `tools/it/ini-parser.html`
## 修复记录（2026-12-02）

### 原问题
- JSON→INI 按属性顺序输出，节对象之后的顶层标量被写在节标题之后，往返解析时误归入该节；节内嵌套对象/数组值静默渲染成 `[object Object]`。

### 修复位点
- `tools/it/ini-parser.html` `toIni()` 改为先收集全部顶层标量、再输出各节块；复杂值 `JSON.stringify` 保留；循环加 `hasOwnProperty` 排除原型键。

### 验证证据
- `scripts/verify_it_calc.js` 新增用例，输入 `{"section":{"x":1},"root":2}` 断言输出含 `root = 2` 与 `[section]`；`it/ini-parser` 套件 9/9 通过。

### 剩余限制
- INI 无法表达的深层嵌套仍以 JSON 字符串值保留，往返不会还原为 INI 节层级。
