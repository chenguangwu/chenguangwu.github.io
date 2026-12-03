# JSON 转代码：Python 嵌套数组生成无效语法

- 工具：`tools/it/json-to-code.html`
- 状态：Chrome 375px 页面复现；用 Python `compile()` 核验语法错误。

输入 `{"a":[null]}` 并选择 Python，生成 `a: List[Optional[Any] = None]`；输入 `{"a":[[]]}` 生成 `a: List[List[Any] = []]`。两者均为 SyntaxError。源码 `pyPrim` 和空数组分支把字段默认值直接嵌入类型字符串，递归数组时赋值语法被放进 `List[...]`。

建议把类型表达式与字段默认值分开表示：递归推断函数只返回合法类型，字段输出阶段决定是否添加默认值；空列表的默认值应遵循所选 Pydantic 版本的工厂方式，且区分字段本身可空与数组元素可空。验证上述样例、`null`、空列表、嵌套空列表、普通多维列表，实际编译生成代码并在声明的 Pydantic 版本中加载模型和验证样例。
