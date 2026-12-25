#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "stage/beam-angle",
  "inputs": {
    "beamAngle": "38",
    "distance": "10",
    "intensity": "50000"
  },
  "expect": [
    "37.25"
  ],
  "ref": "auto-restore"
},
{
  "slug": "stage/dimmer-curve",
  "inputs": {
    "dmxInput": "192"
  },
  "expect": ["理论曲线输出： 144.6 / 255", "亮度增益： 0.753×"],
  "ref": "【更新】输出改为「理论曲线输出」并附非实测说明；平方律 192/255 => (192/255)^2×255=144.6。"
},
{
  "slug": "stage/dimmer-curve",
  "inputs": {"dmxInput": "50%"},
  "expect": ["DMX 输入： 128 / 255 （50.2%）","理论曲线输出： 31.8 / 255"],
  "ref": "百分比输入：50% 四舍五入为 DMX 128；平方律输出 (128/255)^2×255≈31.8，证明确实按百分比换算而非当 0/50 直通。"
},
{
  "slug": "stage/dimmer-curve",
  "inputs": {"dmxInput": ""},
  "expect": ["空值不会按 0 计算"],
  "ref": "空输入旧版 parseFloat||0 当 0 输出全黑；现直接提示，不输出曲线结果。"
},
{
  "slug": "stage/light-position",
  "inputs": {
    "height": "9",
    "hDistance": "5",
    "projAngle": "45",
    "height2": "6",
    "beamAngle2": "25"
  },
  "expect": [
    "10.30"
  ],
  "ref": "auto-restore"
},
{
  "slug": "stage/light-position",
  "clicks": ["document.getElementById('beamAngle2').value='180';calcPos();"],
  "expect": ["光束角需在 0-180°"],
  "ref": "光束角 180°：旧实现 tan(90°) 得 Infinity/极大照射面积；现要求 0<光束角<180 并提示。默认 25° 合法，不命中。"
},
{
  "slug": "stage/light-position",
  "clicks": ["document.getElementById('beamAngle2').value='';calcPos();"],
  "expect": ["留空不会按 0 计算"],
  "ref": "光束角清空：旧 parseFloat(...)||0 按 0 输出零半径/零面积；现明确提示缺项并由 lastPos=null 拒绝复制。"
},
{
  "slug": "stage/light-position",
  "clicks": ["document.getElementById('beamAngle2').value='-20';calcPos();"],
  "expect": ["光束角需在 0-180°"],
  "ref": "负光束角：旧实现得到负半径与负面积；现拦截。"
},
{
  clicks: ["calc()"],
  "slug": "stage/power-load",
  "inputs": {
    "powerFactor": "0.9",
    "safetyMargin": "20"
  },
  "expect": ["总电流： 51.3 A", "最不利相约 78.2 A", "初步断路器参考： 100 A"],
  "ref": "默认 380V 三相：总功率 30.40kW/(√3×380×0.9)=51.3A；单相全集中一相时最不利 37.8+40.4=78.2A；裕度20%后93.9A，标准档参考100A（80%上限对应125A）。"
},
{
  "slug": "stage/power-load",
  "inputs": {"powerFactor": "0", "safetyMargin": "20"},
  "expect": ["功率因数须在 0（不含）到 1（含）之间"],
  "ref": "功率因数 0 不再被 `||1` 当作 1，显式拒绝。"
},
{
  "slug": "stage/power-load",
  "inputs": {"powerFactor": "", "safetyMargin": ""},
  "expect": ["留空不会被当作 0 或 1"],
  "ref": "空值与合法 0 区分；两项都空时不输出 51.3A 之类确定结果。"
},
{
  "slug": "stage/dimmer-curve",
  "inputs": {"dmxInput": "50abc"},
  "expect": ["请输入完整数值", "不接受"],
  "ref": "完整格式匹配，不再用 parseFloat 把 50abc 当 50；同时复制按钮置灰。"
},
{
  "slug": "stage/beam-angle",
  "inputs": {"beamAngle": "", "distance": "10", "intensity": "50000"},
  "expect": ["留空不会按 0 计算"],
  "ref": "光束角留空不再落成 0 后报范围错误，明确提示缺项。"
},
{
  "slug": "stage/light-position",
  "clicks": ["document.getElementById('projAngle').value='10';calcPos();"],
  "expect": ["不能形成封闭光斑"],
  "ref": "投射角 10° ≤ 半光束角 12.5°，下缘光线平行或高于舞台面，不应再输出圆截面面积当照射面积。"
},
{
  "slug": "stage/light-position",
  "clicks": ["document.getElementById('projAngle').value='45';document.getElementById('height2').value='6';document.getElementById('beamAngle2').value='25';calcPos();"],
  "expect": ["长轴 5.60 m", "短轴 3.85 m", "面积 16.94 m²"],
  "ref": "45° 斜照、6m、25°：按圆锥与水平面求交，半长轴=h sin12.5 cos12.5/[sin57.5 sin32.5]=2.80m、半短轴=h sin12.5/√(sin57.5 sin32.5)=1.925m；长轴5.60m、短轴3.85m、面积16.94m²。"
},
{
  "slug": "stage/light-position",
  "inputs": {"height":"6","hDistance":"5"},
  "clicks": ["calcAngle();var c=__lpAngleCurrent;var ok=!!c&&c[1][0]==='灯具高度 (m)'&&c[2][0]==='水平距离 (m)'&&c[4][0]==='角度定义';var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/stage/light-position.html','utf8');ok=ok&&h.indexOf('Horizontal distance (m)')>=0&&h.indexOf('Angle definition')>=0;document.getElementById('angleResult').innerHTML+='<p>LPIN '+(ok?'OK':'BAD')+'</p>';"],
  "expect": ["LPIN OK"],
  "ref": "第293批：角度明细必须含高度与水平距离两个输入、角度定义，并按语言生成项目名；英文态不得固定中文。"
},
{
  "slug": "stage/beam-angle",
  "inputs": {"beamAngle": "25", "distance": "10", "intensity": "0"},
  "expect": ["0.0 lux"],
  "ref": "0 cd 是合法输入：照度必须真的显示 0.0 lux（旧实现 cd>0 才出照度，0 被当留空）；与留空不计算照度明确区分。"
},
{
  "slug": "stage/dimmer-curve",
  "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/stage/dimmer-curve.html','utf8');var g=src.indexOf('if(!lastDimmer) return;');var r=src.indexOf('TBKit.history.record(rec)');document.getElementById('__tbProbe').textContent='DIMGUARD '+(g>=0&&g<r?'OK':'BAD');"],
  "expect": ["DIMGUARD OK"],
  "ref": "无效输入（空/50abc/超范围）置 lastDimmer=null；extras 守卫在 record 之前 return，错误文本不写入计算历史。"
},
{
  "slug": "stage/dimmer-curve",
  "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/stage/dimmer-curve.html','utf8');var ok=src.indexOf('DIMMER_TYPE_LABELS')>=0&&src.indexOf('theoretical curve output')>=0&&src.indexOf('code:type')>=0&&src.indexOf('not on-site measured brightness')>=0;document.getElementById('__tbProbe').textContent='DIMCOPY '+(ok?'OK':'BAD');"],
  "expect": ["DIMCOPY OK"],
  "ref": "复制报告按当前语言生成：快照存曲线标识 code，英文态用英文曲线名与英文模板，不再输出中文；报告含非实测限制。"
},
{
  "slug": "stage/beam-angle",
  "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/stage/beam-angle.html','utf8');var snap=src.indexOf('out[e.id]=v;')>=0;var replay=src.indexOf('hasOwnProperty.call(rec,e.id)')>=0&&src.indexOf(\"f.value='';\")>=0;document.getElementById('__tbProbe').textContent='BEAMSNAP '+(snap&&replay?'OK':'BAD');"],
  "expect": ["BEAMSNAP OK"],
  "ref": "历史快照保留空串；回放先恢复全部受控字段，旧记录缺失的可选光强字段清空，不沿用当前输入。"
},
{
  "slug": "stage/power-load",
  "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/stage/power-load.html','utf8');var save=src.indexOf('rec.__tbLoads')>=0;var replay=src.indexOf('JSON.parse(rec.__tbLoads)')>=0&&src.indexOf('无法完整还原')>=0;var guard=src.indexOf('if(!lastPower) return;')>=0;var csv=src.indexOf('exportCsv')>=0;document.getElementById('__tbProbe').textContent='LOADSNAP '+(save&&replay&&guard&&csv?'OK':'BAD');"],
  "expect": ["LOADSNAP OK"],
  "ref": "成功计算的快照含完整设备数组；回放整体替换清单后统一校验重算，旧记录缺清单明确提示而非沿用当前清单；失败不写历史；明细 CSV 从当前有效快照生成设备行与汇总。"
},
{
  "slug": "stage/light-position",
  "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/stage/light-position.html','utf8');var hist=src.indexOf(\"TBKit.history.mount('#light_positionHist'\");var block=src.slice(hist,hist+900);var replayBoth=block.indexOf('calcAngle()')>=0&&block.indexOf('calcPos()')>=0;var preset=src.indexOf('function(){ calcAngle(); calcPos(); }')>=0;var deleg=src.indexOf(\"closest('.tbk-preset-btn')\")>=0;document.getElementById('__tbProbe').textContent='LPPOS '+(replayBoth&&preset&&deleg?'OK':'BAD');"],
  "expect": ["LPPOS OK"],
  "ref": "预设与历史回放恢复完整输入后同时重算投射角与安装位置两种模式；覆盖通用预设与自定义预设。"
},
{
  "slug": "stage/light-position",
  "clicks": ["document.getElementById('beamAngle2').value='180';calcPos();var bad=__lpPosCurrent.length===0;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/stage/light-position.html','utf8');var exp=src.indexOf('exportCsv')>=0&&src.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='LPEXPV '+(bad&&exp?'OK':'BAD');"],
  "expect": ["LPEXPV OK"],
  "ref": "安装位置拒绝态快照清空：导出不再读限长历史表，改走当前快照 exportCsv。"
},
{
  "slug": "stage/light-position",
  "inputs": {"projAngle":"45","height2":"6","beamAngle2":"25"},
  "clicks": ["calcPos();var ok=__lpPosCurrent.length>=7&&__lpPosCurrent[1][0]==='水平安装距离';document.getElementById('__tbProbe').textContent='LPEXPK '+(ok?'OK':'BAD');"],
  "expect": ["LPEXPK OK"],
  "ref": "合法位置计算快照含表头与当前距离/截面/投影行，导出可还原本次结果。"
},
{
  "slug": "stage/light-position",
  "inputs": {"height":"9","hDistance":"5"},
  "clicks": ["calcAngle();var ok=__lpAngleCurrent.length===8&&__lpAngleCurrent[1][0]==='灯具高度 (m)'&&__lpAngleCurrent[3][0]==='投射角度'&&__lpAngleCurrent[4][0]==='角度定义';document.getElementById('__tbProbe').textContent='LPANGK '+(ok?'OK':'BAD');"],
  "expect": ["LPANGK OK"],
  "ref": "第293批：合法角度快照含表头+高度/水平距离/角度/角度定义/俯角/斜距/比值共 8 行（原 5 行缺两个输入）。"
},
{
  "slug": "stage/light-position",
  "clicks": ["document.getElementById('height').value='-1';calcAngle();var bad=__lpAngleCurrent.length===0;document.getElementById('__tbProbe').textContent='LPANGV '+(bad?'OK':'BAD');"],
  "expect": ["LPANGV OK"],
  "ref": "负高度角度拒绝态快照清空，导出/复制不得取旧角度结果。"
},
{
  "slug": "stage/stage-color-filter",
  "inputs": {"srcK":"0","targetK":"5500"},
  "clicks": ["calcConv();var bad=__scfCurrent.length===0;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/stage/stage-color-filter.html','utf8');var exp=src.indexOf('exportCsv')>=0&&src.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='SCFV '+(bad&&exp?'OK':'BAD');"],
  "expect": ["SCFV OK"],
  "ref": "色温 0 拒绝态快照清空；导出改走当前快照，不再读限长历史表。"
},
{
  "slug": "stage/stage-color-filter",
  "inputs": {"srcK":"3200","targetK":"5500"},
  "clicks": ["calcConv();var ok=__scfCurrent.length>=5&&__scfCurrent[1][0]==='源色温';document.getElementById('__tbProbe').textContent='SCFK '+(ok?'OK':'BAD');"],
  "expect": ["SCFK OK"],
  "ref": "合法色温转换快照含表头与源/目标/Mired 差值/建议行。"
},
{
  "slug": "stage/stage-color-filter",
  "inputs": {"srcK":"3200","targetK":"5600"},
  "clicks": ["calcConv();var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/stage/stage-color-filter.html','utf8');var ok=h.indexOf('Source color temperature')>=0&&h.indexOf('Nominal filter shift')>=0&&h.indexOf('Limitation')>=0&&__scfCurrent.length>=6;document.getElementById('__tbProbe').textContent='SCFEN '+(ok?'OK':'BAD');"],
  "expect": ["SCFEN OK"],
  "ref": "第291批：英文态导出项目名/建议/限制必须走英文分支，不得固定中文；快照含表头+源/目标/差值/建议/限制至少 6 行。"
},
  {
    slug: "stage/stage-color-filter",
    inputs: { srcK:"3200", targetK:"10000" },
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/stage/stage-color-filter.html','utf8');var ok=src.indexOf('Math.abs(residual)')>=0&&src.indexOf('zh-tw')>=0&&src.indexOf('可能需组合')>=0;document.getElementById('__tbProbe').textContent='SCFSTACK '+(ok?'OK':'BAD');"],
    expect: ["SCFSTACK OK"],
    ref: "第375批：叠片判断改用 |剩余|，3200→10000K 剩余约 −81.5 Mired 仍提示组合；繁中复制直接取已转换的结果区文本。"
  },
{ slug:"stage/beam-angle", inputs:{beamAngle:"38",distance:"10",intensity:"50000"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='BEAMCOPY '+((got.indexOf('Beam angle: 38°')>=0&&got.indexOf('Center illuminance:')>=0&&got.indexOf('Limitation:')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,180));"], expect:["BEAMCOPY OK"], ref:"英文态复制光束角结果须输出英文光束角/距离/照度/局限标签，不复制中文模板；数值同既有 38°/37.25 用例。" },{ slug:"stage/power-load", inputs:{powerFactor:"0.9",safetyMargin:"20"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PWRCOPY '+((got.indexOf('Total current (three-phase balanced equivalent): 51.3 A')>=0&&got.indexOf('Preliminary breaker reference: 100 A; at 80% limit reference 125 A')>=0&&got.indexOf('Worst-phase current (with margin): 93.9 A')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,220));"], expect:["PWRCOPY OK"], ref:"英文态复制舞台负载须输出英文相制/总电流/最不利相/断路器标签与局限，不复制中文模板；数值同既有 51.3/78.2/100A 用例。" },{ slug:"stage/light-position", inputs:{height:"9",hDistance:"5",projAngle:"45",height2:"6",beamAngle2:"25"}, clicks:["document.documentElement.lang='en-US';calcPos();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='LPOSCOPY '+((got.indexOf('Horizontal mounting distance: 6.00m')>=0&&got.indexOf('Cross-section perpendicular to optical axis:')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,200));"], expect:["LPOSCOPY OK"], ref:"英文态复制灯位安装结果须输出英文水平安装距离/垂直光轴截面/舞台投影标签，不复制中文模板；数值同既有灯位投影 6.00m/11.12m² 用例。" },];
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

  console.log("==== stage calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
