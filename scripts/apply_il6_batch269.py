# -*- coding: utf-8 -*-
"""第269批：IL-6 页 3 组机械修复
1) 缺失可选指标 → 标注「不完整评估」而非轻度/无炎症；负值/非有限值报错
2) 英文词典整体错位一位（index 25..67）+ 药名/Castleman/重度炎症/示例等错译
3) 删除未参与判断的「预期 CRP」宣称（页面 FAQ、结构化数据、深解析 JSON）
标记 IL6-B269
"""
import io
import json
import re

HTML = 'tools/rheumatology/il6-inflammation.html'
DICT = 'i18n/tools/en/rheumatology/il6-inflammation.json'
DD = 'i18n/tools/content_deepdive.json'

# ---------- 1. 页面逻辑 ----------
s = io.open(HTML, encoding='utf-8').read()


def rep(old, new, tag):
    global s
    if new in s:
        print('skip:', tag)
        return
    if old not in s:
        raise SystemExit('MISS: ' + tag)
    print('patch:', tag)
    s = s.replace(old, new, 1)


# 可选指标校验 + 缺项收集
rep("  if(!isFinite(il6)||!isFinite(crp)||il6<0||crp<0){",
    "  var __optBad=[];\n"
    "  [['esr',esr],['ferritin',ferritin],['plt',plt],['fib',fib]].forEach(function(p){\n"
    "    var raw=String(document.getElementById(p[0]).value||'').trim();\n"
    "    if(raw!=='' && (!isFinite(p[1]) || p[1]<0)) __optBad.push(p[0]);\n"
    "  });\n"
    "  if(__optBad.length){document.getElementById('result').innerHTML='<p style=\"color:var(--danger)\">'+(en?'⚠ ESR, ferritin, platelets and fibrinogen must be finite values ≥ 0 (leave blank if not tested).':'⚠ ESR、铁蛋白、血小板与纤维蛋白原须为不小于 0 的有限数值（未检测请留空）。')+'</p>';return;}\n"
    "  if(!isFinite(il6)||!isFinite(crp)||il6<0||crp<0){",
    '可选指标非法值报错')

# 缺项标记 + 分级门控
rep("  var inflamLevel=inflamScore>=8?(en?'Cytokine storm risk':'炎症风暴风险'):inflamScore>=5?(en?'Severe inflammation':'重度炎症'):inflamScore>=3?(en?'Moderate inflammation':'中度炎症'):(en?'Mild/no inflammation':'轻度/无炎症');",
    "  var __missing=[];\n"
    "  if(isNaN(esr)) __missing.push(en?'ESR':'ESR');\n"
    "  if(isNaN(ferritin)) __missing.push(en?'ferritin':'铁蛋白');\n"
    "  if(isNaN(plt)) __missing.push(en?'platelets':'血小板');\n"
    "  if(isNaN(fib)) __missing.push(en?'fibrinogen':'纤维蛋白原');\n"
    "  var __incomplete=__missing.length>0;\n"
    "  var inflamLevel=inflamScore>=8?(en?'Cytokine storm risk':'炎症风暴风险'):inflamScore>=5?(en?'Severe inflammation':'重度炎症'):inflamScore>=3?(en?'Moderate inflammation':'中度炎症'):(en?'Mild/no inflammation':'轻度/无炎症');\n"
    "  if(__incomplete) inflamLevel=(en?'Incomplete assessment (missing: ':'不完整评估（缺项：')+__missing.join(en?', ':'、')+(en?'): score covers entered items only':'）：评分仅覆盖已填项');",
    '缺项时不输出完整分级')

rep("  var inflamColor=inflamScore>=8?'#B91C1C':inflamScore>=5?'#B91C1C':inflamScore>=3?'#92400E':'#065F46';",
    "  var inflamColor=__incomplete?'#6B7280':(inflamScore>=8?'#B91C1C':inflamScore>=5?'#B91C1C':inflamScore>=3?'#92400E':'#065F46');",
    '缺项配色')

# 删除未使用的 crpExpected，软化机制归因
rep("  var crpExpected=il6>7?Math.min(il6*1.5,200):'<10';\n", "", '删除 crpExpected')
rep("consistency=en?'IL-6 and CRP concordantly elevated: classic IL-6→CRP pathway activation, indicating active inflammation.':'IL-6与CRP一致升高：经典IL-6→CRP通路激活，提示活动性炎症。';",
    "consistency=en?'IL-6 and CRP are both elevated: compatible with IL-6-driven inflammation, but the pathway attribution needs clinical correlation (infection, malignancy, other cytokines).':'IL-6与CRP同时升高：与IL-6驱动的炎症相符，但是否属经典IL-6→CRP通路需结合临床（感染、肿瘤、其他细胞因子）判断。';",
    '软化经典通路归因')

# FAQ 文案（页面内）
rep("工具按 IL-6>7 时 crpExpected=min(IL6×1.5,200) 估算，与实际比对判断一致性。",
    "一致性按 IL-6 与 CRP 的固定阈值组合判断（如 IL-6≥20 且 CRP<10、IL-6<7 且 CRP≥10），不预测具体 CRP 数值；该判断仅为提示，机制归因需结合临床。",
    'FAQ 删除预期CRP')
rep("<dt>预期 CRP 怎么来？</dt>", "<dt>结果里的「一致性」怎么判断？</dt>", 'FAQ 标题')

# FAQPage JSON-LD
rep('"name": "预期 CRP 怎么来？",', '"name": "结果里的「一致性」怎么判断？",', 'LD 标题')
rep('"text": "工具按 IL-6>7 时 crpExpected=min(IL6×1.5,200) 估算，与实际比对判断一致性。"',
    '"text": "一致性按 IL-6 与 CRP 的固定阈值组合判断（如 IL-6≥20 且 CRP<10、IL-6<7 且 CRP≥10），不预测具体 CRP 数值；该判断仅为提示，机制归因需结合临床。"',
    'LD 文本')

io.open(HTML, 'w', encoding='utf-8', newline='').write(s)

# ---------- 2. 英文词典：整体错位一位纠正 ----------
d = json.load(io.open(DICT, encoding='utf-8'))
items = list(d['map'].items())
START, END = 25, 67  # 25..66 取下一项值；67 补「关于」标题译文
vals = [v for _, v in items]
for i in range(START, END):
    items[i] = (items[i][0], vals[i + 1])
items[END] = (items[END][0], "About the IL-6 (Cytokine) & Inflammation Assessor")
newmap = {}
for k, v in items:
    newmap[k] = v

# 覆盖 FAQ 相关的两条（键已改）
newmap.pop('预期 CRP 怎么来？', None)
newmap.pop('工具按 IL-6>7 时 crpExpected=min(IL6×1.5,200) 估算，与实际比对判断一致性。', None)
newmap['结果里的「一致性」怎么判断？'] = 'How is "consistency" determined?'
newmap['一致性按 IL-6 与 CRP 的固定阈值组合判断（如 IL-6≥20 且 CRP<10、IL-6<7 且 CRP≥10），不预测具体 CRP 数值；该判断仅为提示，机制归因需结合临床。'] = \
    'Consistency uses fixed threshold combinations of IL-6 and CRP (e.g. IL-6>=20 with CRP<10, IL-6<7 with CRP>=10). It does not predict a CRP value; the judgment is a prompt only and mechanism attribution requires clinical correlation.'
d['map'] = newmap
io.open(DICT, 'w', encoding='utf-8', newline='').write(json.dumps(d, ensure_ascii=False, indent=2) + '\n')

# ---------- 3. 深解析 JSON ----------
raw = io.open(DD, encoding='utf-8', newline='').read()
dd = json.loads(raw)
node = dd['rheumatology/il6-inflammation']
for ex in node['examples']:
    if '预期 CRP' in ex.get('body', ''):
        ex['body'] = 'IL-6 85 pg/mL、CRP 120、ESR 90、铁蛋白 800、血小板 450 → 评分高，提示活动性炎症；是否属 IL-6 通路驱动需结合感染、肿瘤与其他细胞因子判断，具体用药由专科决定。'
    if ex.get('title') == '重度炎症':
        ex['title'] = '重度炎症（评分高）'
for f in node['faqs']:
    if f.get('q') == '预期 CRP 怎么来？':
        f['q'] = '结果里的「一致性」怎么判断？'
        f['a'] = '一致性按 IL-6 与 CRP 的固定阈值组合判断（如 IL-6≥20 且 CRP<10、IL-6<7 且 CRP≥10），不预测具体 CRP 数值；该判断仅为提示，机制归因需结合临床。'
out = json.dumps(dd, ensure_ascii=False, indent=1).replace('\n', '\r\n')
io.open(DD, 'w', encoding='utf-8', newline='').write(out)
print('IL6-B269 done')
