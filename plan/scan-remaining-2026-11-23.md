# 全站剩余任务清单（2026-11-23）

> 历史批次记录已归档到 `plan/已修复/`，本文件只保留**仍未到期、不可提前执行**的事项。
> 8 类全量扫描结论见文末「已收口基线」，不再逐批重复展开。

## 当前剩余

| 事项 | 状态 | 可执行时间 | 处置口径 |
|---|---|---|---|
| `TOOLBOX-REDIRECT` 迁移壳清理（第二批） | 已完成本地删除（5643565a6），待推送部署后提交死链 | 2026-12-22 | 15 个到期存根已物理删除、`_redirect_stubs_todo.md` 已更新、`sitemap-deadlinks.xml` 已含全部旧 URL（简繁）；推送并确认部署 success 后运行 `_submit_indexnow_deadlinks.py` 默认校验提交 |

- 2026-12-14 第 673 批已物理删除到期存根 29 个（commit `09bff501`）；2026-12-22 第二批又删除 15 个工具页存根与 5 个指南页 meta-refresh 存根（commit `5643565a6` 及补删提交），当前全站迁移存根剩 **0 个**。
- 项目规则 AGENTS §4.6：物理删除后必须等线上部署 `success`，再执行 `python3 _submit_indexnow_deadlinks.py`，不得提前提交。

## 已收口基线（不再列为任务）

| 类别 | 结论 |
|---|---|
| 1 功能 Bug | 4,925 页加载期 0 缺陷；第 554 批 4,822 页全量点击烟测仅 1 处真实缺陷（猜数字 `loadBest`）已修；第 559 批 4,615 页默认值计算扫描仅正则可视化状态图 `undefined` 1 处真实缺陷，已修并复验 0；第 560 批电费页补齐阶梯/峰谷计算；TWSTRS 满分口径、宠物喂食与连续性指南错配已修 |
| 2 UI 布局 | 全站 UX 8.64/9；行业首页 320px 已修；工具页 4,822 个 320px 全量复扫 0 真实溢出；非工具页 3,456 个复扫 0 真实溢出 |
| 3 中英文 | 指南 3,250 有效页、工具 4,822 页英文正文/标题/描述复扫 0 中文残留；简体态 4,822 页全量扫描，真实缺中文 4 处已补，复验 0 |
| 4 SEO 文案 | 工具/指南描述 <70 = 0；重复 title/desc = 0；TWSTRS 85 分制统一；4,616 工具页 / 207 分类页 / 3,250 指南页 canonical、og:image、JSON-LD 全覆盖 0 缺失；4,616 工具页 FAQPage 4,616 个、重复 0 |
| 5 新增同类工具 | 9 个纯前端工具已交付（trash-bag-size、winter-feed-syrup、box-fit、water-filter-lifespan、ac-energy-cost、appliance-lifespan、repair-or-replace、water-heater-sizing、ev-charging-cost） |
| 6 无用脚本 | 累计清理 `_en-i18n` 1,017 个、`scripts` 1,235 个 |
| 7 批量误插 | 占位 `formula-desc` 0；65 页通用历史模块命名统一；连续性指南无关相关工具已修 |
| 8 其他 | 全站加载 0 缺陷；核心页元数据补齐 |

## 参考文档（非任务）

- `plan/guidelines-map.md`：指南与量表版本台账，供改医学/健康类页面前核对版本。
- `plan/units-factors.md`：单位与换算因子基准，供农业/工程类页面复算。
- `plan/page-ledger.json` 已清空并删除（无在途批次，不再保留空模板）。
