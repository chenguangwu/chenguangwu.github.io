# Rabbit 加密：输入清空后仍可复制旧结果

## 问题

先加密任意非空文本，然后清空输入框并再次点击加密或解密，`process()` 在清空输出之前因空输入直接返回。输出框仍保留上次的密文或明文，复制按钮仍可使用，容易误认为结果对应当前输入。密钥、IV 或格式改变后旧结果也不会主动失效。

## 解决方案

输入或参数变更时明确标记结果过期并禁用复制；执行前先清空旧输出，空输入时显示明确提示。验证修改密钥、IV、格式、清空输入及失败后均无法复制陈旧结果。

## 受影响工具路径

- `tools/it/rabbit.html`（`process`、输入控件和 `copyResult`）

## 修复记录（2026-12-02）

- 问题定位：`process()` 空输入分支直接 return，不清空旧输出；`copyResult()` 只判输出非空即可复制；参数变更无失效机制。
- 修复位点：`tools/it/rabbit.html`
  - 新增 `__rabbitValid` 结果有效性标记与 `__rabbitInvalidate()`（置否并清空输出）；
  - `process()` 开头先 `__rabbitInvalidate()`，空输入提示后返回；成功才置 `__rabbitValid=true`，catch 内再次失效并清空；
  - `copyResult()` 守卫：`!__rabbitValid || !r` 时提示「暂无可复制的有效结果」并停止；
  - 为 `input/key/iv/outputFormat` 绑定 `input/change` 事件，变更即失效并清空旧输出；`clearAll()` 同步失效。
- 验证证据：`node scripts/verify_it_calc.js it/rabbit` **8/8**；`RABSTALE` 源码探针断言 copyResult 守卫 `__rabbitValid`、存在 `__rabbitInvalidate` 与输入监听；既有 5 条基线保持通过。
- 剩余限制：`__rabbitValid` 为闭包私有变量，桩内不直读，守卫逻辑以源码形态断言；真机复制按钮禁用态建议复核。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
