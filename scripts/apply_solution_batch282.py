# -*- coding: utf-8 -*-
"""第282批 solution-concentration
- 所有边界结论（>原浓度、=原浓度）也置 calculated=1，输入修改即失效
- switchMode 重建按钮后恢复焦点到当前模式
- 质量分数跨字段错误给两字段 aria-invalid + 行内说明，输入即清除
- ppm 模式增加可选密度，输出 mg/L 体积浓度（密度桥接，不再只给近似说明）
标记 SC282
"""
import io

p = 'tools/chemical/solution-concentration.html'
s = io.open(p, encoding='utf-8').read()

def rep(a, b, tag):
    global s
    if b in s:
        print('skip', tag); return
    if a not in s:
        raise SystemExit('MISS ' + tag)
    s = s.replace(a, b, 1); print('ok', tag)

# 1) 焦点恢复
rep("""function switchMode(k){
  if(!MODES[k]||k===cur)return;
  cur=k; renderModes(); renderParams();""",
"""function switchMode(k){
  if(!MODES[k]||k===cur)return;
  var __hadFocus=!!(document.activeElement&&document.activeElement.classList&&document.activeElement.classList.contains('mode-btn'));
  cur=k; renderModes(); renderParams();
  if(__hadFocus){ var __b=document.querySelector('#modeGrid .mode-btn.active'); if(__b&&__b.focus) __b.focus(); }""", 'focus restore')

# 2) 边界结论失效
rep("""    if(c2.v>c1.v){R.dataset.calculated='';R.innerHTML='<p style="color:var(--danger)">⚠ 目标浓度高于原浓度，不能用加溶剂的方式稀释；请核对原浓度与目标浓度。</p>';ToolBox.showToast(i18nText('toast.msg521'),'error');return;}
    if(c2.v===c1.v){R.dataset.calculated='';R.innerHTML='<p style="color:var(--text-muted);text-align:center;">目标浓度等于原浓度：无需稀释，直接取用原液。</p>';return;}""",
"""    if(c2.v>c1.v){R.dataset.calculated='1';R.innerHTML='<p style="color:var(--danger)">⚠ '+(en?'Target concentration is higher than the stock; diluting cannot increase concentration. Check both concentrations.':'目标浓度高于原浓度，不能用加溶剂的方式稀释；请核对原浓度与目标浓度。')+'</p>';ToolBox.showToast(i18nText('toast.msg521'),'error');return;}
    if(c2.v===c1.v){R.dataset.calculated='1';R.innerHTML='<p style="color:var(--text-muted);text-align:center;">'+(en?'Target equals stock concentration: no dilution needed, use the stock as is.':'目标浓度等于原浓度：无需稀释，直接取用原液。')+'</p>';return;}""", 'boundary stale')

# 3) 跨字段错误标注
rep("""  function fail(msg){R.innerHTML='<p style="color:var(--danger)">⚠ '+msg+'</p>';R.dataset.calculated='';ToolBox.showToast(i18nText('toast.invalid_input'),'error');}""",
"""  function clearFieldErrors(){ var els=document.querySelectorAll('#params [aria-invalid="true"]'); for(var i=0;i<els.length;i++){els[i].removeAttribute('aria-invalid');els[i].classList.remove('input-error');var d=document.getElementById(els[i].id+'-err');if(d)d.textContent='';} }
  function markFieldErrors(ids,msg){ for(var i=0;i<ids.length;i++){var el=document.getElementById(ids[i]);if(!el)continue;el.setAttribute('aria-invalid','true');el.classList.add('input-error');var d=document.getElementById(ids[i]+'-err');if(!d){d=document.createElement('p');d.id=ids[i]+'-err';d.style.cssText='font-size:12px;color:var(--danger);margin-top:4px;';el.parentNode.appendChild(d);}d.textContent=msg;} }
  clearFieldErrors();
  function fail(msg){R.innerHTML='<p style="color:var(--danger)">⚠ '+msg+'</p>';R.dataset.calculated='';ToolBox.showToast(i18nText('toast.invalid_input'),'error');}""", 'field error helpers')

rep("""    if(s.v>t.v){fail(en?'Solute mass cannot exceed solution mass; check the inputs.':"溶质质量不能大于溶液质量，请检查输入。");return;}""",
"""    if(s.v>t.v){var __m=en?'Solute mass cannot exceed solution mass.':"溶质质量不能大于溶液质量";markFieldErrors(['solute','total'],__m);fail(__m+(en?'; check the inputs.':'，请检查输入。'));return;}""", 'mass relation mark')

# 4) ppm 密度桥接
rep("""      <div class="input-row"><label for="kg">溶液质量 (kg)</label><input type="number" id="kg" value="1" step="0.01" placeholder="如 1"><p style="font-size:11px;color:var(--text-muted);margin-top:4px;">按 mg/kg（溶液质量）计算；若用体积 L，需密度换算，不能直接等同 mg/L。</p></div>""",
"""      <div class="input-row"><label for="kg">溶液质量 (kg)</label><input type="number" id="kg" value="1" step="0.01" placeholder="如 1"><p style="font-size:11px;color:var(--text-muted);margin-top:4px;">按 mg/kg（溶液质量）计算；需按体积（mg/L）时请填写溶液密度，或用下方密度换算。</p></div>
      <div class="input-row"><label for="density">溶液密度 (g/mL，选填)</label><input type="number" id="density" value="" step="0.001" min="0" placeholder="如 1.00（水）"><p style="font-size:11px;color:var(--text-muted);margin-top:4px;">填写后按 mg/L = ppm × 密度 输出体积浓度；留空则只给质量浓度。</p></div>""", 'density input')

rep("""    const ppm=mg.v/kg.v, ppb=ppm*1000, pct=ppm/10000;
    const html=`""",
"""    const ppm=mg.v/kg.v, ppb=ppm*1000, pct=ppm/10000;
    const rho=read('density');
    var __rhoLine='';
    if(!rho.blank){
      if(!isFinite(rho.v)||rho.v<=0){markFieldErrors(['density'],en?'Density must be >0.':'密度须为大于 0 的数值。');fail(en?'Density must be a positive number.':'密度须为大于 0 的数值。');return;}
      var mgL=ppm*rho.v;
      __rhoLine='<div class="result-block"><div class="result-label">'+(en?'Volume concentration (mg/L)':'体积浓度 (mg/L)')+'</div><div class="result-value">'+Math.round(mgL).toLocaleString()+' mg/L</div><p style="font-size:11px;color:var(--text-muted);margin-top:4px;">'+(en?'mg/L = ppm × density ('+rho.v+' g/mL); valid only if the density applies to this solution.':'mg/L = ppm × 密度（'+rho.v+' g/mL）；仅在密度适用于该溶液时成立。')+'</p></div>';
    }
    const html=`""", 'density calc')

rep("""      <div class="result-block"><div class="result-label">百分比</div><div class="result-value">${pct.toFixed(4)}%</div></div>
      <p style="font-size:12px;color:var(--text-muted);margin-top:8px;text-align:center;">按溶液质量 mg/kg 计算；以体积 L 计时须用密度换算成质量，稀水溶液 1 ppm≈1 mg/L 仅为近似。</p>`;""",
"""      <div class="result-block"><div class="result-label">百分比</div><div class="result-value">${pct.toFixed(4)}%</div></div>
      ${__rhoLine}
      <p style="font-size:12px;color:var(--text-muted);margin-top:8px;text-align:center;">按溶液质量 mg/kg 计算；填写密度后方给出 mg/L 体积浓度，稀水溶液 1 ppm≈1 mg/L 只是近似。</p>`;""", 'density output')

# 5) 输入即清除字段错误
rep("""  p.querySelectorAll('input').forEach(function(el){ el.addEventListener('input', __markStale); });""",
"""  p.querySelectorAll('input').forEach(function(el){ el.addEventListener('input', function(){ el.removeAttribute('aria-invalid'); el.classList.remove('input-error'); var d=document.getElementById(el.id+'-err'); if(d) d.textContent=''; __markStale(); }); });""", 'clear on input')

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('SC282 done')
