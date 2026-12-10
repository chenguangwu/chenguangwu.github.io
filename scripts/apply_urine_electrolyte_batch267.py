# -*- coding: utf-8 -*-
"""第267批：尿电解质 UAG 不再脱离酸中毒前提断言病因。标记 UE-B267"""
import io

HTML = 'tools/nephrology/urine-electrolyte.html'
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


rep("if(uag<0){html+=en?'negative, suggests extrarenal HCO₃⁻ loss (diarrhea)':'负值，提示肾外丢失HCO₃⁻（腹泻）';}",
    "if(uag<0){html+=en?'negative: if metabolic acidosis is present, suggests extrarenal HCO₃⁻ loss (diarrhea); without confirmed acidosis, the value alone cannot localize the cause':'负值：若同时存在代谢性酸中毒，提示肾外丢失HCO₃⁻（腹泻）；未确认酸中毒时，单凭该值不能判断病因';}",
    'UAG 负值条件化')
rep("else{html+=en?'positive, suggests reduced renal NH₄⁺ production (RTA)':'正值，提示肾性产NH₄⁺减少（RTA）';}",
    "else{html+=en?'positive: if metabolic acidosis is present, suggests reduced renal NH₄⁺ production (RTA); requires acid-base status and unmeasured anions before etiologic judgment':'正值：若同时存在代谢性酸中毒，提示肾性产NH₄⁺减少（RTA）；需结合酸碱状态与未测阴离子后再判断病因';}",
    'UAG 正值条件化')
rep("UAG 负值提示肾外 HCO₃⁻丢失(腹泻)，正值提示肾性产NH₄⁺减少(RTA)。",
    "UAG 须在存在代谢性酸中毒的前提下解读：负值提示肾外 HCO₃⁻丢失(腹泻)，正值提示肾性产NH₄⁺减少(RTA)；未确认酸中毒时仅作参考。",
    '公式说明补前提')

io.open(HTML, 'w', encoding='utf-8', newline='').write(s)
print('UE-B267 done')
