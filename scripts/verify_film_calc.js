#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "film/aspect-ratio",
  "inputs": {
    "width": "1920",
    "height": "1080",
    "srcWidth": "1920",
    "srcHeight": "1080",
    "ratio": "2.35"
  },
  "expect": [ "2,741,040 px" ],
  "ref": "auto-restore"
},
{
  "slug": "film/editing-timecode",
  "inputs": {
    "tcInput": "01:23:45:12",
    "totalFrames": "181251"
  },
  "expect": [
    "7552.125"
  ],
  "ref": "auto-restore"
},
{
  "slug": "film/editing-timecode",
  "inputs": { "fps": "24", "tcInput": "01:23:45:12", "fps2": "24", "totalFrames": "120612" },
  "clicks": ["calcTc();calcFt();document.getElementById('__tbProbe').textContent='PRESET24 tc='+window.__tcSnap.frames+' ft='+window.__ftSnap.frames;"],
  "expect": ["PRESET24 tc=120612 ft=120612"],
  "ref": "卡片⑦：24fps 01:23:45:12 按名义帧率复算 120612 帧，时间码侧与帧数侧一致"
},
{
  "slug": "film/editing-timecode",
  "inputs": { "fps": "25", "tcInput": "00:12:30:15", "fps2": "25", "totalFrames": "18765" },
  "clicks": ["calcTc();calcFt();document.getElementById('__tbProbe').textContent='PRESET25 tc='+window.__tcSnap.frames+' ft='+window.__ftSnap.frames;"],
  "expect": ["PRESET25 tc=18765 ft=18765"],
  "ref": "卡片⑦：25fps 00:12:30:15 复算 18765 帧，两侧一致"
},
{
  "slug": "film/editing-timecode",
  "inputs": { "fps2": "24", "totalFrames": "181251" },
  "clicks": [
    "calcFt();window.__ftBefore=window._ftCopyText?'Y':'N';",
    "document.getElementById('tcInput').value='99:99:99:99';document.getElementById('fps').value='24';calcTc();",
    "document.getElementById('__tbProbe').textContent='PERSIST ft='+window.__ftBefore+' ftAfter='+(window._ftCopyText?'Y':'N')+' tcAfter='+(window._tcCopyText?'Y':'N');"
  ],
  "expect": ["PERSIST ft=Y ftAfter=Y tcAfter=N"],
  "ref": "卡片④：帧数侧先出有效结果，时间码侧输入非法只清本侧复制缓存，另一侧结果与复制状态保留"
},
{
  "slug": "film/editing-timecode",
  "inputs": { "fps": "24", "tcInput": "01:23:45:12", "fps2": "24", "totalFrames": "181251" },
  "clicks": [
    "window.__rows=[];globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,r){window.__rows=r;}}};",
    "calcTc();calcFt();__editing_timecodeExport();",
    "document.getElementById('__tbProbe').textContent='EXPORT rows='+window.__rows.length+' dirs='+window.__rows.slice(1).map(function(r){return r[0];}).join('|');"
  ],
  "expect": ["EXPORT rows=3 dirs=时间码 → 帧数|帧数 → 时间码"],
  "ref": "卡片③：导出取当前双向已校验快照，两行方向齐全，不读截断历史"
},
{
  "slug": "film/render-time",
  "inputs": {
    "totalFrames": "6480",
    "frameTime": "8",
    "nodes": "4",
    "fps": "24",
    "hoursPerDay": "24",
    "retryRate": "5"
  },
  "expect": [
    "54432"
  ],
  "ref": "auto-restore"
},
{
  "slug": "film/render-time",
  "inputs": { "totalFrames": "1", "frameTime": "60", "nodes": "8", "fps": "24", "hoursPerDay": "24", "retryRate": "0" },
  "expect": ["每节点批次数： 1 批", "墙钟时长（并行工期）： 1.0 小时", "节点利用率： 12.5%"],
  "ref": "卡片⑧：单帧任务 8 节点不被均分缩短，批次数=1，墙钟=1 小时，利用率 1/8"
},
{
  "slug": "film/render-time",
  "inputs": { "totalFrames": "9", "frameTime": "4", "nodes": "8", "fps": "24", "hoursPerDay": "24", "retryRate": "0" },
  "expect": ["每节点批次数： 2 批"],
  "ref": "卡片⑧：9 帧 8 节点，批次数向上取整=2"
},
{
  "slug": "film/aspect-ratio",
  "inputs": { "srcWidth": "1920", "srcHeight": "1080", "targetRatio": "2.35" },
  "clicks": [
    "calcCrop();document.getElementById('srcWidth').value='1000';calcCrop();",
    "document.getElementById('__tbProbe').textContent='CROP='+window._aspectCropCopyText;"
  ],
  "expect": ["CROP=裁剪换算: 1000 x 1080 → 2.35:1", "1000 × 426"],
  "ref": "卡片⑤：改宽后复制串读取本轮结构化快照，方案B 输出 1000 × 426，不带旧 1920 结果"
},
{
  "slug": "film/vfx-shot",
  "inputs": { "shotCount": "1", "shotDuration": "0", "hoursPerShot": "240", "teamSize": "1", "dailyRate": "1000", "complexity": "1" },
  "expect": ["中型项目（3 个月内）", "1.4 个月"],
  "ref": "卡片⑥：30 工作日按 22 工作日/月口径落在 3 个月内（中型），月份估算 1.4 与等级同源；旧阈值会误判 1 个月内小型"
},
{
  "slug": "film/vfx-shot",
  "inputs": {
    "shotCount": "180",
    "shotDuration": "5",
    "hoursPerShot": "40",
    "teamSize": "8",
    "dailyRate": "1500"
  },
  "expect": ["60.0 h 总人时： 10800 h", "168.8 工作日", "¥2,025,000"],
  "ref": "auto-restore"
},
{
  "slug": "film/aspect-ratio",
  "inputs": {
    "width": "0"
  },
  "expect": [
    "请填写大于 0 的整数宽度"
  ],
  "ref": "宽度为空时不得渲染 0 × 0 / 0.00 MP（ASPCLR）"
},
{
  "slug": "film/color-grading",
  "clicks": [
    "var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/film/color-grading.html','utf8');var optCount=h.split('<option value=\"').length-1;var vals=['','1D','3D','技术','创意','监视器'];var has=vals.every(function(v){return h.indexOf('<option value=\"'+v+'\">')>=0;});var stale=h.indexOf('柯达')>=0||h.indexOf('富士')>=0||h.indexOf('胶片模拟）')>=0;p.textContent='LUTFILT '+(optCount===6&&has&&!stale?'OK':'BAD count='+optCount+' stale='+stale);"
  ],
  "expect": ["LUTFILT OK"],
  "ref": "卡片⑨：筛选下拉真实选项为 全部/1D/3D/技术/创意/监视器，说明不得宣称未实现的品牌胶片模拟或色彩空间筛选"
},
{
  "slug": "film/color-grading",
  "clicks": [
    "var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var dict=JSON.parse(globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/film/color-grading.json','utf8'));var map=dict.map;var cjk=/[\\u4e00-\\u9fff]/;var all=[].concat(lutData,csData,paramData);var hdrs=['LUT名称','维度','类型','转换方向','用途','色彩空间','位深','Gamma/EOTF','色域','参数','范围','默认值','说明'];var miss=[];all.forEach(function(r){r.forEach(function(c){if(cjk.test(c)&&!map[String(c).trim()])miss.push(c);});});hdrs.forEach(function(h){if(cjk.test(h)&&!map[h])miss.push('H:'+h);});p.textContent='LUTDICT '+(miss.length===0?'OK':'BAD '+miss.join('|'));"
  ],
  "expect": ["LUTDICT OK"],
  "ref": "卡片⑩：三张动态表的表头与行内中文必须在第三层字典有英文译文，防止英文态残留汉字"
}
  ,{
    "slug": "film/color-grading",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/film/color-grading.html','utf8');var ok=h.indexOf('不能把某一种顺序当作通用流程')>=0&&h.indexOf('不能只归因于风格 LUT')>=0&&h.indexOf('多半是把风格 LUT 直接套在了 Log 素材上')<0&&h.indexOf('顺序反了会出现色偏')<0;document.getElementById('__tbProbe').textContent='LUTWORK '+(ok?'OK':'BAD');"],
    "expect": ["LUTWORK OK"],
    "ref": "第23批：LUT 工作流与发灰成因改为条件化排查表述，删除单一路径/单一成因断言。"
  }
,{ slug:"film/render-time", inputs:{totalFrames:"100",frameTime:"2",nodes:"2",fps:"24",hoursPerDay:"8",retryRate:"0"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='FILMCOPY '+((got.indexOf('Render: 100 frames')>=0&&got.indexOf('estimated ')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,160));"], expect:["FILMCOPY OK"], ref:"英文态复制渲染结果须输出英文模板与工期口径，不得把中文复制串发给英文用户；中文态既有用例保留。" },
{
  "slug": "film/aspect-ratio",
  "inputs": {
    "width": "1280",
    "height": "720",
    "srcWidth": "1280",
    "srcHeight": "720",
    "ratio": "1.778"
  },
  "clicks": [
    "document.documentElement.lang='en-US';function hc188(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;} var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var oq=document.querySelector;var __act=function(id){document.querySelector=function(sel){if(sel==='.tab-content.active')return document.getElementById(id);return oq.call(document,sel);};};__act('tab-calc');calc();var got='',oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();var got1=got;var ok1=got.indexOf('Resolution: 1280 x 720 (1.7778:1), 16:9, 921,600 px, 0.92 MP')>=0&&!hc188(got);__act('tab-crop');calcCrop();got='';copyResult();var ok2=got.indexOf('Crop conversion: 1280 x 720 → 2.35:1')>=0&&got.indexOf('Plan A: Fit height (pillarbox left/right): 1692 × 720, left bar 206 px, right bar 206 px')>=0&&got.indexOf('Plan B: Fit width (crop top/bottom): 1280 × 545, top crop 88 px, bottom crop 87 px')>=0&&!hc188(got);ToolBox.copyText=oc;document.querySelector=oq;p.textContent='FILMAS '+((ok1&&ok2)?'OK':'BAD '+JSON.stringify({got:got}));"
  ],
  "expect": [
    "FILMAS OK"
  ],
  "ref": "英文态宽高比结果复制须输出英文分辨率/像素模板，裁剪换算须输出英文方案标题与黑边/裁剪标签，不得把中文复制串发给英文用户；中文态既有用例保留。"
},
{
  "slug": "film/editing-timecode",
  "inputs": {
    "fps": "24",
    "tcInput": "01:23:45:12",
    "fps2": "24",
    "totalFrames": "120612"
  },
  "clicks": [
    "document.documentElement.lang='en-US';function hc188(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;} var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var oq=document.querySelector;var __act=function(id){document.querySelector=function(sel){if(sel==='.tab-content.active')return document.getElementById(id);return oq.call(document,sel);};};__act('tab-tc');calcTc();var got='',oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();var ok1=got.indexOf('Timecode: 01:23:45:12 @ 24fps (NDF)')>=0&&got.indexOf('Total frames: 120612 frames')>=0&&got.indexOf('Real duration: 5025.500 s')>=0&&!hc188(got);__act('tab-ft');calcFt();got='';copyResult();var ok2=got.indexOf('Total frames: 120612 @ 24fps (NDF)')>=0&&got.indexOf('Timecode: 01:23:45:12')>=0&&got.indexOf('Real duration: 5025.500 s')>=0&&!hc188(got);ToolBox.copyText=oc;document.querySelector=oq;p.textContent='FILMTC '+((ok1&&ok2)?'OK':'BAD '+JSON.stringify({got:got,ok1:ok1,ok2:ok2}));"
  ],
  "expect": [
    "FILMTC OK"
  ],
  "ref": "英文态时间码与帧数互转复制须输出英文占位（Timecode/Total frames/Real duration），不得把中文复制串发给英文用户；24fps 01:23:45:12=120612 帧、5025.500 秒。"
}
];
async function main() {
  const only = process.argv.slice(2);
  const cases = only.length ? CASES.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : CASES;
  let pass = 0; const fails = [];
  for (const c of cases) {
    try {
      const r = await runCase(c);
      if (r.ok) { pass++; }
      else {
        fails.push(c.slug);
        console.log("❌ " + c.slug + "  " + (r.why || "no expect match"));
        if (r.errs && r.errs.length) console.log("     errs: " + JSON.stringify(r.errs));
        if (r.sample) console.log("     got: " + String(r.sample).slice(0, 300));
      }
    } catch (e) {
      fails.push(c.slug);
      console.log("❌ " + c.slug + "  THROWN: " + ((e && e.message) ? e.message : String(e)));
    }
  }

  console.log("==== film calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
