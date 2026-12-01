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
