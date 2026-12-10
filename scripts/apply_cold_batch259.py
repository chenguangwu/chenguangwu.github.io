# -*- coding: utf-8 -*-
"""第259批：冷敷敏感计时（cold-compress-timer）5 卡幂等补丁。

用法：python scripts/apply_cold_batch259.py
标记：COLD-B259
"""
import io

HTML = 'tools/clinical-nursing/cold-compress-timer.html'


def rep(s, old, new, tag):
    if new in s:
        print('skip(already):', tag)
        return s
    if old not in s:
        raise SystemExit('MISS: ' + tag)
    print('patch:', tag)
    return s.replace(old, new, 1)


s = io.open(HTML, encoding='utf-8').read()

# --- 卡1：方案文案按当前语言渲染（运行中切语言不再保持启动时语言） ---
s = rep(s,
        "  var en=__coldPlan.en;\n"
        "  el.textContent=(en?'Current timer plan: '",
        "  var en=__coldIsEn();\n"
        "  el.textContent=(en?'Current timer plan: '",
        '方案文案用当前语言')
s = rep(s,
        "try{ ToolBox.showToast(__coldPlan.en?'Sensitivity is locked while the timer runs.'",
        "try{ ToolBox.showToast(__coldIsEn()?'Sensitivity is locked while the timer runs.'",
        '锁定提示用当前语言')

# --- 卡5：运行中锁定医嘱参数 ---
s = rep(s,
        "function __coldOrderChange(){\n"
        "  if(__coldIsPausedRun()){",
        "function __coldOrderChange(){\n"
        "  if(isRunning){\n"
        "    ['orderMinutes','orderRest','orderMax'].forEach(function(id){ var e=document.getElementById(id); if(e&&__coldOrderPrev[id]!=null) e.value=__coldOrderPrev[id]; });\n"
        "    try{ ToolBox.showToast(__coldIsEn()?'Ordered duration, rest and daily limit are locked while the timer runs. Pause or reset first.':'计时运行中已锁定医嘱时长、休息与每日次数，请先暂停或重置。','warning'); }catch(e){}\n"
        "    return;\n"
        "  }\n"
        "  if(__coldIsPausedRun()){",
        '运行中锁定医嘱')

s = rep(s,
        "  __coldPlanText();\n"
        "  isRunning = true;",
        "  __coldPlanText();\n"
        "  ['orderMinutes','orderRest','orderMax'].forEach(function(id){ var e=document.getElementById(id); if(e) e.disabled=true; });\n"
        "  isRunning = true;",
        '开始时禁用医嘱输入')

s = rep(s,
        "  var sensSel=document.getElementById('sensitivity'); if(sensSel) sensSel.disabled=false;\n"
        "  __coldPlanText();",
        "  var sensSel=document.getElementById('sensitivity'); if(sensSel) sensSel.disabled=false;\n"
        "  ['orderMinutes','orderRest','orderMax'].forEach(function(id){ var e=document.getElementById(id); if(e) e.disabled=false; });\n"
        "  __coldPlanText();",
        '停止时恢复医嘱输入')

# 记录最近一次确认生效的敏感度，供预设取消回滚
s = rep(s,
        "var __coldOrderPrev = {};",
        "var __coldOrderPrev = {};\nvar __coldSensCommitted = 'normal';",
        '敏感度提交值变量')
s = rep(s,
        "  var cfg = partConfig[currentPart];\n"
        "  var sens = sensAdjust[sensSel.value];",
        "  var cfg = partConfig[currentPart];\n"
        "  if(!isRunning) __coldSensCommitted = sensSel.value;\n"
        "  var sens = sensAdjust[sensSel.value];",
        '记录已生效敏感度')

# --- 卡4：预设取消完整回滚；运行中拒绝切换预设 ---
s = rep(s,
        "function __coldApplyPreset(){ if(__coldIsPausedRun()){ if(!__coldConfirmReset('预设参数')) return; __coldAllowReset=true; __coldPhase='ready'; __coldPlan=null; } ['orderMinutes','orderRest','orderMax'].forEach(function(id){var e=document.getElementById(id);if(e)e.value='';}); calc(); __coldAllowReset=false; }",
        "function __coldApplyPreset(){\n"
        "  var se=document.getElementById('sensitivity');\n"
        "  if(isRunning){\n"
        "    if(se&&__coldPlan) se.value=__coldPlan.sens;\n"
        "    try{ ToolBox.showToast(__coldIsEn()?'Presets are locked while the timer runs. Pause or reset first.':'计时运行中不能切换预设，请先暂停或重置。','warning'); }catch(e){}\n"
        "    calc();\n"
        "    return;\n"
        "  }\n"
        "  if(__coldIsPausedRun()){\n"
        "    if(!__coldConfirmReset('预设参数')){\n"
        "      if(se) se.value=__coldSensCommitted;\n"
        "      calc();\n"
        "      return;\n"
        "    }\n"
        "    __coldAllowReset=true; __coldPhase='ready'; __coldPlan=null;\n"
        "  }\n"
        "  ['orderMinutes','orderRest','orderMax'].forEach(function(id){var e=document.getElementById(id);if(e)e.value='';});\n"
        "  calc(); __coldAllowReset=false;\n"
        "}",
        '预设取消回滚+运行中拒绝')

# --- 卡3：历史回放先确认再停止 ---
s = rep(s,
        "        TBKit.history.mount('#cold_compress_timerHist',function(rec){\n"
        "            __cold_compress_timer_skip=true;\n"
        "            var __wasRunning=isRunning;",
        "        TBKit.history.mount('#cold_compress_timerHist',function(rec){\n"
        "            var __wasRunning=isRunning;\n"
        "            var __wasPaused=__coldIsPausedRun();\n"
        "            if(__wasRunning||__wasPaused){\n"
        "                var __en=__coldIsEn();\n"
        "                var __el=__coldElapsedSeconds(), __m=Math.floor(__el/60), __s2=__el%60;\n"
        "                var __pn=__coldPlan?((__en?(__coldPartEn[__coldPlan.part]||__coldPlan.part):((partConfig[__coldPlan.part]||{}).name||__coldPlan.part))+' · '+__coldPlan.minutes+(__en?' min':' 分钟')):'';\n"
        "                var __msg=__en\n"
        "                    ?('The current timer is '+(__wasRunning?'running':'paused')+' ('+__m+' min '+__s2+' s elapsed'+(__pn?('; plan: '+__pn):'')+'). Loading this history record will stop and reset the current timer. Continue?')\n"
        "                    :('当前计时'+(__wasRunning?'进行中':'已暂停')+'（已冷敷 '+__m+' 分 '+__s2+' 秒'+(__pn?('；方案：'+__pn):'')+'）。载入该历史记录会停止并重置当前计时，是否继续？');\n"
        "                var __ok=false; try{ __ok=window.confirm(__msg); }catch(e){ __ok=true; }\n"
        "                if(!__ok){ __cold_compress_timer_skip=false; return; }\n"
        "            }\n"
        "            __cold_compress_timer_skip=true;",
        '回放前确认')

# --- 卡2：间隔/检查频率为静态参考的提示 + 介绍修正 ---
s = rep(s,
        '    <ul class="intro-features"><li>单次时长设定</li><li>间隔提醒</li><li>皮肤敏感自动缩短</li></ul>',
        '    <ul class="intro-features"><li>单次时长设定</li><li>间隔与检查频率静态参考</li><li>皮肤敏感自动缩短</li></ul>',
        '介绍不再承诺间隔提醒')

s = rep(s,
        '    </div> <div id="cold_compress_timerTable"></div>',
        '    </div>\n'
        '    <div class="tip-box" id="coldStaticNote" style="margin:8px 0;" data-zh="ℹ️ 间隔休息与皮肤检查频率是按部位与敏感度给出的静态参考：本页只在单次冷敷进行中及最后 1 分钟提示，不单独定时提醒「休息间隔」或「定时复查皮肤」。需要按频率提醒时请另用科室计时器，并注意后台标签页、锁屏或浏览器节流会延迟页面提醒。">ℹ️ Rest intervals and skin-check frequency are static references by body site and sensitivity: this page only cues during a single cold application and in the last minute. It does not run a separate rest-interval or scheduled skin-check reminder. Use a ward timer for frequency-based reminders, and note that background tabs, screen lock or throttling can delay on-page cues.</div>\n'
        '    <div id="cold_compress_timerTable"></div>',
        '静态参考提示')

io.open(HTML, 'w', encoding='utf-8', newline='').write(s)
print('COLD-B259 done')
