# -*- coding: utf-8 -*-
"""第273批（幂等）：肾活检 免疫荧光阴性/微量拆分 + 沉积部位未知态
标记 RB273
"""
import io

p = 'tools/nephrology/renal-biopsy.html'
s = io.open(p, encoding='utf-8').read()


def rep(a, b, tag):
    global s
    if b in s:
        print('skip', tag); return
    if a not in s:
        raise SystemExit('MISS ' + tag)
    s = s.replace(a, b, 1); print('ok', tag)


rep('<option value="negative">阴性/微量</option>',
    '<option value="negative">阴性</option><option value="trace">微量/非特异（不能判断沉积部位）</option>',
    'split negative/trace')

rep('<option value="mesangial_only">仅系膜区</option>',
    '<option value="mesangial_only">仅系膜区</option><option value="unknown">未检测/未知（报告未注明）</option>',
    'location unknown option')

rep("""function ifPatternChanged(){
  if(document.getElementById('ifPattern').value==='negative'){ document.getElementById('ifLocation').value=''; }
  calc();
}""",
"""function ifPatternChanged(){
  var v=document.getElementById('ifPattern').value;
  if(v==='negative'||v==='trace'||v===''){ document.getElementById('ifLocation').value=''; }
  calc();
}""", 'ifPatternChanged clear')

rep("  if(ifP==='negative'){ ifL=''; document.getElementById('ifLocation').value=''; }",
    "  if(ifP==='negative'||ifP==='trace'){ ifL=''; document.getElementById('ifLocation').value=''; }",
    'calc clear')

rep("  if(lmG===''||lmTI===''||ifP===''||(ifP!=='negative'&&ifL==='')){\n    var locMsg=ifP==='negative'?'':(en?' and deposit location':'与沉积部位');",
    "  var __ifPos=(ifP!==''&&ifP!=='negative'&&ifP!=='trace');\n  if(lmG===''||lmTI===''||ifP===''||(__ifPos&&ifL==='')){\n    var locMsg=__ifPos?(en?' and deposit location (choose \"not reported\" if the report does not specify)':'与沉积部位（报告未注明请选「未检测/未知」）'):'';",
    'guard only positive')

# 结果页提示（已存在则跳过）
if "if(ifP==='trace'){\n    diagnoses.unshift" not in s:
    anchor = "  var html='<div class=\"info-box\" style=\"margin-bottom:10px;\">'"
    add = """  if(ifP==='trace'){
    diagnoses.unshift({name:en?'Trace/non-specific IF':'微量/非特异免疫荧光',prob:0.5,color:'#6B7280',
      desc:en?'Trace or non-specific immunofluorescence cannot establish a deposit site or a specific entity; interpret with light microscopy, EM and serology.':'微量或非特异免疫荧光不能据此确定沉积部位或具体病种，需结合光镜、电镜与血清学判断。'});
  }else if(__ifPos&&ifL==='unknown'){
    diagnoses.unshift({name:en?'Deposit site not reported':'沉积部位未注明',prob:0.5,color:'#6B7280',
      desc:en?'The report does not specify the deposit site; site-dependent patterns (e.g. mesangial vs capillary wall) cannot be assigned — check the original report.':'报告未注明沉积部位，依赖部位的判断（如系膜区 vs 毛细血管壁）无法给出，请核对原始报告。'});
  }

"""
    if anchor in s and '沉积部位未注明' not in s:
        s = s.replace(anchor, add + anchor, 1); print('ok note')
    elif '沉积部位未注明' in s and 'if(ifP===\'trace\')' in s:
        print('skip note')
    else:
        raise SystemExit('MISS note')

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('RB273 done')
