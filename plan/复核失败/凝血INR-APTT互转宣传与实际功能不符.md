# 凝血 INR：APTT 互转宣传与实际功能不符

- 受影响工具：`tools/clinical-lab/coagulation-inr.html`
- 问题：搜索描述及工具简介宣传“PT/APTT/INR 互转”，实际页面只计算 PT 与 INR 正反向关系，并单独计算 APTT 与对照值之比，没有 APTT 与 INR 或 PT 的互转功能，容易误导用户对结果的理解。
- 方案：以实际支持的 PT–INR 换算和 APTT 比值重写中英文简介与 SEO 文案；临床上不成立的互转不应为迎合宣传而添加，公式和适用限制由专业人员核验。

## 本次复核失败依据

- `tools/clinical-lab/coagulation-inr.html:13,16,38,41,64,306-308,324-326,354-357`：页面 SEO、中英文结构化内容仍宣称 PT/APTT/INR 互转，实际仅 PT 与 INR 正反换算及 APTT 比值；`tools/clinical-lab/index.html:86`、`guides/coagulation-inr-guide.html:74-76` 也保留互转宣传。
- 仅静态核对，未运行页面；临床内容仍需专业审核。
