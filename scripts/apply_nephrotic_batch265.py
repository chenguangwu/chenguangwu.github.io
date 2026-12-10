# -*- coding: utf-8 -*-
"""第265批：肾病综合征 2 卡（删除无依据 85% 匹配度 / 高血压与激素依赖标明仅记录）。标记 NS-B265"""
import io

HTML = 'tools/nephrology/nephrotic-syndrome.html'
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


# 卡3：删除深解析示例里的「匹配度约 85%」无来源百分比
rep('<div class="dd-example"><div class="dd-ex-title">中老年膜性肾病</div><div class="dd-ex-body">中老年+膜性改变+IgG 颗粒沉积+上皮下钉突→膜性肾病，匹配度约 85%。</div></div>',
    '<div class="dd-example"><div class="dd-ex-title">中老年膜性肾病</div><div class="dd-ex-body">中老年+膜性改变+IgG 颗粒沉积+上皮下钉突→膜性肾病（规则条件：高匹配）。该分级来自页面规则，不是个体诊断概率，也不能替代病理与临床确诊。</div></div>',
    '删除 85% 匹配度')

# 卡3：结果页补「规则分值为启发式」限制说明
rep("html='<div class=\"info-box\" style=\"margin-bottom:10px;\">'+(en?'The following are rule-based differential suggestions based on the entered conditions, not an individual diagnostic probability or definitive basis; please judge together with pathology, laboratory findings, and clinical presentation.':'以下为按录入条件给出的鉴别提示，不是个体诊断概率或确诊依据；请结合病理、实验室与临床表现判断。')+'</div><div class=\"data-grid\">';",
    "html='<div class=\"info-box\" style=\"margin-bottom:10px;\">'+(en?'The following are rule-based differential suggestions based on the entered conditions, not an individual diagnostic probability or definitive basis; please judge together with pathology, laboratory findings, and clinical presentation. Match labels (high/moderate/low) come from local heuristic rules and have no validated percentage.':'以下为按录入条件给出的鉴别提示，不是个体诊断概率或确诊依据；请结合病理、实验室与临床表现判断。高/中/低匹配来自本页启发式规则，没有经校验的百分比。')+'</div><div class=\"data-grid\">';",
    '匹配标签加限制说明')

# 卡2：高血压 / 激素依赖 仅记录，不参与规则
rep("  var __noMatch=diagnoses.length===0;",
    "  var __recordOnly=[];\n"
    "  if(hypertension) __recordOnly.push(en?'hypertension':'高血压');\n"
    "  if(steroidDepend) __recordOnly.push(en?'steroid dependence':'激素依赖');\n"
    "  var __noMatch=diagnoses.length===0;",
    '记录项收集')

rep("  // 肾病综合征完整评估\n  if(nsComplete){",
    "  // 仅记录项说明：这两项不参与分型规则，避免用户误以为影响结果\n"
    "  if(__recordOnly.length){\n"
    "    html+='<p style=\"font-size:12px;color:var(--text-muted);margin:8px 0 0;\">'+(en?'Recorded only (not used by the typing rules): ':'仅作记录、不参与分型规则：')+__recordOnly.join(en?', ':'、')+(en?'. These items currently do not change the differential ranking; they are kept for clinical context.':'。这两项目前不影响鉴别排序，仅用于记录临床背景。')+'</p>';\n"
    "  }\n\n"
    "  // 肾病综合征完整评估\n  if(nsComplete){",
    '仅记录说明')

io.open(HTML, 'w', encoding='utf-8', newline='').write(s)
print('NS-B265 done')
