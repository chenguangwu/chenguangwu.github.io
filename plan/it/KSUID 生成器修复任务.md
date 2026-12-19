# KSUID 生成器修复任务

- 工具页：`tools/it/ksuid-generator.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：KSUID-标准表仍称字典序即生成时间序

# KSUID：标准表仍称字典序即生成时间序

- 工具：`tools/it/ksuid-generator.html`。
- 复核：主体 FAQ 和源码注释已解释偏移与同秒随机排序，但「公式与标准引据」表中中英文仍写“字典序即时间序” / “lexical order = time order”，未说明同一秒内随机负载决定排序，容易误解为严格生成先后。
- 修复建议：表格中英文均明确跨秒按时间排序、同秒不保证生成先后，并对照相关字典及构建后文案。
- 验证：源码静态核对；`node scripts/verify_it_calc.js ksuid-generator` 3/3，现有测试未覆盖表格表述；未做英文运行态验证。


### 本轮处置（r20a 第29批）
- 改动：标准表该行中英文改为「跨秒按时间排序，同一秒内先后由随机负载决定、不保证严格时序」，删除「字典序即时间序 / lexical order = time order」的绝对表述。
- 证据：`node scripts/verify_it_calc.js ksuid-generator` 3/3；探针 KSUIDSORT 断言新限定文案存活、旧绝对表述已移除。
- 残留：未做英文运行态真机探针与繁体配对。

---
