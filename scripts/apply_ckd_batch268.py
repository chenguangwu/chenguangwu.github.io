# -*- coding: utf-8 -*-
"""第268批：CKD 管理 2 卡（编辑后旧结果标脏 / ACR 负值单独报错）。标记 CKD-B268"""
import io

HTML = 'tools/nephrology/manager-1.html'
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


# 结果脏标记
rep("function __ckdClearDerived(){\n  var ra=document.getElementById('resultArea'); if(ra) ra.innerHTML='';\n  var ch=document.getElementById('ckdChart'); if(ch) ch.innerHTML='';\n}",
    "var __ckdStale=false;\n"
    "function __ckdClearDerived(){\n"
    "  var ra=document.getElementById('resultArea'); if(ra) ra.innerHTML='';\n"
    "  var ch=document.getElementById('ckdChart'); if(ch) ch.innerHTML='';\n"
    "}\n"
    "function __ckdMarkStale(){\n"
    "  // 输入一变即作废旧结果：不允许页面继续展示上一次患者的 eGFR/分期/建议\n"
    "  __ckdStale=true;\n"
    "  __ckdClearDerived();\n"
    "}\n"
    "function __ckdBindStale(){\n"
    "  var ids=['patientAge','patientSex','scr','scrUnit','scys','acr','acrUnit'];\n"
    "  for(var i=0;i<ids.length;i++){\n"
    "    var el=document.getElementById(ids[i]);\n"
    "    if(!el||el.__ckdBound) continue;\n"
    "    el.__ckdBound=true;\n"
    "    el.addEventListener('input',__ckdMarkStale);\n"
    "    el.addEventListener('change',__ckdMarkStale);\n"
    "  }\n"
    "}",
    '脏标记与监听')

# 单位换算遇空值也要作废旧结果
rep("function __convertScrUnit(){\n  var inp=document.getElementById('scr'); var v=parseFloat(inp.value);\n  if(!isFinite(v)) return;",
    "function __convertScrUnit(){\n  var inp=document.getElementById('scr'); var v=parseFloat(inp.value);\n  __ckdMarkStale();\n  if(!isFinite(v)) return;",
    '肌酐单位空值也作废')
rep("function __convertAcrUnit(){\n  var inp=document.getElementById('acr'); var v=parseFloat(inp.value);\n  if(!isFinite(v)) return;",
    "function __convertAcrUnit(){\n  var inp=document.getElementById('acr'); var v=parseFloat(inp.value);\n  __ckdMarkStale();\n  if(!isFinite(v)) return;",
    'ACR 单位空值也作废')

# ACR 负值/非法值单独报错（与留空区分）
rep("  if(isNaN(scr) || !isFinite(scr) || scr <= 0){ __ckdClearDerived();",
    "  var acrRaw=String(document.getElementById('acr').value==null?'':document.getElementById('acr').value).trim();\n"
    "  if(acrRaw!=='' && (!isFinite(acr) || acr < 0)){ __ckdClearDerived(); var __enA=typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn(); ToolBox.showToast(__enA?'ACR must be 0 or a positive number (leave blank if not tested)':'ACR 须填写 0 或正数（未检测请留空）','warning'); return; }\n"
    "  if(isNaN(scr) || !isFinite(scr) || scr <= 0){ __ckdClearDerived();",
    'ACR 负值单独报错')

# 计算成功后清除脏标记
rep("  var __en4=typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn(); ToolBox.showToast(__en4?'Calculation complete':'计算完成');",
    "  __ckdStale=false;\n  var __en4=typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn(); ToolBox.showToast(__en4?'Calculation complete':'计算完成');",
    '计算成功清除脏标记')

# 导出：脏或空结果时拒绝
rep("  if(ageRaw===''||!isFinite(age)||!Number.isInteger(age)||age<18||age>120||isNaN(scr)||scr<=0){ToolBox.showToast(en?'Please enter a valid integer age (18–120) and creatinine':'请输入有效整数年龄（18–120）与肌酐','warning');return;}",
    "  if(__ckdStale || !document.getElementById('resultArea') || String(document.getElementById('resultArea').textContent||'').trim()===''){ToolBox.showToast(en?'Please calculate again before exporting':'请先重新计算后再导出','warning');return;}\n"
    "  if(ageRaw===''||!isFinite(age)||!Number.isInteger(age)||age<18||age>120||isNaN(scr)||scr<=0){ToolBox.showToast(en?'Please enter a valid integer age (18–120) and creatinine':'请输入有效整数年龄（18–120）与肌酐','warning');return;}",
    '导出拒绝旧结果')

# 绑定（脚本尾部，DOM 就绪后）
rep("function __ckdExport(){",
    "if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',__ckdBindStale); else __ckdBindStale();\n\nfunction __ckdExport(){",
    '绑定监听')

io.open(HTML, 'w', encoding='utf-8', newline='').write(s)
print('CKD-B268 done')
