#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""第257批（约束松解周期 cycle-7）幂等修复脚本。

对应 6 张复核失败卡：
1. 今日时长不实时且夏令时日界错误；
2. 跨标签版本检查存在并发窗口；
3. 取消后仍生成无患者护理摘要；
4. 取消时保存失败仍提示成功；
5. 未来时间与时钟回拨仍有负时长；
6. 英文动态汇总仍有中文。

跑法：python scripts/apply_cycle7_batch257.py（带标记，重复运行安全）
"""
import io
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, "tools", "clinical-nursing", "cycle-7.html")
MARK = "CYCLE7-B257"


def read():
    with io.open(PAGE, "r", encoding="utf-8") as f:
        return f.read()


def write(s):
    with io.open(PAGE, "w", encoding="utf-8", newline="") as f:
        f.write(s)


def rep(s, old, new, tag):
    assert old in s, "锚点缺失: " + tag
    return s.replace(old, new, 1)


def main():
    s = read()
    if MARK in s:
        print("already applied")
        return

    # ---------- 1) 跨标签写入：advisory lock + 写后回读校验 ----------
    s = rep(s, """function save(){
  try {
    var stored = JSON.parse(localStorage.getItem(KEY) || '{}');""",
            """// %s：localStorage 没有 CAS，检查与写入之间必然有窗口。
// 这里用带过期时间的 advisory lock 缩小窗口，并在写入后回读校验 writer/rev，
// 一旦被并发标签覆盖立即停写并提示，避免“后写静默覆盖先写”。
function __c7LockKey(){ return KEY + '_lock'; }
var __c7LockAcquire = function(){
  try {
    var now = Date.now();
    var raw = localStorage.getItem(__c7LockKey());
    var lock = raw ? JSON.parse(raw) : null;
    if(lock && lock.w && lock.w !== __c7TabId && Number(lock.t) > now - 1500) return false;
    localStorage.setItem(__c7LockKey(), JSON.stringify({ w:__c7TabId, t:now }));
    return true;
  } catch(e) { return true; }
};
var __c7LockRelease = function(){
  try {
    var raw = localStorage.getItem(__c7LockKey());
    var lock = raw ? JSON.parse(raw) : null;
    if(lock && lock.w === __c7TabId) localStorage.removeItem(__c7LockKey());
  } catch(e) {}
};
function save(){
  if(!__c7LockAcquire()){
    window.__c7PersistFailed = true;
    try{ ToolBox.showToast(__emrEn()?'Another tab is saving right now. This change is kept on this page only; retry in a moment.':'另一标签页正在保存，本次更改仅保留在当前页面，请稍后重试。','error'); }catch(e0){}
    return false;
  }
  try {
    var stored = JSON.parse(localStorage.getItem(KEY) || '{}');""" % MARK, "save head")

    s = rep(s, """    __c7Rev = Math.max(__c7Rev, Number(stored.rev) || 0) + 1;
    localStorage.setItem(KEY, JSON.stringify({ sessions:sessions, active:active, rev:__c7Rev, writer:__c7TabId }));
  } catch(e){""",
            """    __c7Rev = Math.max(__c7Rev, Number(stored.rev) || 0) + 1;
    localStorage.setItem(KEY, JSON.stringify({ sessions:sessions, active:active, rev:__c7Rev, writer:__c7TabId }));
    var check = JSON.parse(localStorage.getItem(KEY) || '{}');
    if(check.writer !== __c7TabId || Number(check.rev) !== __c7Rev){
      window.__c7PersistFailed = true;
      try{ ToolBox.showToast(__emrEn()?'Another tab wrote at the same moment. This page stopped saving to avoid overwriting it; export your changes or refresh.':'同一时刻另一标签页写入了记录，本页已停止保存以避免互相覆盖；请先导出更改或刷新页面。','error'); }catch(e1){}
      return false;
    }
  } catch(e){""", "save verify")

    s = rep(s, """    return false;
  }
  window.__c7PersistFailed=false;
  return true;
}""",
            """    return false;
  } finally {
    __c7LockRelease();
  }
  window.__c7PersistFailed=false;
  return true;
}""", "save finally")

    # ---------- 2) storage 事件不覆盖未保存内存 ----------
    s = rep(s, """window.addEventListener('storage', function(e){
  if(e.key !== KEY) return;
  try {""",
            """window.addEventListener('storage', function(e){
  if(e.key !== KEY) return;
  if(window.__c7PersistFailed){
    try{ ToolBox.showToast(__emrEn()?'Another tab updated the log, but this page has unsaved changes. Nothing was reloaded; export or refresh when ready.':'其他标签页已更新记录，但本页有未保存更改，未自动载入以免覆盖；请先导出或手动刷新。','warning'); }catch(e0){}
    return;
  }
  try {""", "storage guard")

    # ---------- 3) 夏令时安全的次日零点 ----------
    s = rep(s, "function __dayEndTs(){ return __dayStartTs()+86400000; }",
            "// %s：固定 +86400000 在夏令时切换日会偏 1 小时；按本地日期加一天取次日 00:00。\n"
            "function __dayEndTs(){ var d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()+1); return d.getTime(); }" % MARK,
            "dayEndTs")

    # ---------- 4) 今日汇总：时长格式化 + 实时刷新 ----------
    s = rep(s, """function renderDaily(){
  try { __rstChart(); } catch(e) {}""",
            "// " + MARK + """：今日汇总的时长与文案统一走语言与格式助手；进行中记录由计时器每秒刷新总时长。
var __c7Dur = function(sec){
  var h = Math.floor(sec/3600), m = Math.floor((sec%3600)/60);
  return __c7En() ? ((h ? h + ' h ' : '') + m + ' min') : ((h ? h + '时' : '') + m + '分');
};
function renderDaily(){
  try { __rstChart(); } catch(e) {}""", "dur helper")

    s = rep(s, "    grid.innerHTML = '<p style=\"color:var(--text-muted);text-align:center;padding:20px 0;grid-column:1/-1;\">暂无数据</p>';",
            "    grid.innerHTML = '<p style=\"color:var(--text-muted);text-align:center;padding:20px 0;grid-column:1/-1;\">'+__c7T('暂无数据','No data yet')+'</p>';",
            "daily empty")

    s = rep(s, """    statCard(todaySessions.filter(function(s){return !s.active;}).length, '今日松解次数') +
    statCard(totalH + '时' + totalM + '分', '今日约束覆盖时长') +
    statCard(Object.keys(patientSet).length, '约束患者数') +
    statCard(Object.keys(typeSet).length, '约束类型数');""",
            """    statCard(todaySessions.filter(function(s){return !s.active;}).length, __c7T('今日松解次数','Releases today')) +
    statCard(__c7Dur(totalSec), __c7T('今日约束覆盖时长','Restraint coverage today'), 'dayTotalDur') +
    statCard(Object.keys(patientSet).length, __c7T('约束患者数','Patients restrained')) +
    statCard(Object.keys(typeSet).length, __c7T('约束类型数','Restraint types'));""", "daily cards")

    s = rep(s, "  var html = '<h3 style=\"margin-top:16px;\">按患者汇总</h3>';",
            "  var html = '<h3 style=\"margin-top:16px;\">'+__c7T('按患者汇总','By patient')+'</h3>';", "by patient")

    s = rep(s, "(ph > 0 ? ph + '时' : '') + pm + '分'", "__c7Dur(ptSec)", "patient dur")
    s = rep(s, "ptSessions.length + '次 · '", "ptSessions.length + __c7T('次 · ',' × · ')", "patient count")
    s = rep(s, "' · 异常' + abnormal", "__c7T(' · 异常',' · abnormal ') + abnormal", "patient abnormal")

    s = rep(s, "    html += '<div class=\"tip-box tip-warn\" style=\"margin-top:12px;\"><strong>⚠️ 今日皮肤异常记录 (' + abnormalList.length + ')</strong><ul style=\"margin-top:6px;padding-left:18px;\">';",
            "    html += '<div class=\"tip-box tip-warn\" style=\"margin-top:12px;\"><strong>'+__c7T('⚠️ 今日皮肤异常记录 (','⚠️ Skin findings today (') + abnormalList.length + ')</strong><ul style=\"margin-top:6px;padding-left:18px;\">';",
            "abnormal head")

    s = rep(s, """      html += '<li>' + ToolBox.escHtml(s.patient) + ' · ' + ToolBox.escHtml(s.type) + ' · <span class="skin-warn">' + ToolBox.escHtml(s.skin) + '</span>' + (s.note ? ' · ' + ToolBox.escHtml(s.note) : '') + '</li>';""",
            """      html += '<li>' + ToolBox.escHtml(s.patient) + ' · ' + ToolBox.escHtml(__c7Type(s.type)) + ' · <span class="skin-warn">' + ToolBox.escHtml(__c7Skin(s.skin)) + '</span>' + (s.note ? ' · ' + ToolBox.escHtml(s.note) : '') + '</li>';""",
            "abnormal row")

    s = rep(s, """function statCard(val, lbl){
  return '<div class="data-card"><div class="num">' + val + '</div><div class="label">' + lbl + '</div></div>';
}""",
            """function statCard(val, lbl, id){
  return '<div class="data-card"' + (id ? ' id="' + id + '"' : '') + '><div class="num">' + val + '</div><div class="label">' + lbl + '</div></div>';
}""", "statCard id")

    # 计时器每秒刷新今日总时长
    s = rep(s, """  var liveTime = document.getElementById('liveTime');
  if(liveTime) liveTime.textContent = p(h) + ':' + p(m) + ':' + p(s);""",
            """  var liveTime = document.getElementById('liveTime');
  if(liveTime) liveTime.textContent = p(h) + ':' + p(m) + ':' + p(s);

  // 今日汇总可见时同步刷新「今日约束覆盖时长」，不再只在进入面板时算一次。
  var __dt = document.getElementById('dayTotalDur');
  if(__dt){
    var __sec = 0;
    try { __todaySessions().forEach(function(x){ __sec += __sessionDaySec(x); }); } catch(e){}
    var __num = __dt.querySelector('.num');
    if(__num) __num.textContent = __c7Dur(__sec);
  }""", "ticker daily")

    # ---------- 5) 护理摘要：无活动记录即清除，皮肤映射补「未检查」 ----------
    s = rep(s, """function __cycleEmr(){
  var en=__emrEn();""",
            """function __cycleEmr(){
  // %s：摘要必须绑定当前活动记录。取消/清空后不得再用 selectedType 生成可复制的护理计划。
  if(!active){
    window.__EMR_NOTE = '';
    try {
      var __box = document.getElementById('emrBox');
      if(__box && __box.parentNode) __box.parentNode.removeChild(__box);
      var __pre = document.getElementById('emrPre');
      if(__pre && __pre.parentNode) __pre.parentNode.removeChild(__pre);
    } catch(e) {}
    return;
  }
  var en=__emrEn();""" % MARK, "emr guard")

    s = rep(s, "  var sEn={'正常':'Intact','轻微发红':'Mild redness','压痕':'Pressure mark','破损':'Skin breakdown','肿胀':'Swelling','发绀':'Cyanosis'};",
            "  var sEn={'正常':'Intact','轻微发红':'Mild redness','压痕':'Pressure mark','破损':'Skin breakdown','肿胀':'Swelling','发绀':'Cyanosis','未检查':'Not assessed'};",
            "skin map")

    # ---------- 6) 取消：保存失败不谎报成功 ----------
    s = rep(s, """function cancelActive(){
  if(!active) return;
  if(!confirm(((typeof TBKit!=='undefined'&&TBKit.util.isEn())?"Cancel current constraint? It will not be counted in release records.":"确定取消当前约束？将不计入松解记录。"))) return;
  active = null;
  selectedSkin='';
  save();
  renderActive();
  try{ if(typeof __cycleEmr==='function') __cycleEmr(); }catch(e){}
  ToolBox.showToast(i18nText('toast.msg186'));
}""",
            """function cancelActive(){
  if(!active) return;
  if(!confirm(((typeof TBKit!=='undefined'&&TBKit.util.isEn())?"Cancel current constraint? It will not be counted in release records.":"确定取消当前约束？将不计入松解记录。"))) return;
  // %s：先落盘再宣称取消成功；写失败时还原活动记录，避免刷新后旧记录复活却提示“已取消”。
  var __backup = active, __skinBackup = selectedSkin;
  active = null;
  var __ok = save();
  if(!__ok){
    active = __backup;
    selectedSkin = __skinBackup;
    renderActive();
    try{ if(typeof __cycleEmr==='function') __cycleEmr(); }catch(e){}
    ToolBox.showToast(__emrEn()?'Cancel could not be saved. The in-progress restraint is kept on this page; retry or export before closing.':'取消失败：未能写入本地记录，进行中的约束仍保留在当前页面；请重试或先导出。','error');
    return;
  }
  selectedSkin='';
  renderActive();
  try{ if(typeof __cycleEmr==='function') __cycleEmr(); }catch(e){}
  ToolBox.showToast(i18nText('toast.msg186'));
}""" % MARK, "cancelActive")

    # ---------- 7) 严格拒绝未来开始时间 ----------
    s = rep(s, """  if(startTs > Date.now() + 1000){""",
            """  if(startTs > Date.now()){""", "start future")

    # ---------- 8) 松解弹窗：时钟回拨不显示负时长 ----------
    s = rep(s, """  var elapsed = Math.floor((Date.now() - active.startTs) / 1000);
  var h = Math.floor(elapsed / 3600);
  var m = Math.floor((elapsed % 3600) / 60);
  document.getElementById('releaseInfo').innerHTML =
    __c7T('患者：','Patient: ') + '<strong>' + ToolBox.escHtml(active.patient) + '</strong> · ' + ToolBox.escHtml(__c7Type(active.type)) +
    '<br>' + __c7T('开始时间：','Started: ') + new Date(active.startTs).toLocaleString(__c7En()?'en-US':'zh-CN') +
    '<br>' + __c7T('约束时长：','Duration: ') + '<strong style="color:var(--primary);">' + h + __c7T('小时',' h ') + m + __c7T('分钟',' min') + '</strong>';""",
            """  var elapsed = Math.floor((Date.now() - active.startTs) / 1000);
  var __negClock = !isFinite(elapsed) || elapsed < 0;
  var h = __negClock ? 0 : Math.floor(elapsed / 3600);
  var m = __negClock ? 0 : Math.floor((elapsed % 3600) / 60);
  var __durHtml = __negClock
    ? '<strong style="color:var(--danger);">' + __c7T('设备时间早于开始时间，无法计算时长；请先校正系统时间并修正开始时间。','Device clock is earlier than the start time, so duration cannot be computed. Correct the clock and the start time first.') + '</strong>'
    : '<strong style="color:var(--primary);">' + h + __c7T('小时',' h ') + m + __c7T('分钟',' min') + '</strong>';
  document.getElementById('releaseInfo').innerHTML =
    __c7T('患者：','Patient: ') + '<strong>' + ToolBox.escHtml(active.patient) + '</strong> · ' + ToolBox.escHtml(__c7Type(active.type)) +
    '<br>' + __c7T('开始时间：','Started: ') + new Date(active.startTs).toLocaleString(__c7En()?'en-US':'zh-CN') +
    '<br>' + __c7T('约束时长：','Duration: ') + __durHtml;""", "release modal")

    # ---------- 9) 英文态：进行中卡片文案 ----------
    s = rep(s, "    wrap.innerHTML = '<div class=\"empty-state\"><div class=\"icon\">🔗</div><p>当前无进行中的约束</p></div>';",
            "    wrap.innerHTML = '<div class=\"empty-state\"><div class=\"icon\">🔗</div><p>'+__c7T('当前无进行中的约束','No restraint in progress')+'</p></div>';",
            "active empty")
    s = rep(s, "+ '<div class=\"live-timer\" id=\"liveTimer\"><span id=\"liveTime\">00:00:00</span><span class=\"lbl\">已约束时长（2小时松解提醒）</span></div>'",
            "+ '<div class=\"live-timer\" id=\"liveTimer\"><span id=\"liveTime\">00:00:00</span><span class=\"lbl\">'+__c7T('已约束时长（2小时松解提醒）','Restraint duration (2-hour release reminder)')+'</span></div>'",
            "live label")

    write(s)
    print("cycle-7 patch applied")


if __name__ == "__main__":
    main()
