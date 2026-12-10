# -*- coding: utf-8 -*-
"""第270批：eGFR 两页（healthcare/egfr.html 版本口径；nephrology/calc-1.html 单位切换/原生校验/单次分期/语言重算）
标记 E270
"""
import io

def patch(path, pairs, tag):
    s = io.open(path, encoding='utf-8').read()
    for a, b in pairs:
        if b in s:
            print('skip', tag, a[:18]); continue
        if a not in s:
            raise SystemExit('MISS %s %s' % (tag, a[:40]))
        s = s.replace(a, b, 1)
        print('ok', tag, a[:18])
    io.open(path, 'w', encoding='utf-8', newline='').write(s)

# ---------- healthcare/egfr.html：版本口径 ----------
patch('tools/healthcare/egfr.html', [
 ("种族系数非非裔取 1、非裔取 1.159（若按 CKD-EPI 2021 口径应取 1，即不含种族校正）",
  "种族系数非非裔取 1、非裔取 1.159。把种族系数置 1 只去掉 2009 方程的种族项，<strong>并不等于采用 CKD-EPI 2021 方程</strong>（2021 版系数不同，同输入结果会有差异）；本页只提供 2009 版"),
], 'HCEGFR')

# ---------- nephrology/calc-1.html ----------
p = 'tools/nephrology/calc-1.html'
s = io.open(p, encoding='utf-8').read()

def rep(a, b, tag):
    global s
    if b in s:
        print('skip', tag); return
    if a not in s:
        raise SystemExit('MISS ' + tag)
    s = s.replace(a, b, 1); print('ok', tag)

rep('<input type="number" id="scrValue" min="0" step="any" placeholder="例如 88.4" oninput="calc()">',
    '<input type="number" id="scrValue" min="0.01" step="any" required placeholder="例如 88.4" oninput="calc()">\n        <div id="unitHint" style="display:none;font-size:12px;color:var(--text-muted);margin-top:4px;"></div>', 'scr input')
rep('<input type="number" id="age" min="18" max="120" placeholder="例如 58" oninput="calc()">',
    '<input type="number" id="age" min="18" max="120" required placeholder="例如 58" oninput="calc()">', 'age input')

rep("""function scrUnitChanged(){
  var v=document.getElementById('scrValue'); if(v) v.value='';
  calc();
}""",
"""function scrUnitChanged(){
  var v=document.getElementById('scrValue'); if(v) v.value='';
  var en=(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn)?TBKit.util.isEn():false;
  var h=document.getElementById('unitHint');
  if(h){h.textContent=en?'Unit changed: creatinine cleared. Re-enter the value in the new unit.':'已切换单位：肌酐已清空，请按新单位重新填写。';h.style.display='block';}
  calc();
}""", 'scrUnitChanged hint')

rep("if(document.getElementById('sex').value === '' || isNaN(scrVal) || isNaN(age) || scrVal <= 0 || age < 18 || age > 120){",
    "if(document.getElementById('sex').value === '' || isNaN(scrVal) || isNaN(age) || !(scrVal > 0) || age < 18 || age > 120){", 'guard >0')

rep("""    <p>${en?'CKD stage: ':'CKD 分期：'}<span class="grade-tag ${st.cls}">${st.stage}</span></p>
    <p style="font-size:13px;color:var(--text-light)">${st.desc}</p>""",
"""    <p>${en?'eGFR G category: ':'eGFR G 类别：'}<span class="grade-tag ${st.cls}">${st.stage}</span></p>
    <p style="font-size:13px;color:var(--text-light)">${st.desc}</p>
    <p style="font-size:12px;color:var(--text-muted)">${en?'A single eGFR is a G category only; CKD requires persistence ≥3 months plus kidney-damage markers.':'单次 eGFR 只反映 G 类别；CKD 诊断需持续 ≥3 个月并存在肾损伤标志。'}</p>""", 'G category label')

rep("return {stage:en?'G1 (Normal or high)':'G1（正常或高）', cls:'grade-excellent', desc:en?'eGFR ≥90 mL/min/1.73m²; CKD still applies if kidney damage markers are present.':'eGFR ≥90 mL/min/1.73m²，若存在肾损伤标志仍属 CKD。'};",
    "return {stage:en?'G1 (Normal or high)':'G1（正常或高）', cls:'grade-excellent', desc:en?'eGFR ≥90 mL/min/1.73m²; a single value does not diagnose CKD.':'eGFR ≥90 mL/min/1.73m²；单次结果不诊断 CKD。'};", 'G1 desc')

rep("if (document.readyState && document.readyState !== 'loading') __calc_1Boot();\nelse document.addEventListener('DOMContentLoaded', __calc_1Boot);",
"""if (document.readyState && document.readyState !== 'loading') __calc_1Boot();
else document.addEventListener('DOMContentLoaded', __calc_1Boot);
window.addEventListener('toolbox:langchange',function(){
  try{
    __calc_1_skip=true;
    calc();
    var en=(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn)?TBKit.util.isEn():false;
    __calc_1Render(Object.keys(__calc_1Snap()),en?'Result':'结果',en);
  }catch(e){}finally{__calc_1_skip=false;}
});""", 'langchange')

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('E270 done')
