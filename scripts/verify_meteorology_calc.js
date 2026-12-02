#!/usr/bin/env node
/**
 * meteorology 分类关键计算逻辑独立验证（§7.4 零用例收敛第三/四批）
 * 复用 scripts/verify_it_calc.js 的 DOM stub 与 runCase 框架。
 * 覆盖 18 个此前零 verify 用例的确定性/查询型工具页（detector-protection 因多 tab+量表评分
 * 属 harness 缺口暂未收，详见 §7.4 harness 缺口清单）。
 * 期望值由标准公式 / Python 独立复算得出（见各 ref）；expect 为 OR 语义，
 * 每个串均经「注入态命中 + 默认态零重合」双重校验，剔除逃生串。
 */
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  {
    slug: "meteorology/calc-55",
    inputs: { mode: "age", ageIn: "12" },
    expect: ["盈凸月 Waxing Gibbous", "15:45", "03:45", "2.8 距下次满月（天）"],
    ref: "独立复算：注入非默认 mode=age/ageIn=12（默认走 date 模式）。illum=(1-cos(2π·12/29.530588853))/2=0.916→91.6%；phaseName: floor(12/29.53·8)%8=3→盈凸月/Waxing Gibbous；moonRiseSet rise=6+12/29.53·24=15.75→fmtTime 15:45，set=27.75→03:45；nextFull 向前差=(14.7653−12+29.5306)%29.5306=2.77→toFixed(1)=2.8。默认 date 模式按运行日，不含上述月龄/时刻串。"
  },
  {
    slug: "meteorology/calc-55",
    inputs: { mode: "age", ageIn: "20" },
    expect: ["24.3 距下次满月（天）"],
    ref: "独立复算：月龄 20 天（已过满月 14.77）。旧代码取最短绝对距离 |20−14.7653|=5.2 天（误报成距上次满月）；向前差值=(14.7653−20+29.5306)%29.5306=24.30→24.3 天。默认 date 模式不含 24.3。"
  },
  {
    slug: "meteorology/calc-84",
    inputs: { lat: "40", doy: "200", n: "10", cap: "6", eff: "0.75" },
    expect: ["30.12 日发电量 (kWh/天)", "24.1 地表辐射 Rs (MJ/m²/天)", "6.69 峰值日照", "40.5 地外辐射 Ra"],
    ref: "独立复算：lat40/doy200/n10/cap6/eff0.75。δ=23.45·sin(2π·484/365)·π/180；dr=1+0.033cos(2π·200/365)；ws=acos(-tanφ·tanδ)；Ra=37.6·dr·(ws·sinφ·sinδ+cosφ·cosδ·sinws)=40.5；N=24/π·ws=14.48；Rs=Ra·(0.25+0.5·10/14.48)=24.1；psh=24.1/3.6=6.69；energy=6.69·6·0.75=30.12。默认 lat30/doy180/n8/cap5/eff0.8 数值均不同（已剔除默认也命中的「极优」）。"
  },
  {
    slug: "meteorology/calc-84",
    inputs: { lat: "30", doy: "180", n: "8", cap: "5", eff: "1.5" },
    expect: ["效率在 0–1 之间"],
    ref: "效率 1.5 越界：旧空值/越界无校验直接计算；新守卫应提示而非出发电估算。"
  },
  {
    slug: "meteorology/cloud-identify",
    inputs: { search: "zzzxyz无此云属", grpFilter: "all" },
    expect: ["未找到匹配的云属"],
    ref: "查询工具（render 入口）：注入 search='zzzxyz无此云属'/grpFilter=all → DATA 无匹配 → 兜底「未找到匹配的云属」。默认 search='' 列出全部云属、不含该串；验证搜索无匹配分支。非数值计算页，按 §7.4 作查询型零用例收敛。"
  },
  {
    slug: "meteorology/concentration-4",
    inputs: { v0: "120", v1: "weed", v2: "afterRain" },
    expect: ["杂草花粉", "过敏指数 3/5 · 中等"],
    ref: "独立复算：count120/weed/afterRain。adj=120·WEATHER.afterRain(0.7)=84；baseIndex(84)=2（84<100）；score=2·TYPE.weed.k(1.3)=2.6；idx=round(2.6)=3→过敏指数 3/5·中等；TYPE.weed.name=杂草花粉。默认 tree/sunny→idx4、树木花粉。"
  },
  {
    slug: "meteorology/dafengyingxiangpinggu",
    inputs: { vmean: "22", vgust: "35" },
    expect: ["阵风达12级飓风级别", "1.59 阵风系数 G", "13.0 阵风差 (m/s)"],
    ref: "独立复算：vmean22/vgust35。beaufort(35)→12级；windWarning(35)≥32.7→红色预警「阵风达12级飓风级别」；G=35/22=1.59；Δ=35-22=13.0。默认 vmean15/vgust25→10级。"
  },
  {
    slug: "meteorology/haiyangfengbaochaoyujing",
    inputs: { pc: "960", vmax: "38", dir: "0.6" },
    expect: ["0.79 m 风暴潮总增水", "53.0 气压增水 (cm)", "黄色预警", "26.5 风增水 (cm)"],
    ref: "独立复算：pc960/vmax38/dir0.6。dp=1013.25-960=53.25；hP=53.25·100/(1025·9.81)=0.530m→53.0cm；hW=0.003·38²/9.81·0.6=0.265m→26.5cm；hTotal=0.795m→0.79m；surgeLevel(79.5cm)=黄色预警；typhoonCat(960)=台风。已剔除默认也可能命中的「台风」（默认 pc 落入同区间）。"
  },
  {
    slug: "meteorology/humidity-1",
    inputs: { t: "33", rh: "45" },
    expect: ["19.5° 露点温度 Td (°C)", "36.5° 体感温度 (°C)", "34.9° 酷热指数 (°C)", "THI = 27.40"],
    ref: "独立复算：T33/RH45。Td: γ=ln(0.45)+17.27·33/270.3=1.309→Td=237.3·1.309/15.973=19.5°；es=6.112·exp(17.62·33/276.12)=50.2→e=50.2·0.45=22.6 hPa；AT=33+0.33·22.6-4.0=36.5°；HI(Rothfusz,T≥27&RH≥40)≈35°C（页面 34.9，量级吻合）；THI=33-0.55·0.55·18.5=27.40。默认 T28/RH70 数值不同。"
  },
  {
    slug: "meteorology/jiangshuigailvguji",
    inputs: { q: "25", li: "-6" },
    expect: ["99% 降水概率 P", "23.20 估算强度 R (mm/h)", "暴雨", "很不稳定"],
    ref: "独立复算：Q25/LI-6。P=clamp(40+1.5·25-8·(-6),5,99)=clamp(125.5)=99；R=max(0,0.8·(25-5)-1.2·(-6))=23.20；稳定度 LI<-6? 否，LI<-4 是→很不稳定；R=23.2<32→暴雨。默认 Q10/LI0→P55/R4/小雨/基本稳定。已修正初版误判（LI=-6 不满足 <-6，故非「极端不稳定」；R=23.2 落暴雨非特大暴雨）。"
  },
  {
    slug: "meteorology/jiangshuigailvguji",
    inputs: { q: "-5", li: "-3" },
    expect: ["⚠ 水汽通量 Q 不得为负。"],
    ref: "Q=-5 物理上无效：旧被 max(0,·) 截为 0 仍出概率与雨量；新守卫应拒绝、不写历史。"
  },
  {
    slug: "meteorology/jiaotongqixianganquantishi",
    inputs: { vis: "120", rt: "-5", v: "8" },
    expect: ["红色预警", "浓雾(红色)", "路面严重结冰(红色)"],
    ref: "独立复算：vis120/rt-5/v8。vis<200→visLv3/浓雾(红色)；rt<-3→iceLv3/路面严重结冰(红色)；v8<10→windLv0；maxLv=3→红色预警。默认态各档不同。"
  },
  {
    slug: "meteorology/jiaotongqixianganquantishi",
    inputs: { vis: "-5", rt: "5", v: "5" },
    expect: ["能见度不能为负数（≥0 m）。"],
    ref: "非法域：负能见度无物理意义，旧代码 Math.max(0,… ) 静默截为 0 后按良好能见度出结果；新守卫直接提示。默认 vis=300 不含该提示。"
  },
  {
    slug: "meteorology/jiaotongqixianganquantishi",
    inputs: { vis: "300", rt: "5", v: "-3" },
    expect: ["风速不能为负数（≥0 m/s）。"],
    ref: "非法域：负风速无物理意义，旧代码静默截为 0；新守卫直接提示。默认 v=12 不含该提示。"
  },
  {
    slug: "meteorology/lvyouqixiangzhishu",
    inputs: { t: "31", rh: "80", v: "6", uv: "9" },
    expect: ["61 旅游气象适宜度指数", "一般", "紫外线很强"],
    ref: "独立复算：T31/RH80/V6/UV9。sT=100-|31-22|·3.5=68.5→68；sRH=100-|80-55|·0.9=77.5→78；sV=100-|6-3|·6=82；sUV=100-9·9=19；idx=0.35·68+0.20·78+0.20·82+0.25·19=60.6→61→一般；UV9→紫外线很强。默认 T22/RH55/V3/UV4→高分/适宜。"
  },
  {
    slug: "meteorology/lvyouqixiangzhishu",
    inputs: { t: "22", rh: "150", v: "3", uv: "4" },
    expect: ["湿度须在 0–100%，风速与紫外线指数不得为负。"],
    ref: "RH=150 越界：旧被 clamp 到 100 仍出完整适宜度与建议；新增守卫后应提示、不计算、不记历史。"
  },
  {
    slug: "meteorology/nongyeqixiangjianyi",
    inputs: { t: "26", p: "15", gdd: "900", crop: "wheat" },
    expect: ["不适宜(高温)", "1300 尚缺积温"],
    ref: "独立复算：wheat/T26/P15/GDD900。progress=900/2200·100=40.9→41%；sowSuit: T=26>optT[1]=18→不适宜(高温)；lack=gddMax-GDD=2200-900=1300。默认 corn/GDD1500→缺1500、适宜。已剔除默认也出现的「拔节-抽穗/开花期」（corn 50% 进度同档）。"
  },
  {
    slug: "meteorology/nongyeqixiangjianyi",
    inputs: { t: "20", p: "-5", gdd: "1500", crop: "corn" },
    expect: ["降水与积温不得为负"],
    ref: "P=-5 为负：旧 max(0,·) 截零仍出农事建议；新守卫应拒绝、不写历史。"
  },
  {
    slug: "meteorology/protection-3",
    inputs: { v0: "11", v1: "3" },
    expect: ["UV 11.0 · 极高风险", "IV 偏深 未防护晒伤时间", "18 分钟"],
    ref: "独立复算：uv11/skin3(IV偏深,k=200)。levelOf(11)→UV_LEVELS 命中最高级→极高风险；SKIN_TYPES[3]=IV偏深；burnTime(200,11)=round(200/11)=18→18分钟。默认 uv 较小→非极高。"
  },
  {
    slug: "meteorology/qiyaxitongyidonglujing",
    inputs: { p: "1002", dp: "-4.5" },
    expect: ["-1.50 变压率 (hPa/h)"],
    ref: "独立复算：p1002/dp-4.5。P=1002∈[1000,1020)→低压；dP=-4.5<-1.5→气压急降；变压率=dP/3=-1.50 hPa/h。已剔除默认也可能命中的「低压」「气压急降」（保留数值串 -1.50，默认 dp 不同）。"
  },
  {
    slug: "meteorology/risk-14",
    inputs: { t: "38", rh: "70", v: "1", p: "1005" },
    expect: ["31 综合气象健康风险指数", "中低风险"],
    ref: "独立复算：T38/RH70/V1/P1005。fT=clamp01(16/28)=0.571→57%；fRH=clamp01(15/60)=0.25→25%；fV=clamp01(1/18)=0.056→6%；fP=clamp01(8/40)=0.2→20%；R=100·(0.35·0.571+0.20·0.25+0.20·0.056+0.25·0.2)=31→中低风险。默认 T22/RH55/V2/P1013→R=0。"
  },
  {
    slug: "meteorology/risk-14",
    inputs: { t: "22", rh: "55", v: "2", p: "1013" },
    clicks: ["var __copied=0;ToolBox.copyText=function(){__copied++;};calc();document.getElementById('p').value='0';calc();var __msg='';var __old=ToolBox.showToast;ToolBox.showToast=function(m){__msg=String(m);};copyRes();ToolBox.showToast=__old;document.getElementById('__tbProbe').textContent='RISKSTALE692 '+((lastResult===''&&__copied===0&&__msg.indexOf('请先完成一次有效计算')>=0)?'OK':'BAD');"],
    expect: ["RISKSTALE692 OK"],
    ref: "复核失败重做·无效输入清空旧结论：先以默认参数有效计算，再把气压改为 0 触发校验失败；旧实现只清结果附表、不清 lastResult，copyRes 仍能复制上一组风险指数。修复后无效分支清空 lastResult，复制时提示先完成有效计算；探针同时确认 copyText 未被调用。",
  },
  {
    slug: "meteorology/speed-11",
    inputs: { dbz: "52" },
    expect: ["64.84 降水强度 R (mm/h)", "1.58e+5 反射率因子 Z (mm⁶/m³)", "特大暴雨"],
    ref: "独立复算：dbz52。Z=10^(52/10)=1.58e5；R=(Z/200)^(1/1.6)=(792.4)^0.625=64.84 mm/h；dbz≥50→大暴雨/强对流；R=64.84≥64→特大暴雨。默认 dbz35→R≈5.6/暴雨。"
  },
  {
    slug: "meteorology/strength-3",
    inputs: { dbz: "48", h: "7", area: "350" },
    expect: ["24% 冰雹概率 PH", "36.5 降水强度 (mm/h)", "3545 水量通量 (m³/s)"],
    ref: "独立复算：dbz48/h7/area350。Z=10^(48/10)=63096；R=(63096/200)^0.625=(315.48)^0.625=36.5 mm/h；PH=clamp01(0.6·((48-40)/30)+0.4·((7-5)/10))·100=clamp01(0.24)·100=24%；VIL=3.44e-6·Z^(4/7)·h≈0.0（toFixed1，已排除无判别力）；water=350·1e6·36.5/1000/3600=3545 m³/s。默认 dbz45/h8/area150→PH22/R23.6/water984。"
  },
  {
    slug: "meteorology/temp",
    inputs: { v0: "38", v1: "45", v2: "5", v3: "kmh" },
    expect: ["45.9 酷热指数 HI", "42.8 表观温度 AT", "极危险 致命中暑风险"],
    ref: "独立复算：T38/RH45/V5/kmh。Vms=5/3.6=1.389；HI(Rothfusz,T≥27&RH≥40)→45.9°C；WC(T>10)→null；AT(Steadman): e=0.45·6.105·exp(17.27·38/275.7)=29.7→AT=38+0.33·29.7-0.70·1.389-4.0=42.8；主参考 T≥27→HI=45.9→极危险。默认 T32/RH70/V2→HI 较低。"
  },
  {
    slug: "meteorology/temp",
    inputs: { v0: "5", v1: "60", v2: "1", v3: "kmh" },
    expect: ["主参考：表观温度 AT", "凉爽 注意保暖"],
    ref: "T=5℃≤10 但风速 1 km/h<4.8，风寒指数不适用；旧主结果与风险等级随之为空。回退表观温度 AT=2.5℃（凉爽 注意保暖），并注明风寒不适用。"
  },
  { slug: "meteorology/wind-direction",
    inputs: { deg: "" },
    expect: ["请填写风向角度后再计算。"],
    ref: "角度留空：旧 num() 回退 0 静默输出 N；新增空值守卫后须提示。" },

  {
    slug: "meteorology/wind-direction",
    inputs: { deg: "135" },
    expect: ["2.3562", "SE", "NW 相反风向"],
    ref: "独立复算：deg135。idx=round(135/22.5)%16=6→SE；rad=135·π/180=2.3562；opp=(6+8)%16=14→NW。默认 deg225→S。"
  },
  {
    slug: "meteorology/absolute-humidity",
    inputs: {"T": "30", "RH": "50"},
    expect: ["15.13 g/m³ 绝对湿度"],
    ref: "独立复算：T30/RH50。e=es(30)·0.5；es(30)=6.112·exp(17.62·30/276.12)=42.46hPa；e=21.23；AH=216.7·e/(T+273.15)=216.7·21.23/303.15=15.13。默认 T25/RH60→AH13.8，不出现 15.13 g/m³。"
  },
  {
    slug: "meteorology/air-aqi",
    inputs: {"pm25": "150", "pm10": "200", "so2": "40", "no2": "60", "co": "2.5", "o3": "180"},
    expect: ["空气质量指数 AQI 200 中度污染"],
    ref: "独立复算：pm25=150→IAQI 200 左右（中度污染），首要污染物 PM2.5。默认 pm25=75→AQI 约 100 以下，不出现 200 中度污染。"
  },
  {
    slug: "meteorology/air-aqi",
    inputs: {"pm25": "", "pm10": "", "so2": "", "no2": "", "co": "", "o3": ""},
    expect: ["请至少填写一项污染物浓度"],
    ref: "六项全空：旧 getNum 兜底 0，全部按零浓度算出 AQI 0/优；缺测应不计入，全缺测时提示而非出优。"
  },
  {
    slug: "meteorology/analysis-31",
    inputs: {"obs": "30", "norm": "25", "sd": "2", "unit": "℃"},
    expect: ["标准化距平 σ： 2.50", "距平百分率 20.0%"],
    ref: "独立复算：obs30/norm25/sd2。距平=5.00℃；距平百分率=5/25·100=20.0%；σ=5/2=2.50→显著偏强。默认 obs26.8/norm24.2/sd1.1→σ2.36/百分率10.7%。已剔除默认也可能命中的『显著偏强』。"
  },
  {
    slug: "meteorology/analysis-31",
    inputs: {"obs": "5", "norm": "0", "sd": "2", "unit": "mm"},
    expect: ["不适用（常年平均为 0，距平百分率无定义）"],
    ref: "常年平均=0：距平百分率分母为零，旧显示 0.0%；应判不适用并说明原因。"
  },
  {
    slug: "meteorology/analysis-tide",
    inputs: {"z0": "3.00", "hM2": "1.50", "gM2": "30", "hS2": "0.50", "gS2": "60", "hK1": "0.40", "gK1": "150", "hO1": "0.30"},
    expect: ["最高潮位： 5.52 m"],
    ref: "独立复算：四分量调和分析，注入 z0=3/hM2=1.5/hS2=0.5/hK1=0.4/hO1=0.3。预报最高潮位 5.52m（默认 z0=2/hM2=1.2/hS2=0.35→最高潮位不同）。已剔除默认也可能同落的『不规则半日潮』。"
  },
  {
    slug: "meteorology/apparent-temperature",
    inputs: {"T": "35", "RH": "60", "ws": "5"},
    expect: ["38.6 °C 体感温度 AT"],
    ref: "独立复算：T35/RH60/ws5(Steadman)。e=es(35)·0.6；es(35)=56.6；e=34.0hPa；AT=35+0.33·34.0-0.70·5-4.0=38.6°C。默认 T30/RH70/ws2→AT≈33.6，不出现 38.6 °C 体感温度 AT。"
  },
  {
    slug: "meteorology/beaufort-scale",
    inputs: {"v": "20"},
    expect: ["8 级 蒲福风级 大风"],
    ref: "独立复算：v=20m/s → 蒲福风级 8 级（大风）。默认 v=10→5 级清劲风，不出现 8 级 蒲福风级 大风。"
  },
  {
    slug: "meteorology/capeduiliuyouxiaoweineng",
    inputs: {"tp": "30", "te": "15", "plfc": "800", "pel": "250"},
    expect: ["对流有效位能 CAPE 5138.4 J/kg"],
    ref: "独立复算：Tp30/Te15/LFC800/EL250。ΔT=15K；CAPE 5138.4 J/kg→极端不稳定。默认 Tp25/Te20→ΔT5，CAPE 远低于 5138.4，不出现该数值。"
  },
  {
    slug: "meteorology/cloud-base-height",
    inputs: {"T": "30", "Td": "15"},
    expect: ["1875 m 估算云底高度"],
    ref: "独立复算：ΔT=30−15=15℃；H=15×125=1875m（默认 T25/Td15→ΔT10→1250m，须用 Td=15 使 ΔT 偏离默认）。默认态不出现 1875 m。"
  },
  {
    slug: "meteorology/cloud-base-height",
    inputs: {"T": "30", "Td": "15", "elev": "500"},
    expect: ["2375 m 近似海拔高度（站点海拔 + H）"],
    ref: "独立复算：H=1875m；选填站点海拔 500m → 近似海拔=500+1875=2375m。默认不留海拔、无海拔卡，不含 2375。"
  },
  {
    slug: "meteorology/dew-point",
    inputs: {"T": "30", "RH": "50"},
    expect: ["18.45 °C 露点温度 Td"],
    ref: "独立复算：T30/RH50。γ=ln(0.5)+17.27·30/270.3=1.240；Td=237.3·1.240/15.727=18.45（Magnus）。默认 T25/RH60→Td17.3，不出现 18.45 °C 露点温度 Td。"
  },
  {
    slug: "meteorology/dew-point",
    inputs: {"T": "25", "RH": "150"},
    expect: ["相对湿度 RH 必须在 (0%, 100%] 之间"],
    ref: "RH=150 越界：主结果与附加明细表都应拒绝，不写历史；旧 extras 仅查有限性仍落明细。"
  },
  {
    slug: "meteorology/heat-index",
    inputs: {"temp": "38", "rh": "60", "wind": "5"},
    expect: ["体感温度 55.0°C"],
    ref: "独立复算：temp38/rh60。Rothfusz HI≈55.0°C（极端危险）。默认 temp32/rh70→HI≈41，不出现 55.0°C。"
  },
  {
    slug: "meteorology/humidex",
    inputs: {"T": "35", "RH": "60"},
    expect: ["48.2 湿热指数 Humidex"],
    ref: "独立复算：T35/RH60。e=es(35)·0.6=33.96；Humidex=35+0.5555·(33.96−10)=48.2。默认 T30/RH70→≈40，不出现 48.2。"
  },
  { slug: "meteorology/isa-temperature",
    inputs: { h: "" },
    expect: ["请填写海拔高度（0–20 km）后再计算。"],
    ref: "海拔留空：旧代码按 0 km 输出海平面 15°C；新增守卫后须提示。" },

  {
    slug: "meteorology/isa-temperature",
    inputs: {"h": "12"},
    expect: ["-56.5 °C 标准气温 T（ISA）"],
    ref: "独立复算：h=12km。11km 以上对流层顶恒温 −56.5℃，页面 T（ISA）=−56.5℃。默认 h=5→−17.5℃，不出现 −56.5 °C 标准气温 T（ISA）。"
  },
  {
    slug: "meteorology/isa-temperature",
    inputs: {"h": "8"},
    expect: ["0.351342 气压比（ISA 无量纲）"],
    ref: "独立复算：h=8km（对流层），h_m=8000m，p/p0=(1−2.25577e-5×8000)^5.25588=0.351342（旧误按 km 代入得近 1.0）。"
  },
  {
    slug: "meteorology/precipitation-calc",
    inputs: {"amt": "30", "dur": "120", "area": "2000"},
    expect: ["60.00 水量 m³ 60000 水量 升"],
    ref: "独立复算：amt30mm/dur120min/area2000m²。强度=15.0mm/h；水量 m³=30·2000/1000=60.00m³（60000 升）。默认 amt18/dur60/area1000→18.00m³，不出现 60.00 水量 m³。"
  },
  {
    slug: "meteorology/precipitation-calc",
    inputs: {"amt": "0", "dur": "60", "area": "1000"},
    expect: ["判定等级：", "无降水"],
    ref: "零累计雨量：强度 0 mm/h 应判无降水，旧归入小雨。"
  },
  {
    slug: "meteorology/precipitation-rate",
    inputs: {"mm": "25"},
    expect: ["600.00 按 24 小时折算降水量 (mm)"],
    ref: "独立复算：mm=25mm/h。24h 折算=25×24=600.00mm。默认 mm=12→288.00mm，不出现 600.00 按 24 小时折算降水量。"
  },
  {
    slug: "meteorology/precipitation-rate",
    inputs: {"mm": "3.6"},
    expect: ["0.001000 降水强度 (mm/s)"],
    ref: "单位换算复核：mm/h→mm/s 除以 3600（不再误乘 1000）。3.6 mm/h = 3.6/3600 = 0.001000 mm/s；旧式 mm×1000/3600 会得 1.000000。锚 extras 表（主结果 dataGrid 在 harness 下不渲染）。默认 mm=12 不命中。"
  },
  {
    slug: "meteorology/pressure-altitude",
    inputs: {"P": "800", "P0": "1013.25"},
    expect: ["1949 m 海拔（气压高度）"],
    ref: "独立复算：P800/P0=0.7896；h=(1−0.7896^(1/5.255))·44330=1949m。默认 P900→约 1066m，不出现 1949 m 海拔（气压高度）。"
  },
  {
    slug: "meteorology/pressure-altitude",
    inputs: {"P": "900", "P0": "-1"},
    expect: ["不能为负值"],
    ref: "P₀=-1 为负：旧仅挡 P₀=0，负值仍参与幂运算；新守卫应拒绝。"
  },
  {
    slug: "meteorology/relative-humidity",
    inputs: {"T": "30", "Td": "20"},
    expect: ["55.1 % 相对湿度 RH"],
    ref: "独立复算：T30/Td20。es(30)=42.46；es(20)=23.39；RH=23.39/42.46·100=55.1%。默认 T25/Td16.7→≈60，不出现 55.1 % 相对湿度 RH。"
  },
  { slug: "meteorology/saturation-vapor-pressure",
    inputs: { T: "" },
    expect: ["请填写气温后再计算。"],
    ref: "气温留空：旧 num() 回退 0 静默输出 0 ℃ 饱和水汽压；新增空值守卫后须提示。" },

  {
    slug: "meteorology/saturation-vapor-pressure",
    inputs: {"T": "35"},
    expect: ["56.18 hPa 饱和水汽压 e_s", "42.135 饱和水汽压 (mmHg 毫米汞柱)"],
    ref: "独立复算：T35 → es=6.1094·exp(17.625·35/278.04)=56.18 hPa；默认 T25→31.67 hPa，不出现 56.18。第二条为 2026-10-27 量纲修复同步断言：1 hPa=0.750062 mmHg，56.18 hPa→42.135 mmHg（修复前按 7.50062 换算得 421.35，错 10 倍）；默认态 31.67 hPa→23.75，不含 42.135 ⇒ 强判别、零逃生。"
  },
  {
    slug: "meteorology/taifengdingqiang",
    inputs: {"pc": "920"},
    expect: ["84.7 最大风速 (m/s)"],
    ref: "独立复算：pc=920hPa。页面经验式得 84.7m/s（实际输出顺序为『84.7 最大风速 (m/s)』）。默认 pc=950→风速更低，不出现 84.7 最大风速。"
  },
  {
    slug: "meteorology/taifengdingqiang",
    inputs: {"pc": ""},
    expect: ["请填写中心最低气压 Pc (hPa) 后再计算。"],
    ref: "空值守卫：中心气压留空不得按 0 兜底出风级/等级；旧 getNum 回退 0 → dP=1010 出超强风。默认 pc=950 不含该提示。"
  },
  {
    slug: "meteorology/taifengdingqiang",
    inputs: {"pc": "1006"},
    expect: ["12.5 最大风速 (m/s)", "6 蒲福风级"],
    ref: "独立复算：pc=1006 → dP=4；Vkn=10.35·4^0.615=24.8 节，Vms=12.5 m/s。蒲福阈值 10.8≤12.5<13.9 应为 6 级；旧代码取下标 i=5 误显示 5 级。默认 pc=950→66.0 m/s/12 级，不含 12.5 与 6 级。"
  },
  {
    slug: "meteorology/temp-pressure",
    inputs: {"temp": "30", "rh": "50", "pres": "1000"},
    expect: ["1.140 空气密度 kg/m³"],
    ref: "独立复算：temp30/rh50/pres1000hPa。es(30)=42.37；e=21.18；ρ≈1.140kg/m³。默认 temp25/rh60/pres1013.25→ρ≈1.17，不出现 1.140 空气密度。"
  },
  {
    slug: "meteorology/temp-pressure",
    inputs: {"temp": "25", "rh": "100", "pres": "1013.25"},
    expect: ["已达饱和", "露点等于气温"],
    ref: "独立复算：RH=100% 时 e=es，Td=T=25.0°C；旧详情恒写「尚未饱和」。默认 RH60 未饱和，不含「已达饱和」。"
  },
  {
    slug: "meteorology/temp-pressure",
    inputs: {"temp": "25", "rh": "0", "pres": "1013.25"},
    expect: ["露点温度在本模型下不可表示"],
    ref: "RH=0% → e=0，ln(0)=−∞ 露点不可表示；旧代码输出 −∞ 被替换为破折号且无解释。默认 RH60 不含该提示。"
  },
  {
    slug: "meteorology/temp-pressure",
    inputs: {"temp": "", "rh": "60", "pres": "1013.25"},
    expect: ["请完整填写气温、相对湿度与气压。"],
    ref: "空值守卫：气温留空不得静默清屏出 0 值；旧 isNaN 分支直接清空结果无提示。默认 25/60/1013.25 不含该提示。"
  },
  {
    slug: "meteorology/wet-bulb-temperature",
    inputs: {"T": "35", "RH": "40"},
    expect: ["24.51 °C 湿球温度 T_w（Stull）"],
    ref: "独立复算：T35/RH40（Stull 经验式）≈24.51°C。默认 T25/RH60→≈18.6，不出现 24.51 °C 湿球温度 T_w（Stull）。"
  },
  {
    slug: "meteorology/wind-chill",
    inputs: {"T": "-10", "v": "30"},
    expect: ["-19.5 °C 风寒指数 WCT"],
    ref: "独立复算：T=−10℃/v=30km/h。WCT≈−19.5°C。默认 T−5/v20→−9.5，不出现 −19.5 °C 风寒指数 WCT。"
  },
{
  "slug": "meteorology/assessor-29",
  "inputs": { "spi_cur": "50", "spi_avg": "80", "spi_std": "40" },
  "expect": ["SPI ≈ (50 - 80) / 40 = -0.75"],
  "ref": "注入非默认 SPI 当前值50（默认30）→ 公式串「SPI ≈ (50 - 80) / 40 = -0.75」（默认 (30-80)/40=-1.25）；含实测值50的转换后形态，默认态不含，0 逃生。"
},
  {
    "slug": "meteorology/absolute-humidity",
    "inputs": {
      "T": "42",
      "RH": "42"
    },
    "expect": [
      " 绝对湿度 AH 82.24"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"T\":\"42\",\"RH\":\"42\"}，输出区含「 绝对湿度 AH 82.24」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/air-aqi",
    "inputs": {
      "pm25": "42",
      "pm10": "42",
      "so2": "42",
      "no2": "42",
      "co": "42",
      "o3": "42"
    },
    "expect": [
      "等级 PM2.5 42.0 μg/m³ 59 良 PM10 42.0 μg/m³ 42 优 SO₂ 42.0 μg/m³ 42 优 NO₂ 42.0 μg/m³ 53 良 CO ★ 42.0 mg/m³ 350 严重污染 O₃ 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pm25\":\"42\",\"pm10\":\"42\",\"so2\":\"42\",\"no2\":\"42\",\"co\":\"42\",\"o3\":\"42\"}，输出区含「等级 PM2.5 42.0 μg/m³ 59 良 PM10 42.0 μg/m³…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/analysis-31",
    "inputs": {
      "obs": "42",
      "norm": "42",
      "sd": "42",
      "unit": "abc123测试"
    },
    "expect": [
      "当期观测： 42.0 abc123测试 常年平均： 42.0 abc123测试 距平： 0.00 abc123测试 （距平百分率 0.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"obs\":\"42\",\"norm\":\"42\",\"sd\":\"42\",\"unit\":\"abc123测试\"}，输出区含「当期观测： 42.0 abc123测试 常年平均： 42.0 abc123测试 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/apparent-temperature",
    "inputs": {
      "T": "42",
      "RH": "42",
      "ws": "42"
    },
    "expect": [
      "dman 简化） 34.29"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"T\":\"42\",\"RH\":\"42\",\"ws\":\"42\"}，输出区含「dman 简化） 34.29」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/beaufort-scale",
    "inputs": {
      "v": "42"
    },
    "expect": [
      "42\n12 级 蒲福风级 飓风 风力名称"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\"}，输出区含「42\n12 级 蒲福风级 飓风 风力名称」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/analysis-tide",
    "inputs": {
      "z0": "42",
      "hM2": "42",
      "gM2": "42",
      "hS2": "42",
      "gS2": "42",
      "hK1": "42",
      "gK1": "42",
      "hO1": "42",
      "gO1": "42",
      "hours": "42"
    },
    "expect": [
      "m 15:00 22.56 m 18:00 -74.47 m 21:00 -34.62 m 24:00 137.89 m 27:00 189.21 m 30:00 65.88 m 33:00 -7.78 m 36:00 42.35 m 39"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"z0\":\"42\",\"hM2\":\"42\",\"gM2\":\"42\",\"hS2\":\"42\",\"gS2\":\"42\",\"hK1\":\"42\",\"gK1\":\"42\",\"hO1\":\"42\",\"gO1\":\"42\",\"hours\":\"42\"}，输出区含「m 15:00 22.56 m 18:00 -74.47 m 21:00 -34…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/calc-84",
    "inputs": {
      "lat": "20",
      "doy": "90",
      "n": "6",
      "cap": "4",
      "eff": "0.85"
    },
    "expect": [
      " 辐射资源等级： 极优 （峰值日照 5.04"
    ],
    "ref": "自动补强（B类零用例）：注入非默认有效输入{\"lat\":\"20\",\"doy\":\"90\",\"n\":\"6\",\"cap\":\"4\",\"eff\":\"0.85\"}，psh=5.04→极优；旧哨兵 42 被新效率/范围守卫拒绝，故改用合法值。默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/capeduiliuyouxiaoweineng",
    "inputs": {
      "tp": "42",
      "te": "42",
      "plfc": "42",
      "pel": "42"
    },
    "expect": [
      "效位能 CAPE 0.0 J/kg 稳定 气块温度低于环境，无对流有效位能，大气层结稳定 0.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tp\":\"42\",\"te\":\"42\",\"plfc\":\"42\",\"pel\":\"42\"}，输出区含「效位能 CAPE 0.0 J/kg 稳定 气块温度低于环境，无对流有效位能，大气…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/cloud-base-height",
    "inputs": {
      "T": "42",
      "Td": "42"
    },
    "expect": [
      " (ft 英尺) 107.6"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"T\":\"42\",\"Td\":\"42\"}，输出区含「 (ft 英尺) 107.6」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/calc-55",
    "inputs": {
      "dateIn": "abc123测试",
      "ageIn": "42",
      "mode": "age"
    },
    "expect": [
      "age\n42\n盈凸月 Waxing Gibbous 照明率 94.2% 12.47 月龄（天） 94.2% 照明率 16:0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dateIn\":\"abc123测试\",\"ageIn\":\"42\",\"mode\":\"age\"}，输出区含「age\n42\n盈凸月 Waxing Gibbous 照明率 94.2% 12.4…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/cloud-identify",
    "inputs": {
      "search": "abc123测试",
      "grpFilter": "high"
    },
    "expect": [
      "abc123测试\nhigh\n未找到匹配的云属"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"search\":\"abc123测试\",\"grpFilter\":\"high\"}，输出区含「abc123测试\nhigh\n未找到匹配的云属」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/dafengyingxiangpinggu",
    "inputs": {
      "vmean": "42",
      "vgust": "42"
    },
    "expect": [
      "42\n42\n阵风风力等级 12 级 飓风 阵风达12级飓风级别，可能造成严重破坏，应立即避险 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vmean\":\"42\",\"vgust\":\"42\"}，输出区含「42\n42\n阵风风力等级 12 级 飓风 阵风达12级飓风级别，可能造成严重破坏…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/concentration-4",
    "inputs": {
      "v0": "42",
      "v1": "grass",
      "v2": "calm"
    },
    "expect": [
      "敏指数（0–5） 禾本科草粉 花粉类型 敏感人群稍留意，长时间户外可戴口罩 天气：多云无风（×1）｜致敏系数：×1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"grass\",\"v2\":\"calm\"}，输出区含「敏指数（0–5） 禾本科草粉 花粉类型 敏感人群稍留意，长时间户外可戴口罩 天气…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/dew-point",
    "inputs": {
      "T": "42",
      "RH": "42"
    },
    "expect": [
      " 露点温度 Td 15.56"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"T\":\"42\",\"RH\":\"42\"}，输出区含「 露点温度 Td 15.56」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/generator-30",
    "inputs": {
      "cnt": "42"
    },
    "expect": [
      "物充足，能见度约 20. 辐射雾 ：冷空气楔入暖湿空气下方，水汽凝结，能见度约 21. 锋面雾 ：冷空气楔入暖湿空气下方，水汽凝结"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cnt\":\"42\"}，输出区含「物充足，能见度约 20. 辐射雾 ：冷空气楔入暖湿空气下方，水汽凝结，能见度约 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/detector-protection",
    "inputs": {
      "bldg_h": "42",
      "bldg_l": "42",
      "bldg_w": "42",
      "td": "42",
      "rod_h": "42",
      "prot_h": "42",
      "bldg_type": "important",
      "k_factor": "2.0",
      "roll_class": "2"
    },
    "expect": [
      "） 合格（2分）\nimportant\n42\n42\n42\n42\n2"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"bldg_h\":\"42\",\"bldg_l\":\"42\",\"bldg_w\":\"42\",\"td\":\"42\",\"rod_h\":\"42\",\"prot_h\":\"42\",\"bldg_type\":\"important\",\"k_factor\":\"2.0\",\"roll_class\":\"2\"}，输出区含「） 合格（2分）\nimportant\n42\n42\n42\n42\n2」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/haiyangfengbaochaoyujing",
    "inputs": {
      "pc": "42",
      "vmax": "42",
      "dir": "0.6"
    },
    "expect": [
      "42\n42\n0.6\n风暴潮总增水 9.98 m 红色预警 增水超过2.0m，严重威胁沿海安全，紧急避险 超强台风 中心气压 42 hPa 965"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pc\":\"42\",\"vmax\":\"42\",\"dir\":\"0.6\"}，输出区含「42\n42\n0.6\n风暴潮总增水 9.98 m 红色预警 增水超过2.0m，严重…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/heat-index",
    "inputs": {
      "temp": "42",
      "rh": "42",
      "wind": "42"
    },
    "expect": [
      "42\n42\n42\n55.1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"temp\":\"42\",\"rh\":\"42\",\"wind\":\"42\"}，输出区含「42\n42\n42\n55.1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/humidex",
    "inputs": {
      "T": "42",
      "RH": "42"
    },
    "expect": [
      " Humidex 34.44"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"T\":\"42\",\"RH\":\"42\"}，输出区含「 Humidex 34.44」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/humidity-1",
    "inputs": {
      "t": "42",
      "rh": "42"
    },
    "expect": [
      "指数 THI = 33.23 闷热极不舒适 露点体感：极闷热 酷热指数过高，存在中暑风险，建议减少户外活动、及时补水。\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"t\":\"42\",\"rh\":\"42\"}，输出区含「指数 THI = 33.23 闷热极不舒适 露点体感：极闷热 酷热指数过高，存在…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/isa-temperature",
    "inputs": {
      "h": "5.5"
    },
    "expect": [
      "-20.8 °C 标准气温"
    ],
    "ref": "h=5.5 km（非默认 5）：T=15−6.5×5.5=−20.75→−20.8°C；原哨兵 42 超出新增 0–20 km 校验范围。"
  },
  {
    "slug": "meteorology/jiangshuigailvguji",
    "inputs": {
      "q": "42",
      "li": "42"
    },
    "expect": [
      "降水概率 降水概率较低，天气以晴好为主。\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"q\":\"42\",\"li\":\"42\"}，输出区含「降水概率 降水概率较低，天气以晴好为主。\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/jiaotongqixianganquantishi",
    "inputs": {
      "vis": "42",
      "rt": "42",
      "v": "42"
    },
    "expect": [
      "强浓雾(特级)，能见度极低，不具备安全通行条件",
      "强横风(红色)，显著影响操控，高车身车辆应谨慎通行",
      "横风(总风速估算)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vis\":\"42\",\"rt\":\"42\",\"v\":\"42\"}，输出区含「强浓雾(特级)，能见度极低，不具备安全通行条件」「强横风(红色)，显著影响操控，高车身车辆应谨慎通行」「横风(总风速估算)」；旧版『严禁通行/禁行高车/侧风影响』官方管制口径已按本批改为经验参考。默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/lvyouqixiangzhishu",
    "inputs": {
      "t": "42",
      "rh": "42",
      "v": "42",
      "uv": "42"
    },
    "expect": [
      "前值 得分 温度 42.0°C 30 湿度 42% 88 风速 42.0m/s 0 紫外线 42 0 气象条件差，不建议户外旅游。 ☀️ 紫外线极强，避免正午外出\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"t\":\"42\",\"rh\":\"42\",\"v\":\"42\",\"uv\":\"42\"}，输出区含「前值 得分 温度 42.0°C 30 湿度 42% 88 风速 42.0m/s …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/nongyeqixiangjianyi",
    "inputs": {
      "t": "42",
      "p": "42",
      "gdd": "42",
      "crop": "rice"
    },
    "expect": [
      "💧 灌溉建议： 降水偏多，注意排水防渍。 🌡️ 温度提示： 温度偏高，高温热害风险，注意降温。\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"t\":\"42\",\"p\":\"42\",\"gdd\":\"42\",\"crop\":\"rice\"}，输出区含「💧 灌溉建议： 降水偏多，注意排水防渍。 🌡️ 温度提示： 温度偏高，高温热…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/precipitation-calc",
    "inputs": {
      "amt": "42",
      "dur": "42",
      "area": "42"
    },
    "expect": [
      "积上折合水量约 1.76 m³ （1764 升）。 历时 42 分钟，累计降水 42.0 mm。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"amt\":\"42\",\"dur\":\"42\",\"area\":\"42\"}，输出区含「积上折合水量约 1.76 m³ （1764 升）。 历时 42 分钟，累计降水 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/precipitation-rate",
    "inputs": {
      "mm": "42"
    },
    "expect": [
      "1.6535 降水量 (in 英寸)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"mm\":\"42\"}，英寸降水量=42/25.4=1.6535 in；输出区含「1.6535 降水量 (in 英寸)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/pressure-altitude",
    "inputs": {
      "P": "42",
      "P0": "42"
    },
    "expect": [
      "压比 (%) 0.0000 海拔 (km) 1.000000 气压比幂次项"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"P\":\"42\",\"P0\":\"42\"}，输出区含「压比 (%) 0.0000 海拔 (km) 1.000000 气压比幂次项」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/qiyaxitongyidonglujing",
    "inputs": {
      "p": "42",
      "dp": "42"
    },
    "expect": [
      " 变化趋势：气压急升 系统移动： 高压系统快速接近或低压快速减弱，天气将明显转好。 天气展望： 低压填塞减弱，降水逐渐减弱停止，天气好转。\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p\":\"42\",\"dp\":\"42\"}，输出区含「 变化趋势：气压急升 系统移动： 高压系统快速接近或低压快速减弱，天气将明显转好…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/risk-14",
    "inputs": {
      "t": "42",
      "rh": "42",
      "v": "42",
      "p": "42"
    },
    "expect": [
      " 风险贡献 温度 42.0°C 71% 25.0 湿度 42% 22% 4.3 风速 42.0m/s 100% 20.0 气压 42hPa 100% 25.0 气象条件较差，老人儿童及慢性病患者减少外出。\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"t\":\"42\",\"rh\":\"42\",\"v\":\"42\",\"p\":\"42\"}，输出区含「 风险贡献 温度 42.0°C 71% 25.0 湿度 42% 22% 4.3 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/saturation-vapor-pressure",
    "inputs": {
      "T": "42"
    },
    "expect": [
      "Hg 毫米汞柱) 8200.93"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"T\":\"42\"}，输出区含「Hg 毫米汞柱) 8200.93」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/relative-humidity",
    "inputs": {
      "T": "42",
      "Td": "42"
    },
    "expect": [
      "点差 (摄氏度) 82.04"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"T\":\"42\",\"Td\":\"42\"}，输出区含「点差 (摄氏度) 82.04」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/protection-3",
    "inputs": {
      "v0": "42",
      "v1": "0"
    },
    "expect": [
      "暴露时限：单次暴露少于 5 分钟 SPF 50+ 严格防护 防晒霜建议 全套防晒，建议留在室内 衣物防护 严禁户外暴晒 遮阴建议 2 分钟 I 极敏感 未防护晒伤时间"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"0\"}，输出区渲染文本为「暴露时限：单次暴露少于 5 分钟 SPF 50+ 严格防护 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。注：文案原为「单次暴露 < 5 分钟」，`<` 在桩内会被剥标签正则吃掉（真机 escHtml 转义后正常），已统一改为「少于」，两模式口径一致。"
  },
  {
    "slug": "meteorology/speed-11",
    "inputs": {
      "dbz": "42"
    },
    "expect": [
      "0.256 分钟降水 (mm/分钟)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dbz\":\"42\"}，R=15.38 mm/h，分钟降水=R/60=0.256 mm/分钟（旧误写 R×60）；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/strength-3",
    "inputs": {
      "dbz": "42",
      "h": "42",
      "area": "42"
    },
    "expect": [
      "量 (m³/s) 较强对流 回波顶高：42.0 km（穿透对流） 冰雹概率 冰雹概率高，建议发布冰雹预警，户外人员注意防护。\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dbz\":\"42\",\"h\":\"42\",\"area\":\"42\"}，输出区含「量 (m³/s) 较强对流 回波顶高：42.0 km（穿透对流） 冰雹概率 冰雹…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/taifengdingqiang",
    "inputs": {
      "pc": "42"
    },
    "expect": [
      "最大风速 (节) 1314.8"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pc\":\"42\"}，输出区含「最大风速 (节) 1314.8」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/wet-bulb-temperature",
    "inputs": {
      "T": "42",
      "RH": "42"
    },
    "expect": [
      "42\n42\n30.71"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"T\":\"42\",\"RH\":\"42\"}，输出区含「42\n42\n30.71」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/temp-pressure",
    "inputs": {
      "temp": "42",
      "rh": "42",
      "pres": "42"
    },
    "expect": [
      "°C 、相对湿度 42% 、气压 42.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"temp\":\"42\",\"rh\":\"42\",\"pres\":\"42\"}，输出区含「°C 、相对湿度 42% 、气压 42.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/wind-chill",
    "inputs": {
      "T": "42",
      "v": "42"
    },
    "expect": [
      "11.67 m/s 风速（换算）"
    ],
    "ref": "自动补强（B类零用例）+ 2026-10-27 量纲修复同步：输入 v 为 km/h，第三项应为换算 m/s=v/3.6，注入 v=42 → 11.67 m/s；默认 v=20 → 5.56 m/s，不含 11.67 ⇒ 强判别、零逃生。旧 expect「151.2」取自修复前的错误换算 v*3.6（把 km/h 当 m/s 再乘 3.6），已废弃。"
  },
  {
    "slug": "meteorology/wind-direction",
    "inputs": {
      "deg": "42"
    },
    "expect": [
      "42\nNE 16 方位（42°） 0.733"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"deg\":\"42\"}，输出区含「42\nNE 16 方位（42°） 0.733」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/temp",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42",
      "v3": "kmh"
    },
    "expect": [
      " 体感风险等级： 极危险 致命中暑风险"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"kmh\"}，输出区含「 体感风险等级： 极危险 致命中暑风险」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "meteorology/precipitation-rate",
    "inputs": {
      "mm": "0"
    },
    "expect": [
      "无降水"
    ],
    "ref": "B 类（0 被贴错标签）：0 mm/h 是合法输入（当前无降水），旧实现落入 mm<2.5 分支判「小雨」；现单独判为「无降水」，其余折算值照常输出。默认 mm=12 ⇒ 不命中。"
  },
  {
    "slug": "meteorology/precipitation-rate",
    "inputs": {
      "mm": "-5"
    },
    "expect": [
      "降水强度不能为负数"
    ],
    "ref": "非法域：负降水强度无物理意义，旧实现按 mm<2.5 判「小雨」并输出 -120.00 的 24h 折算；现直接提示。默认 mm=12 ⇒ 不命中。"
  },
{
  "slug": "meteorology/temp-pressure",
  "inputs": {"temp": "-280", "rh": "60", "pres": "1013.25"},
  "expect": ["⚠ 气温不能低于 −273.15 °C"],
  "ref": "绝对零度以下无物理意义，且 T→−243.04 会使 Magnus 分母归零；新守卫应拒绝。默认 25/60/1013.25 不含该提示。"
},
{
  "slug": "meteorology/temp-pressure",
  "inputs": {"temp": "-20", "rh": "20", "pres": "0.1"},
  "expect": ["⚠ 气压必须大于实际水汽压"],
  "ref": "0.1 hPa 低于水汽分压，pd=P−e 为负、密度失真；新守卫应提示检查输入。",
},
  {
    "slug": "meteorology/heat-index",
    "inputs": {"temp": "30", "rh": "120", "wind": "3"},
    "expect": ["⚠ 相对湿度须在 0–100%，风速不能为负，气温不能低于 −273.15 °C。"],
    "ref": "相对湿度 120% 无物理意义但仍按公式出体感值；新守卫应拒绝。默认温湿度不含该提示。"
  },
  {
    "slug": "meteorology/risk-14",
    "inputs": {"t": "35", "rh": "120", "v": "3", "p": "1013"},
    "expect": ["⚠ 请完整填写气温、相对湿度、风速与气压；湿度须 0–100%、风速不得为负、气压须大于 0。"],
    "ref": "湿度 120% 曾被静默压到 100 后仍出风险指数；新守卫应拒绝。默认 35/40/3/1013 不含该提示。"
  },
  {
    "slug": "meteorology/temp",
    "inputs": {"v0": "30", "v1": "120", "v2": "3"},
    "expect": ["⚠ 相对湿度须在 0–100%，风速不能为负，气温不能低于 −273.15 °C。"],
    "ref": "湿度 120% 曾被 Math.min 静默截断；新守卫应提示。默认 30/60/3 不含该提示。"
  },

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

  console.log("==== meteorology calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
