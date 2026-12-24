#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  // 12-J3：等量曝光表固定 ISO，光圈按 2^(s/2)、快门按 2^s，N²/t 不变 ⇒ 各档偏差≈0。
  // 基准 f/4、1/125s（非默认 f/5.6、1/60）驱动，期望串均与默认表不同。
  "slug": "photo2/exposure-triangle",
  "clicks": [
    "var ap=document.getElementById('aperture');ap.selectedIndex=4;var sh=document.getElementById('shutter');sh.selectedIndex=3;calcEquivalent();"
  ],
  "expect": [
    "1/500s",
    "-0.09"
  ],
  "ref": "独立复算：基准 f/4、1/125(0.008s)、ISO100 ⇒ EV=log2(4²/0.008)=10.97。s=-2：N=2、t=0.002→1/500s ⇒ EV11.0、偏差 +0.00；s=-1：N=2.828→f/2.8、t=0.004→1/250s ⇒ -0.03；s=0 ⇒ +0.00；s=+1：N=5.657→f/5.6、t=0.016→1/60s ⇒ -0.09；s=+2：N=8、t=0.032→1/30s ⇒ -0.04。全部 |偏差|<0.1。默认表（f/5.6、1/60）的偏差为 +0.06/+0.09/0/+0.04/-0.05，无 1/500s 与 -0.09。"
},
{
  // 12-J4：预设「极端值」必须写入控件真实存在的 ISO 档位（旧值 300 不在选项内 → 控件读空 → EV Infinity）。
  "slug": "photo2/exposure-triangle",
  "clicks": [
    "document.getElementById('__tbProbe').textContent=(__exposure_trianglePresets.toString().indexOf('\"iso\":\"300\"')>=0?'BAD_PRESET':'PRESET_OK');"
  ],
  "expect": [
    "PRESET_OK"
  ],
  "ref": "读取页面导出的 __exposure_trianglePresets 源码串，必须不含 iso=300 这一无效档位（该值不在 #iso 的 option 列表，浏览器会把 select.value 读成空串）；改为 400 后位于选项内。clicks 被判别器清空时 marker 为空 ⇒ 失配。"
},
{
  // 12-J4 守卫：ISO 为空时提示而非输出 Infinity。
  "slug": "photo2/exposure-triangle",
  "clicks": [
    "document.getElementById('iso').value='';calcEV();"
  ],
  "expect": [
    "ISO 不能为空"
  ],
  "ref": "iso 空串经 +'' 得 0 ⇒ calcEV 守卫输出「请选择有效的光圈、快门与 ISO（ISO 不能为空）」。默认 iso=100 无此提示串，clicks 被清空即失配。"
},
{
  // 12-J4 对照：ISO 400 属真实档位，EV 正常有限（8.9）。
  "slug": "photo2/exposure-triangle",
  "clicks": [
    "document.getElementById('iso').value='400';calcEV();"
  ],
  "expect": [
    "EV 8.9"
  ],
  "ref": "f/5.6、1/60s、ISO400 ⇒ EV=10.88−log2(4)=8.88 →「EV 8.9」。默认 iso=100 ⇒「EV 10.9」，clicks 被清空即失配。"
},
{
  // 12-J5：APS-C 参考对角线统一为 28.2mm（与机身表一致），当前画幅=参考画幅 ⇒ 等效 24mm、系数 1.00。
  "slug": "photo2/focal-length",
  "inputs": {
    "focal": "24"
  },
  "clicks": [
    "document.getElementById('refSensor').value='28.2';selectSensor(1);"
  ],
  "expect": [
    "52.4°",
    "36.0°"
  ],
  "ref": "独立复算：APS-C 23.6×15.6@24mm ⇒ 水平 FOV=2×atan(23.6/48)=52.41°→「52.4°」；垂直 =2×atan(15.6/48)=36.01°→「36.0°」；等效焦距=24×(28.2/28.2)=24mm。默认态 focal=50、全画幅 ⇒ 39.6°/27.0°、50mm，两串均不命中。注意不能锚「24mm」——默认输出「（36×24mm）」会命中，属逃生项。"
},
{
  // 12-J5 守卫：焦距 ≤0 拒绝计算并提示，不再输出负视角。
  "slug": "photo2/focal-length",
  "inputs": {
    "focal": "-50"
  },
  "expect": [
    "请输入大于 0 的有效焦距"
  ],
  "ref": "焦距 -50 经 parseFloat 后 f<=0 ⇒ calc 直接返回错误提示，不产生 atan 负角。默认 focal=50 正常算出 39.6°，无该提示串。"
},
{
  "slug": "photo2/focal-length",
  "inputs": {
    "focal": "53"
  },
  "expect": [
    "37.5°"
  ],
  "ref": "全画幅 36×24@53mm：水平 FOV = 2×atan(36/106)=37.52°→「37.5°」。"
},
{
  "slug": "photo2/video-storage",
  "inputs": {
    "bitrate": "20",
    "hours": "4",
    "minutes": "0",
    "audioBitrate": "128"
  },
  "expect": ["20.13 Mbps","折算后总码率","十进制 GB"],
  "ref": "auto-restore"
},
{
  "slug": "photo2/video-storage",
  "inputs": {
    "bitrate": "20",
    "hours": "0",
    "minutes": "0",
    "audioBitrate": "128"
  },
  "expect": ["录制总时长须大于 0"],
  "ref": "978 零时长守卫：hours=minutes=0 时 sizeGB=0，存储卡可录时长全为 0 分；修复前照常渲染 0KB，默认 hours=1 不含该提示。"
},
{
  "slug": "photo2/white-balance",
  "inputs": {
    "kelvin": "5503"
  },
  "expect": [
    "5503K"
  ],
  "ref": "auto-restore"
},
{
  "slug": "photo2/video-storage",
  "inputs": {"bitrate":"20","hours":"1","minutes":"0","audioBitrate":"128","codec":"0.5"},
  "expect": ["26.03 Mbps","11.71 GB"],
  "ref": "第830批：编码因子只作用于视频码率 20×0.5=10，加音频 0.128 ⇒ 10.13 Mbps；1 小时按十进制 GB=(51.8×0.5+0.128=26.03Mbps ⇒ 11.71GB。页面按分辨率建议把视频码率置 51.8Mbps；旧版把系数同时乘音频并按 1024 换算，得约 22.82GB，两串均不命中。"
},
{
  "slug": "photo2/focal-length",
  "inputs": {"focal":"20"},
  "clicks": ["selectSensor(4);"],
  "expect": ["按参考画幅等效约 55mm","标准/中焦"],
  "ref": "第830批：1 英寸画幅（13.2×8.8）装 20mm，按全幅参考对角线等效约 20×43.27/15.86≈55mm；建议须按等效焦距判为标准/中焦，旧版按实际 20mm 判超广角。默认全幅 50mm 输出约 50mm，不含 55mm 前缀。"
},
{
  "slug": "photo2/exposure-triangle",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/photo2/exposure-triangle.html','utf8');var ok=h.indexOf('EV 加 1 表示这组光圈/快门少收一档光')>=0&&h.indexOf('ISO 只改变亮度增益，不改变光学进光量')>=0&&h.indexOf('数值每加 1 表示进光量翻倍')<0;document.getElementById('__tbProbe').textContent='EV830 '+(ok?'OK':'BAD');"],
  "expect": ["EV830 OK"],
  "ref": "第830批：EV=log2(N²/t) 只由光圈快门定义，加 1 档是少收一档光（光学曝光量减半）；ISO 仅亮度增益。旧 FAQ 称「每加 1 进光量翻倍、三者综合」方向相反，探针同时要求新表述存在且旧句消失。"
},
{
    "slug": "photo2/white-balance",
    "inputs": {"kelvin":"30000"},
    "expect": ["30000K","Mired 绝对值：33"],
    "ref": "第865批：输入上限 40000 K，calc 旧实现只到 20000 K；30000 K 应正常出结果，Mired 绝对值 33。"
  },
  {
    "slug": "photo2/white-balance",
    "inputs": {"kelvin":"30000"},
    "clicks": ["var c=0;var old=ToolBox.copyText;ToolBox.copyText=function(){c++;};copyResult();ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='TB865W '+((c===1)?'OK':'BAD');"],
    "expect": ["TB865W OK"],
    "ref": "第865批：复制入口复用 1000–40000 K 校验，不再被空的 Mired 必填拦截；30000 K 应成功复制一次。"
  },
  {
    // 第15波 photo2：每个画幅都有 nameEn，选择器渲染原生 button + role=radio（旧版 span 无 nameEn，英文态出 undefined）。
    "slug": "photo2/focal-length",
    "clicks": [
      "var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/photo2/focal-length.html','utf8');var nameEn=(src.match(/nameEn:/g)||[]).length;var btn=src.indexOf('<button type=\"button\" class=\"sensor-btn')>=0;var radio=src.indexOf('role=\"radio\"')>=0;document.getElementById('__tbProbe').textContent='FLNAME '+(nameEn>=7&&btn&&radio?'OK':'BAD n='+nameEn+'/'+btn+'/'+radio);"
    ],
    "expect": ["FLNAME OK"],
    "ref": "源码守卫：7 个画幅对象均含 nameEn（旧版 APS-C/M4/3/6x6 三处缺失 ⇒ 英文结果取 s.nameEn 得 undefined），画幅组为 role=radio 的原生 button。harness 桩不解析动态 innerHTML 子元素，a11y 结构由源码守卫覆盖，真机点选由复核方在浏览器复验。"
  },
  {
    // 第15波 photo2：历史快照保存主画幅索引，回放先恢复画幅再计算（旧版只存输入控件，画幅停留在当前选择）。
    "slug": "photo2/focal-length",
    "clicks": [
      "var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/photo2/focal-length.html','utf8');var saved=src.indexOf('out.sensor=curSensor')>=0;var restored=src.indexOf('rec.sensor')>=0&&src.indexOf('renderSensors();')>=0;document.getElementById('__tbProbe').textContent='FLHIST '+(saved&&restored?'OK':'BAD');"
    ],
    "expect": ["FLHIST OK"],
    "ref": "源码守卫：__focal_lengthSnap 须把 curSensor 写入快照 out.sensor；history.mount 回调读 rec.sensor 恢复 curSensor 后 renderSensors() 再 calc()。旧版快照只遍历带 id 表单控件，无 sensor 键，回放画幅保持当前选择。"
  },
  {
    // 第15波 photo2：手动输入的实测码率在切换分辨率时必须保留，不得被建议值静默覆盖。
    "slug": "photo2/video-storage",
    "inputs": {"bitrate":"100","hours":"1","minutes":"0","audioBitrate":"128"},
    "clicks": [
      "document.getElementById('resolution').value='3840,2160';onResChange();document.getElementById('__tbProbe').textContent='VSBR '+(document.getElementById('bitrate').value==='100'?'OK':'BAD v='+document.getElementById('bitrate').value);"
    ],
    "expect": ["VSBR OK"],
    "ref": "注入非默认 100Mbps 后切 4K，旧版 onResChange 直接覆盖为像素估算值 207.4；修复后未点“建议码率”前 __bitrateTouched=true 保留 100。"
  },
  {
    // 第15波 photo2：fmtTime 先把总秒数四舍五入再拆分时分秒，进位归一，不得出现“1分60秒/59分60秒/1时59分”。
    "slug": "photo2/video-storage",
    "clicks": [
      "var ok=fmtTime(119.8)==='2分0秒'&&fmtTime(3599.8)==='1时0分0秒'&&fmtTime(7199.8)==='2时0分0秒'&&fmtTime(59.8)==='1分0秒';document.getElementById('__tbProbe').textContent='VSTIME '+(ok?'OK':'BAD '+fmtTime(119.8)+'|'+fmtTime(3599.8)+'|'+fmtTime(7199.8));"
    ],
    "expect": ["VSTIME OK"],
    "ref": "独立复算：119.8→120s=2分0秒；3599.8→3600s=1时0分0秒；7199.8→7200s=2时0分0秒；59.8→60s=1分0秒。旧版先分后秒四舍五入 ⇒ 1分60秒/59分60秒/1时59分，全部失配。"
  },
  {
    // 第15波 photo2：三项下拉变更即联动重算（onchange 接线），结果与三角图不再停留旧参数。
    "slug": "photo2/exposure-triangle",
    "clicks": [
      "var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/photo2/exposure-triangle.html','utf8');var wired=(src.match(/onchange=\"calcEV\\(\\)\"/g)||[]).length===3;document.getElementById('__tbProbe').textContent='ETSYNC '+(wired?'OK':'BAD n='+(src.match(/onchange/g)||[]).length);"
    ],
    "expect": ["ETSYNC OK"],
    "ref": "源码守卫：光圈/快门/ISO 三个 select 均带 onchange=\"calcEV()\"，变更即联动重算；旧版三项无变更处理，改选后结果与三角图停留旧参数。真机 change 联动由浏览器复验。"
  },
  {
    // 第15波 photo2：等量组合结构化存五行（档位/光圈/快门/ISO/EV/偏差），导出按当前视图逐行取该结构。
    "slug": "photo2/exposure-triangle",
    "clicks": [
      "var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/photo2/exposure-triangle.html','utf8');var struct=src.indexOf('__exposure_eqRows')>=0&&src.indexOf('r.aperture')>=0&&src.indexOf('r.shutter')>=0&&src.indexOf('r.diff')>=0;var exportBranch=src.indexOf(\"__exposure_view==='eq'\")>=0;document.getElementById('__tbProbe').textContent='ETEQ '+(struct&&exportBranch?'OK':'BAD');"
    ],
    "expect": ["ETEQ OK"],
    "ref": "源码守卫：calcEquivalent 把每行档位/光圈/快门/ISO/EV/偏差写入 __exposure_eqRows；导出分支在 eq 视图取该结构逐行导出，不再读历史表的旧曝光结果。旧版无结构化数组。"
  },
  {
    // 第15波 photo2：预设为原生 button + role=radio + aria-checked；点选置选中，手改色温清除选中态。
    "slug": "photo2/white-balance",
    "clicks": [
      "var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/photo2/white-balance.html','utf8');var btn=src.indexOf('<button type=\"button\" class=\"preset-btn')>=0;var radio=src.indexOf('role=\"radio\"')>=0;var select=src.indexOf(\"b.setAttribute('aria-checked'\")>=0;var clear=src.indexOf(\"b.setAttribute('aria-checked','false')\")>=0;document.getElementById('__tbProbe').textContent='WBA11Y '+(btn&&radio&&select&&clear?'OK':'BAD');"
    ],
    "expect": ["WBA11Y OK"],
    "ref": "源码守卫：预设渲染为 role=radio 原生 button；selectPreset 写 aria-checked，onKelvinInput 全部置 false。旧版是仅 onclick 的 span，无焦点/role/aria 语义。键盘可达性由真机复验。"
  },
  {
    // 第15波 photo2：每个光源预设都有 nameEn，英文态不出现 undefined。
    "slug": "photo2/white-balance",
    "clicks": [
      "var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/photo2/white-balance.html','utf8');var nameEn=(src.match(/nameEn:/g)||[]).length;document.getElementById('__tbProbe').textContent='WBNAME '+(nameEn>=13?'OK':'BAD n='+nameEn);"
    ],
    "expect": ["WBNAME OK"],
    "ref": "源码守卫：13 个预设对象均含 nameEn（烛光–深阴影）；旧版只有中文名，英文选择器/复制回退 undefined。"
  },{
  "slug": "photo2/white-balance",
  "inputs": {"kelvin":"500"},
  "clicks": ["globalThis.TBKit={util:{isEn:function(){return true;}}};copyResult();var t=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='WBCOPY '+(t.indexOf('Enter a color temperature between 1000 and 40000 K before copying')>=0&&t.indexOf('复制前')<0?'OK':'BAD');"],
  "expect": ["WBCOPY OK"],
  "ref": "英文态（isEn=true）复制无效色温 500：须输出英文提示，旧版在校验分支先写死中文 ⇒ BAD；默认 5500 有效态不含该串。"
}

  ,{
    "slug": "photo2/focal-length",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/photo2/focal-length.html','utf8');var ok=h.indexOf('__sensorMissing')>=0&&h.indexOf('未保存画幅字段')>=0&&h.indexOf('older record has no sensor field')>=0&&h.indexOf('insertAdjacentHTML')>=0;document.getElementById('__tbProbe').textContent='FLEMPTY '+(ok?'OK':'BAD');"],
    "expect": ["FLEMPTY OK"],
    "ref": "第26批：回放旧记录缺 sensor 字段时显式标记并按当前画幅兜底，同时在结果区前置提示「可能与原记录画幅不一致」，不再静默沿用。"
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

  console.log("==== photo2 calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
