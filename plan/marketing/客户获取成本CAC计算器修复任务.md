# 客户获取成本CAC计算器修复任务

- 工具页：`tools/marketing/marketing-cac-calculator.html`
- 行业目录：`marketing`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-11-marketing-第401批-CAC固定档位复核

# 第401批：获客成本固定金额档位复核（已无残留）

日期：2026-12-11　行业：marketing

## 复核结论

- `tools/marketing/marketing-cac-calculator.html` 的可见 FAQ（约 315 行）已明确“不能只看金额”，要求结合客单价、毛利率、LTV、现金回收周期和自有历史基线。
- FAQPage JSON-LD（约 115 行）同步为同一口径，未再出现 `CAC<100 优秀 / 100–500 良好 / >2000 偏高` 等固定金额分级。
- 主计算输出为“仅金额档位（非评级）”，不给出优秀/良好等评价。
- 原卡所述固定金额档位在当前源码中已不存在，属前批已修复后的残留卡。

## 验证

- `node scripts/verify_marketing_calc.js marketing-cac-calculator` → 6/6。
- 新增 `CACNOFIX` 源码锁：页面不包含旧固定档位短语，FAQ 与 JSON-LD 均含“不能只看金额”。

## 剩余限制

- 不同行业 CAC 基线仍需用户用自有历史数据或行业报告比较，本页不提供通用金额阈值。

---
