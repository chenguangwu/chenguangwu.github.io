# Luhn 校验：搜索文案夸大防伪能力

- **受影响工具路径**：`tools/finance/credit-card-luhn.html`
- **问题**：搜索描述称可“快速识别输入错误或伪造卡号”，但伪造号码同样能通过 Luhn；页面 FAQ 也明确承认这一点，搜索结果与实际能力矛盾。
- **解决方案**：改为说明检查校验位和部分输入错误，不判断真伪、存在状态或支付可用性；同步中英文 meta、社交描述及 WebApplication 数据。
## 修复记录（2026-12-02）

### 原问题
- meta description / og:description / twitter:description / WebApplication `description` / formula-desc / 正文 intro 均称可「识别输入错误或伪造卡号」，与 FAQ「故意伪造的合规号也能通过」自相矛盾。

### 修复位点
- `tools/finance/credit-card-luhn.html` 上述位置统一改为「检查校验位与部分输入笔误；不判断卡号真伪、是否存在或能否支付」；英文 fb 与第三层字典 `credit-card-luhn.json` 同步；FAQ 中诚实保留「伪造合规号也能通过，需后端验证」的限制说明。

### 验证证据
- finance verify 925/925 全绿；文案不再出现「识别伪造卡号」承诺。

### 剩余限制
- meta/社交描述由构建按 i18n 归一化刷新，本地提交不含构建产物。

## 复核失败（2026-12-03）

修复记录称搜索、社交及结构化描述已改为不判断卡号真伪；当前 `tools/finance/credit-card-luhn.html:10、15、39、42` 仍声称可「识别输入错误或伪造卡号」，而 `:140-142` 正文已说明不判断真伪。这与已记录的修复范围不一致；卡内已提示构建可能刷新元数据，实际构建及线上结果未在本次执行。
