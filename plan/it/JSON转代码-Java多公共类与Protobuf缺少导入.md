# JSON 转代码：Java 多公共类及 Protobuf 缺少导入

- 工具：`tools/it/json-to-code.html`
- 状态：Chrome 375px 页面复现生成文本；`javac` 与 `protoc` 验证对应编译错误。

1. 选择 Java，输入 `{"x":{"a":1}}`，输出在同一代码块中依次声明 `public class Root` 和 `public class RootX`。Java 每个公共顶层类须在同名文件中声明；将两个公共类放入 `Root.java` 时 `javac` 报 RootX 应在 `RootX.java` 中声明。工具未提供分文件结果或提示。
2. 选择 Protobuf，输入 `{"a":null}`，输出引用 `google.protobuf.Value`，却没有 `import "google/protobuf/struct.proto";`。用本机 `protoc` 对该生成结构编译，报 `"google.protobuf.Value" is not defined`。

建议 Java 生成嵌套静态类、非公共辅助类，或明确按类拆分输出并提供文件名；检查多层对象及循环命名冲突。Protobuf 按实际引用按需加入标准类型导入，并区分 null 与未知结构的语义。验证上述样例及深层对象、对象数组、空对象、含和不含 Value 的消息；将生成的完整结果按页面提供的文件组织方式交给真实编译器编译，并覆盖复制和导出。
