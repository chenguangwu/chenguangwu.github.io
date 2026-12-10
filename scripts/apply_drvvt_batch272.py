# -*- coding: utf-8 -*-
"""第272批：dRVVT(简评) 混合试验未检测态 + 标准化比值口径澄清
标记 DRVVT272
"""
import io

p = 'tools/rheumatology/detector-8.html'
s = io.open(p, encoding='utf-8').read()


def rep(a, b, tag):
    global s
    if b in s:
        print('skip', tag); return
    if a not in s:
        raise SystemExit('MISS ' + tag)
    s = s.replace(a, b, 1); print('ok', tag)


# 1) 混合试验补「未检测」
rep('<option value="corrected">纠正（提示因子缺乏）</option></select></div>',
    '<option value="corrected">纠正（提示因子缺乏）</option><option value="na">未检测</option></select></div>',
    'mixing na option')

rep("  var mixingUncorrected=mixing==='uncorrected';",
    "  var mixingNa=mixing==='na';\n  var mixingUncorrected=mixing==='uncorrected';", 'mixingNa var')

# 2) 结论：未检测时不输出阴阳性
rep("  var conclusion, conColor, conDesc;\n  if(isth1&&isth2&&isth3){",
    "  var conclusion, conColor, conDesc;\n"
    "  if(mixingNa){\n"
    "    conclusion='混合试验未检测——不足以判读';conColor='var(--warning)';\n"
    "    conDesc='混合试验（1:1混合血浆）未做或未回报，无法区分抑制物与因子缺乏，因此不给出 LA 阳性/阴性结论。请补做混合试验后复评；dRVVT 比值仅作参考。';\n"
    "  }else if(isth1&&isth2&&isth3){", 'conclusion gate')

# 3) 表格与三步法：未检测显示
rep("html+='<tr><td>混合试验</td><td>'+(mixingUncorrected?'未纠正':'纠正')+'</td><td style=\"color:'+(mixingUncorrected?'var(--danger)':'var(--success)')+';\">'+(mixingUncorrected?'提示抑制物':'提示因子缺乏')+'</td></tr>';",
    "html+='<tr><td>混合试验</td><td>'+(mixingNa?'未检测':(mixingUncorrected?'未纠正':'纠正'))+'</td><td style=\"color:'+(mixingNa?'var(--text-muted)':(mixingUncorrected?'var(--danger)':'var(--success)'))+';\">'+(mixingNa?'不足以判读':(mixingUncorrected?'提示抑制物':'提示因子缺乏'))+'</td></tr>';",
    'table mixing row')

rep("html+='<tr><td>2. 混合</td><td>1:1混合不纠正</td><td>'+(mixingUncorrected?'未纠正':'纠正')+'</td><td style=\"font-weight:600;color:'+(isth2?'var(--success)':'var(--danger)')+';\">'+(isth2?'是':'否')+'</td></tr>';",
    "html+='<tr><td>2. 混合</td><td>1:1混合不纠正</td><td>'+(mixingNa?'未检测':(mixingUncorrected?'未纠正':'纠正'))+'</td><td style=\"font-weight:600;color:'+(mixingNa?'var(--text-muted)':(isth2?'var(--success)':'var(--danger)'))+';\">'+(mixingNa?'未检测':(isth2?'是':'否'))+'</td></tr>';",
    'three-step mixing row')

# 4) 三步法汇总：未检测时不给 LA 结论
rep("  if(isth1&&isth2&&isth3){\n    html+='<p style=\"margin-top:8px;color:var(--danger);font-weight:600;\">三步法全部符合 → LA阳性</p>';",
    "  if(mixingNa){\n    html+='<p style=\"margin-top:8px;color:var(--warning);font-weight:600;\">混合试验未检测 → 三步法不完整，不作 LA 判读</p>';\n"
    "  }else if(isth1&&isth2&&isth3){\n    html+='<p style=\"margin-top:8px;color:var(--danger);font-weight:600;\">三步法全部符合 → LA阳性</p>';",
    'three-step summary gate')

# 5) 标准化比值口径澄清（同一对照代数上等于筛查/确认）
rep("html+='<tr><td>标准化比值</td><td>'+normalizedRatio.toFixed(2)+'</td><td>校正后比值</td></tr>';",
    "html+='<tr><td>标准化比值</td><td>'+normalizedRatio.toFixed(2)+'</td><td>本页用同一正常对照，结果与筛查/确认比值相同；独立对照需实验室另行建立</td></tr>';",
    'normalized note')

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('DRVVT272 done')
