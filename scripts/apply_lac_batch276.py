# -*- coding: utf-8 -*-
"""第276批 lupus-anticoagulant：Sapporo 妊娠标准修正 + 分类结论措辞
标记 LAC276
"""
import io

p = 'tools/rheumatology/lupus-anticoagulant.html'
s = io.open(p, encoding='utf-8').read()

def rep(a, b, tag):
    global s
    if b in s:
        print('skip', tag); return
    if a not in s:
        raise SystemExit('MISS ' + tag)
    s = s.replace(a, b, 1); print('ok', tag)

rep('<li>妊娠并发症：①≥10周不明原因死胎；②≥34周因子痫前期/胎盘功能不全早产；③连续3次<10周不明原因自然流产</li>',
    '<li>妊娠并发症：①≥10周不明原因死胎；②<34周因子痫前期/胎盘功能不全早产；③连续3次<10周不明原因自然流产</li>',
    'pregnancy 34 weeks')

rep("apsDiagnosis={text:en?'Meets APS classification criteria':'符合APS分类标准',color:'#B91C1C',note:en?'Both clinical and laboratory criteria are met. Note: laboratory results must be rechecked after 12 weeks to confirm persistent positivity before diagnosis.':'满足临床+实验室标准。需注意实验室结果需间隔12周复查确认持续性阳性方可确诊。'};",
    "apsDiagnosis={text:en?'Clinical + laboratory criteria met (single time point)':'临床+实验室条件均满足（单次检测）',color:'#B91C1C',note:en?'This page only reflects the current entry and does not record repeat testing, treatment history, or alternative causes. APS classification requires at least one clinical criterion plus laboratory criteria confirmed positive on two occasions at least 12 weeks apart; this result alone cannot establish the diagnosis.':'本页仅反映本次录入，未采集复查间隔、既往史与继发原因。APS 分类要求至少 1 项临床标准 + 实验室标准间隔≥12 周两次阳性；单次结果不能据此确诊，需复查确认并排除感染、药物、肿瘤等继发因素。'};",
    'aps wording')

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('LAC276 done')
