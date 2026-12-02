# 凝血 INR：APTT 互转宣传与实际功能不符

- 受影响工具：`tools/clinical-lab/coagulation-inr.html`
- 问题：搜索描述及工具简介宣传“PT/APTT/INR 互转”，实际页面只计算 PT 与 INR 正反向关系，并单独计算 APTT 与对照值之比，没有 APTT 与 INR 或 PT 的互转功能，容易误导用户对结果的理解。
- 方案：以实际支持的 PT–INR 换算和 APTT 比值重写中英文简介与 SEO 文案；临床上不成立的互转不应为迎合宣传而添加，公式和适用限制由专业人员核验。

## 本次复核失败依据

- `tools/clinical-lab/coagulation-inr.html:13,16,38,41,64,306-308,324-326,354-357`：页面 SEO、中英文结构化内容仍宣称 PT/APTT/INR 互转，实际仅 PT 与 INR 正反换算及 APTT 比值；`tools/clinical-lab/index.html:86`、`guides/coagulation-inr-guide.html:74-76` 也保留互转宣传。
- 仅静态核对，未运行页面；临床内容仍需专业审核。

## 修复记录（2026-12-02）

### 原问题
页面 SEO、中英文简介、分类卡与指南宣传「PT/APTT/INR 互转」，实际仅支持 PT↔INR 正反换算及 APTT 与对照值比值；APTT 与 INR/PT 之间不存在页面所宣传的互转。

### 修复位点
- `tools/clinical-lab/coagulation-inr.html`：og/description/twitter/FAQPage LD/desc-en 全部改为实际功能口径（PT、对照 PT、ISI → INR，可由 INR 反算 PT；另给 APTT 比值）。
- `tools/clinical-lab/index.html:86`：分类卡中英描述同步。
- `guides/coagulation-inr-guide.html`：meta/Article LD/lead/正文同步；`i18n/guides/coagulation-inr-guide.json` 字典键与译文同步。
- i18n 源：`clinical-lab.json` intro、`_en_desc.json`、`slug-en.json` ed、`en/clinical-lab/coagulation-inr.json` map 同步；未新增任何临床不成立的互转公式。

### 验证证据
- clinical-lab verify：198/198；INRCOPY 源码探针断言页面/指南/分类卡三文件无「互转 / Convert between PT / PT/APTT/INR」旧表述。
- 改动 JSON 全部 JSON.parse 通过。

### 剩余限制
- INR 目标区间、PTA/APTT 判读阈值仍属临床口径，本卡只纠正功能宣传，未改动任何阈值；用药调整仍由医师决定。
