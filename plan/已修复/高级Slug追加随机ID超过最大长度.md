# 高级 Slug 追加随机 ID 超过最大长度

## 问题

工具先按最大长度截断，再追加分隔符和 6 位随机 ID，因此开启追加选项后会超过设定限制。例如最大长度 5、输入 hello 时结果长度为 12。

## 解决方案

截断前预留后缀长度；当限制不足以容纳后缀时提供清楚的提示或明确策略。验证边界长度、不同分隔符、批量结果及关闭 ID 的情况。

## 受影响工具路径

- `tools/it/slug-generator-advanced.html`


## 修复记录（2026-12-02 复核批）

- 修复位点：slugify 追加随机 ID 时先预留「分隔符 + 6 位 ID」长度，截断主体到 maxLen-reserved，再拼后缀；总长不再超过最大长度。verify 新增 SLUGLEN 探针：maxLen=5、追加 ID，断言产物长度 ≤5；slug-generator-advanced 定向 7/7 通过。
