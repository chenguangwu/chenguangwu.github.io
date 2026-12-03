# 交叉熵说明与 AUC 算例仍使用旧口径

## 问题与定位

- `tools/ai/cross-entropy.html` 公式框仍写“无强校验，空值按 0 兜底”，并把概率 0 或 1 笼统描述为发散；当前计算器已严格校验，正确预测端点按极限返回 0，说明与实际行为矛盾。
- `tools/ai/auc-rank.html` 按升序正例秩和计算 `U/(nPos×nNeg)`，但深度解析和示例仍写 `1−U/(nPos×nNeg)`。示例正类秩和 11、正负例各 3 时，页面公式对应 5/9≈0.556，深度示例却给 0.444。明细表还用 `sumRank.toFixed(0)`，会把 0.5 秩和四舍五入显示，无法与保留小数的 U 核对。

## 建议修复

同步修正交叉熵公式框的空值和端点说明；统一 AUC 的秩序、U 定义、示例及并列处理，明细保留必要的小数精度，并将深度内容数据源和英文描述一并核验。

## 本次复核失败依据

- `tools/ai/cross-entropy.html:171,271-276` 与 `i18n/tools/content_deepdive.json:12550-12551`：FAQ 仍把 p 为 0 或 1 笼统说成数值爆炸，而正确预测端点 y=1,p=1 或 y=0,p=0 按计算代码得到 0。
- `guides/auc-rank-guide.html:76-83` 与 `i18n/guides/auc-rank-guide.json:14,24`：指南仍写 AUC=1−U/(n₁n₂)，正负例各 3、正例秩和 11 的示例写 0.444；页面 `tools/ai/auc-rank.html:270-273` 使用 U/(nPos×nNeg)，该例为 5/9≈0.556，示例和中英文口径未统一。
- `tools/ai/auc-rank.html:115-116,265-278`：一正一负得分并列、正例平均秩 1.5 时计算为 0.5，但文字仍将 AUC 描述为正例得分严格更高的概率（此例为 0），并列口径未统一。
- 仅静态推导，未运行页面。

## 修复记录（2026-12-02）

### 原问题
1. cross-entropy：FAQ/JSON-LD 仍称 p=0/1 一律 log(0) 数值爆炸；代码正确端点按极限返回 0、错误端点无定义，说明与行为矛盾。
2. auc-rank：页面用 U/(nPos·nNeg)，指南/深度仍写 1−U/(n₁n₂)；示例秩和 11、3/3 页面 5/9≈0.556，旧文给 0.444；并列配对口径未注明按 0.5 计。

### 修复位点
- `tools/ai/cross-entropy.html`：FAQ dd 与 FAQPage JSON-LD 文案改为端点分类口径（正确端点 0 / 错误端点无定义）；同步 `i18n/tools/content_deepdive.json` 与 `i18n/tools/en/ai/cross-entropy.json`。
- `tools/ai/auc-rank.html`：formula-desc、场景条目、互补判读公式说明补并列 0.5 口径；移除「空值按 0 兜底」旧校验描述。
- `guides/auc-rank-guide.html`：公式改 U₁/(n₁·n₂)，示例改 AUC=5/(3×3)=0.556；同步 `i18n/guides/auc-rank-guide.json` 与 `i18n/tools/en/ai/auc-rank.json`。

### 验证证据
- ai verify：calc 150/150 通过；CEFAQ/AUCFORM 源码探针 OK；既有并列秩 4.5→AUC 0.3750 用例仍在。
- 改动 JSON 全部 JSON.parse 通过；FAQPage LD 解析通过。

### 剩余限制
- 并列 0.5 口径为 Mann-Whitney 标准约定；未做真机点击。

## 本次复核失败（静态推导，未实测）

- 修复记录称 AUC 场景条目已补充并列按 0.5 计，但 `tools/ai/auc-rank.html:163` 仍将 AUC 等同于正例得分严格高于负例的概率；一正一负同分时，该概率为 0，而页面 `:270-273` 按平均秩计算的 AUC 为 0.5。`i18n/tools/en/ai/auc-rank.json:27` 对当前场景文本的英文翻译同样没有并列说明，与修复记录不符。
- 仅静态核对文案和计算公式，未运行页面或英文态。
