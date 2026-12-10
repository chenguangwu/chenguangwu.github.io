# -*- coding: utf-8 -*-
"""第266批：尿白蛋白肌酐比 2 卡（单位切换 placeholder / 白蛋白零值检出限说明）。标记 UACR-B266"""
import io

HTML = 'tools/nephrology/uacr.html'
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


# 卡5：切换单位同步 placeholder
rep("  if(lbl){ lbl.textContent = unitEl && unitEl.value==='mgdl' ? (__uaEn?'Urine creatinine (mg/dL)':'尿肌酐 (mg/dL)') : (__uaEn?'Urine creatinine (mmol/L)':'尿肌酐 (mmol/L)'); }",
    "  if(lbl){ lbl.textContent = unitEl && unitEl.value==='mgdl' ? (__uaEn?'Urine creatinine (mg/dL)':'尿肌酐 (mg/dL)') : (__uaEn?'Urine creatinine (mmol/L)':'尿肌酐 (mmol/L)'); }\n"
    "  if(u){ u.placeholder = (unitEl && unitEl.value==='mgdl') ? (__uaEn?'e.g. 100':'如 100') : (__uaEn?'e.g. 8.8':'如 8.8'); }",
    'placeholder 随单位切换')

# 卡2：白蛋白 0 的检出限说明（不改变分级，只补检验解释）
rep("  var html='<div class=\"data-grid\">';",
    "  var zeroAlb=(alb===0);\n"
    "  var html='<div class=\"data-grid\">';",
    '零值标记')
rep("  html+='</div>';\n\n  html+='<div class=\"ref-card\" style=\"margin-top:12px;\">';\n  html+='<h4>'+(en?'Calculation formula':'计算公式')+'</h4>';",
    "  html+='</div>';\n"
    "  if(zeroAlb){\n"
    "    html+='<p style=\"font-size:12px;color:var(--text-muted);margin:6px 0 0;\">'+(en?'Urine albumin is 0: this may be below the assay limit of detection or a dilution artifact, not necessarily a true zero. Check the lab report (limit of detection, dilution) and consider repeating a first-morning sample before interpreting.':'尿白蛋白为 0：可能低于检验方法检出限或受稀释影响，不等于真实为零。请核对检验报告的检出限与稀释倍数，必要时复测晨尿后再解读。')+'</p>';\n"
    "  }\n\n  html+='<div class=\"ref-card\" style=\"margin-top:12px;\">';\n  html+='<h4>'+(en?'Calculation formula':'计算公式')+'</h4>';",
    '零值检出限说明')

io.open(HTML, 'w', encoding='utf-8', newline='').write(s)
print('UACR-B266 done')
