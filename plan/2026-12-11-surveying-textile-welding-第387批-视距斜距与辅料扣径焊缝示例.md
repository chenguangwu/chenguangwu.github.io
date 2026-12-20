# 第387批：视距斜距口径、水平距 ±90° 与辅料扣径/焊缝示例

日期：2026-12-11
行业：surveying / textile / welding

## 复核卡

1. `plan/复核失败/视距测量-模型假设与角度校验.md`
2. `plan/复核失败/辅料规格-纽扣直径和历史条件.md`
3. `plan/复核失败/角焊缝强度-输入长度与扣除口径不清.md`

## 修复

### 视距测量

`tools/surveying/stadia-distance.html`

- 斜距由错误的 `100×s` 改为 `100×s×cosα`：主结果、辅助表、中英文标签、FAQ、深度示例统一；α=30°、s=1.5 m 的示例给出斜距 129.904 m、平距 112.5 m、高差 64.952 m，并明确只有 α=0 时斜距才等于 150 m。
- 公式框补 `|α|≤90°` 校验口径。

`tools/surveying/horizontal-distance.html`

- 主算与 extras 的竖直角守卫由 `>90°` / `≤90°` 改为 `≥90°` / `<90°`：±90° 时 `tanα` 无定义，不能再输出巨大“坡度”。
- extras 无效时清空 `hdChart` / `hdTable` / `hdDiff`，不保留上一轮辅助表与导出内容。
- 公式框同步“严格在 −90°～90° 之间（不含 ±90°）”。

数据源：`i18n/tools/content_deepdive.json`、`i18n/tools/en/surveying/stadia-distance.json` 同步新斜距口径与算例。

### 辅料规格

`tools/textile/fuliao-lalian-niukou-guige.html`

- 删除 `gap*2+2` 的纽扣直径推断与结果卡；公式、结果提示明确“本页不根据间距推断直径，须按门襟宽/材质/扣眼条件选型”。
- 缝份余量改为必填：留空提示“留空不等于 0”，不再静默按 0 处理；负数继续拦截。
- 历史记录缺余量时显示“未记录”，恢复为空值并触发必填提示，不按 0 回填。
- 标题/简介去掉“扣径参考”，改为“纽扣数量与拉链长度”。

数据源：`i18n/tools/textile.json`、`i18n/tools/textile-body.json`、`i18n/tools/en/textile/fuliao-lalian-niukou-guige.json` 同步。

### 角焊缝

`tools/welding/weld-strength.html`

- 深度示例改为“单条连续焊缝”：L=200 mm 扣两端 2×6 mm 得 188 mm，与页面“单段扣 2h_f”的口径一致。
- 场景与示例明确：双面焊/多段焊须逐段扣除端部后求和，不把两侧总长统一只扣一次；端部数量与适用条件按工艺文件和现行规范确认，不在页面臆定。
- `i18n/tools/content_deepdive.json` 同步示例与场景。

## 验证

- `node scripts/verify_surveying_calc.js`：317/317
- `node scripts/verify_textile_calc.js`：136/136
- `node scripts/verify_welding_calc.js`：124/124
- 相关 JSON 全部 `JSON.parse` 通过

## 口径说明

- 视距斜距按页面自身 D=100·s·cos²α 模型推导为 100·s·cosα，未引入新常数。
- 角焊缝示例只保留单条连续焊缝这一无争议情形；双面焊端部数量仍须专业确认，页面不给出具体数字。
