# 第952批：JSON 转代码多语言根数组维度、整数范围、Java 嵌套类、Protobuf 导入与 Python 类型/默认值

## 复核失败（2026-12-08）

整数范围仍不完整：`rustPrim` 对所有整数直接返回 `i64`，输入 `{"n":9223372036854775808}` 超出 i64 上限，生成类型无法承载样例。Go 和 Protobuf 超过 JS 安全整数时返回 `string`，但原 JSON 数值并非字符串，不能直接按生成类型读取原数据，页面没有说明须转换输入。另 `JSON.parse` 已先将大整数舍入，接近类型边界时推断依据可能失真。

建议保留数字原始字面量进行范围判断，各语言使用可承载且与 JSON 数值映射兼容的类型；不能安全表达时明确拒绝或说明需额外转换。增加 i64 边界、2⁵³ 边界和反序列化回归。源码静态核对；`node scripts/verify_it_calc.js json-to-code json-to-tsv` 50/50，现有范围用例未覆盖上述情形；未重新运行真机或编译器。其他修复项仍有上述历史验证记录，本次未逐项重测。

- 工具：`tools/it/json-to-code.html`
- 原卡：`JSON转代码-多语言根数组维度与整数范围.md`、`JSON转代码-Java多公共类与Protobuf缺少导入.md`、`JSON转代码-Python嵌套数组类型包含赋值语法.md`
- 状态：已修复并本地提交（未推送）

## 修复内容

1. **根数组维度**
   - TypeScript `Root = number[][]`；Go `[][]int`；C# `List<List<int>>`；Kotlin `List<List<Int>>`；Rust `Vec<Vec<i64>>`；Python `List[List[int]]`。
   - Java `Root extends ArrayList<List<Integer>>`，元素为对象时生成 `RootItem`；对象数组元素类改为**包内顶层 class**（`class RootItem`，非 `public`），避免 `Root` 与 `public class RootItem` 两个 public 顶层类无法编译；更深层对象仍生成同文件包内顶层类。
2. **整数范围**
   - Java：`Integer` → `Long`（超 int32）→ `BigInteger`（超 `Number.MAX_SAFE_INTEGER`），并补 `import java.math.BigInteger;`。
   - Go：`int` → `int64` → `string`；C#：`int` → `long` → `System.Numerics.BigInteger`；Kotlin：`Int` → `Long` → `java.math.BigInteger`；Protobuf：`int32` → `int64` → `string`。不静默生成无法承载输入的窄类型。
3. **Java 多公共类**
   - `javaBody(obj,typeName,indent,nested,topNonPublic)` 支持缩进、`public static class` 与包内顶层 `class`；对象根的子对象生成 `Root` 内 `public static class RootX`；根数组元素类生成同文件包内顶层 `class RootItem`。
4. **Protobuf 导入与嵌套数组**
   - 引用 `google.protobuf.Value` 时自动补 `import "google/protobuf/struct.proto";`。
   - `protoNestedArray()` 检测任意嵌套 repeated，命中时停止生成并输出中英双语提示：用包装 message 表示内层数组，或改用其他语言；不再压平成一维 repeated。
5. **Python 类型与默认值分离**
   - `pyPrim(null)` 返回 `Optional[Any]`（不再内嵌 `= None`）；空数组字段类型 `List[Any]`，深层空数组 `List[List[Any]]`；字段层单独追加 `= None` 或 `= Field(default_factory=list)`；导入 `from pydantic import BaseModel, Field`。
6. **英文态动态文案**
   - `jcT()` 不再强依赖 `TBKit` 存在：`?lang=en-US` 或 `html lang=en` 下直接切英文；Protobuf 嵌套限制、标量包装等生成注释不再输出中文。
7. **用例可读性**
   - 页面暴露 `window.__jcLastCode` 保存高亮前原始代码；回归用例读取该变量，避免测试桩剥离高亮 `<span>` 时在 token 间插入空格导致 `import java.util. List` 之类误判。

## 验证

- `node scripts/verify_it_calc.js it/json-to-code`：**34/34**。
- `node scripts/verify_it_calc.js`：**3016/3016**。
- `node scripts/_en_i18n_probe.mjs --check it/json-to-code`：残留 **0**。
- `python3 _audit_assets.py --check`：0 死链 / 0 lang 缺失 / 0 重复 id。
- `python3 _test_static.py`：通过。
- 真机 Chrome 中英文 375px：二维根数组、Java 大整数与嵌套对象、Java 根对象数组、Protobuf 嵌套限制、Python 空数组/嵌套空数组、英文态动态注释均无 `pageerror`。
- `javac` 实际编译通过：Java 根对象数组（`Root` + `class RootItem` + `class RootItemY`）、`ArrayList<List<Integer>>`、`Long`/`BigInteger` 字段、对象根嵌套 `public static class`。
- `python3 -m py_compile` 通过：`List[Optional[Any]]`、`Field(default_factory=list)`、`List[List[Any]]`。
- 未运行全量 `scripts/run_gates.py`；按门禁节奏留待下一轮统一跑。

## 复核处置（2026-12-08，r20a，部分闭环）

- 已补：Rust `rustPrim` 整数按 i64 范围 [-2^63, 2^63-1] 判断，超出退回 `serde_json::Value`（源码守卫 RUSTOVF 在位）；小整数仍 i64，二维 `Vec<Vec<i64>>` 既有回归不变。
- 残留（未闭环）：浏览器 `JSON.parse` 在 2⁵³/2⁶³ 边界已把大整数舍入为 double，double 比较在边界附近不可靠（实测 9223372036854775808 解析为 9223372036854776000），仅凭数值无法稳定判定 i64/int64 溢出；Go/Protobuf 超安全整数转 string 后原 JSON 数值并非字符串，页面也未提示需额外转换。可靠做法需保留原始数字字面量做范围判断（深层改造，下一轮）。
