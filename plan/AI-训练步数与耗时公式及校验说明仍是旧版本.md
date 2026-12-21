# 训练步数和耗时公式、校验说明仍是旧版本

## 问题与定位

- `tools/ai/steps-per-epoch.html` 两个公式框及深度示例仍称步数为 `ceil(数据/单卡批次)`、与 GPU 数无关；实际计算为 `ceil(数据/(单卡批次×GPU数))`。例如 50000 条、单卡批次 64、4 卡，页面计算为 196 步，深度示例仍称 782 步。
- `tools/ai/epoch-time.html` 公式框仍称总步数 `ceil(轮数×样本数/批量)` 且时长按批量除以吞吐；实际代码先逐轮向上取整，再乘轮数，并按样本/秒、尾批补齐估算时长。公式框与输入单位、计算结果不一致。
- `augmentation-multiplier.html`、`best-epoch.html`、`attention-head-dim.html` 公式说明仍称输入无强校验、空值按 0，与当前必填和整数校验相反；`attention-flops.html` 深度算例也混入页面未计算的投影项并使用不同 S² 系数。

## 建议修复

按现有计算与单卡批次、吞吐单位重写各公式框和示例，并同步深度解析数据源、英文翻译及指南；加入基于多卡、不可整除尾批和缺项的页面文案回归核验。

## 本次复核失败依据

- `tools/ai/steps-per-epoch.html:115-116,263-267`、`guides/steps-per-epoch-guide.html:83`：50000 条、单卡批次 64、4 卡时实际 196 步，但描述仍称每卡步数不变，指南仍称 782 步。
- `tools/ai/epoch-time.html:115-116,271-272`：公式描述仍称步数除以样本/秒吞吐，漏乘每步批次，与实际尾批补齐估算不一致。
- `tools/ai/augmentation-multiplier.html:115,264-269`、`tools/ai/best-epoch.html:115,265-269`、`tools/ai/attention-head-dim.html:116,264-271`：公式仍声称空值按 0 或无强校验，实际要求必填并校验。
- `tools/ai/attention-flops.html:163-167,269-273` 及 `i18n/tools/content_deepdive.json:12342-12349`：深度算例仍用 2S²d 加投影项，而实际只算 4S²d；S=d=1024 时单层分别约 6.4×10⁹ 与 4.295×10⁹ FLOPs。
- 仅静态核对，未运行页面。

## 修复记录（2026-12-02）

### 原问题
1. steps-per-epoch：指南算例仍按 ⌈50000/64⌉=782 步（未除 GPU 数），代码为全局批量 ⌈N/(batch×GPU)⌉=196 步/轮。
2. epoch-time：页面 desc/指南仍按步数÷吞吐、每步 50ms 模型；代码为逐轮 ceil 后×轮数、补齐样本量÷吞吐(样本/秒)。
3. augmentation-multiplier / best-epoch / attention-head-dim：公式仍称无强校验、空值按 0 兜底；实际必填并校验整数/非负。
4. attention-flops：深度算例混入页面未计算的投影项（2S²d+4Sd²≈6.4×10⁹）；代码只算自注意力 4S²d。

### 修复位点
- `guides/steps-per-epoch-guide.html` + guide json：示例改全局批量 256、196 步/轮。
- `tools/ai/epoch-time.html` desc、`guides/epoch-time-guide.html` meta 与算例、guide json：改补齐样本量÷吞吐口径；新例 10000/32/3 轮/800 样本/s → 313 步/轮、939 步、补齐 30048 样本≈37.6s（node 复算 30048/800/3600≈0.01043h）。
- 三页 formula-eq 校验口径改为拒绝计算；同步 `i18n/tools/en/ai/{augmentation-multiplier,best-epoch,attention-head-dim}.json`。
- `tools/ai/attention-flops.html` 场景条目与算例、`content_deepdive.json`、en dict：去掉投影项，单层 4·S²·d，S=d=1024≈4.30×10⁹ FLOPs，12 层≈5.15×10¹⁰（node 复算 4×1024²×1024=4.295e9，×12=5.154e10）。

### 验证证据
- ai verify：calc 154/154；STEPGUIDE/EPOCHDOC/VALDOC/FLOPSDOC 源码探针 OK。
- 改动 JSON 全部 JSON.parse 通过。

### 剩余限制
- epoch-time 并行效率系数（0.7–0.9）仍为经验提示，未接入计算；多卡加速比未建模。
