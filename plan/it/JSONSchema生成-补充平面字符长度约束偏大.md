# JSON Schema 生成器对补充平面字符的长度约束偏大

- 路径：`tools/it/json-schema-generator.html`。Chrome 375px 勾选“最小/最大”，输入 `{"x":"😀"}`，x 的 schema 输出 `maxLength: 2`。源码用 JavaScript `value.length` 统计 UTF-16 码元，单个 emoji 占两个码元；[JSON Schema 2020-12 长度定义](https://json-schema.org/draft/2020-12/json-schema-validation#section-6.3.1)按字符数，导致本来依据样本生成的上限偏宽。其他草案需分别核对。
- 建议方案：按照所选 schema 草案规定的字符计数生成 `maxLength`，处理合法代理对并明确孤立代理策略；避免误用用户感知字素簇长度，因为它与 schema 字符计数不一定相同。解释示例推断出的约束可能不适合作为生产上限，并允许用户关闭或编辑。
- 验证：BMP 字符、补充平面字符、组合字符、多个 emoji 和空串分别检查生成数值，用对应草案的独立校验器验证边界长度；覆盖所有版本及移动端。当前仅上述单 emoji 样例实测。
