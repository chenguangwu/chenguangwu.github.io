#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "telecom/ap-coverage",
  "inputs": {
    "ptx": "30",
    "gt": "3",
    "freq": "2412",
    "prmin": "-82",
    "gr": "2",
    "extraLoss": "10",
    "fadeMargin": "8"
  },
  "expect": [
    "0.88231"
  ],
  "ref": "auto-restore"
},
{
  "slug": "telecom/ap-coverage",
  "inputs": { "ptx": "20", "gt": "3", "freq": "5200", "prmin": "-82", "gr": "2", "extraLoss": "10", "fadeMargin": "8", "env": "2" },
  "expect": [ "室内密集(隔墙多) / 5GHz 及以上", "保守布点半径" ],
  "ref": "5GHz+室内密集：良好阈值 12×0.6=7.2m、一般 5×0.6=3m；结果必须显示环境/频段分档与 70% 保守半径，旧版固定 50/15/3m 且无频段折算。"
},
{
  "slug": "telecom/bandwidth-calculator",
  "inputs": {
    "bandwidth": "100",
    "fileSize": "7.7",
    "efficiency": "85"
  },
  "expect": [ "7884.8 文件大小" ],
  "ref": "auto-restore（7.7 GiB = 7884.8 MiB；输出卡标签改为 MiB）"
},
{
  "slug": "telecom/bandwidth-calculator",
  "clicks": [
    "document.getElementById('sizeUnit').value='1024'; document.getElementById('fileSize').value='2048'; document.getElementById('bandwidth').value='4'; document.getElementById('efficiency').value='100'; calc();"
  ],
  "expect": [
    "2048 KiB = 2097152 B = 2.10 MB（十进制 10⁶） = 2.00 MiB（二进制 2²⁰）"
  ],
  "ref": "单位双口径：sizeUnit 的 value 统一为每单位字节数（KiB=1024），2048 KiB=2,097,152 B=2.10 MB=2.00 MiB；同时校验十进制与二进制两条换算，旧实现把 KiB 当 MB、把 MB/GB 当 1024 倍。"
},
{
  "slug": "telecom/bandwidth-calculator",
  "clicks": [
    "document.getElementById('result').textContent='T '+fmtTime(119.6);"
  ],
  "expect": [ "T 2 分 0 秒" ],
  "ref": "时间进位回归：119.6 秒旧实现 Math.floor(119.6/60)=1 + Math.round(59.6)=60 ⇒「1 分 60 秒」；新实现先四舍五入总秒再拆分 ⇒ 120 秒=2 分 0 秒。与默认 4.7 GiB/100Mbps 大耗时零交集。"
},
{
  "slug": "telecom/bandwidth-calculator",
  "clicks": [
    "document.getElementById('sizeUnit').value='1000000000'; document.getElementById('fileSize').value='1'; document.getElementById('bandwidth').value='100'; document.getElementById('efficiency').value='100'; calc();"
  ],
  "expect": [ "1 GB = 1000000000 B = 1000.00 MB（十进制 10⁶） = 953.67 MiB（二进制 2²⁰）" ],
  "ref": "十进制 GB 与二进制 GiB 区分：1 GB=10⁹ B=1000 MB=953.67 MiB，旧实现 sizeUnit=1024 把 GB 当 1024 MB。"
},
{
  "slug": "telecom/ber-snr",
  "inputs": {
    "ber": "1e-5",
    "mod": "qam64"
  },
  "expect": [
    "17.79"
  ],
  "ref": "auto-restore"
},
{
  "slug": "telecom/ber-snr",
  "inputs": { "ber": "1e-5", "mod": "qam64" },
  "expect": [ "高 SNR 近似式", "Gray 映射" ],
  "ref": "QAM 页面必须标注高 SNR 近似、Gray 映射与矩形星座假设；默认 qam64 BER=1e-5 反解 17.79 dB 同时带口径说明。"
},
{
  clicks: ["calc()"],
  "slug": "telecom/convert-24",
  "inputs": {
    "snr": "5"
  },
  "expect": [
    "误码率 BER ≈ 5.954e-3"
  ],
  "ref": "去默认化：SNR=5dB ⇒ Eb/N0=10^0.5=3.162，BER=0.5·erfc(√3.162)=5.954e-3。默认态 snr=10 ⇒ 3.876e-6，不命中。"
},
{
  clicks: ["calc()"],
  "slug": "telecom/convert-24",
  "inputs": {
    "snr": "15"
  },
  "expect": [
    "误码率 BER ≈ 9.216e-16"
  ],
  "ref": "去默认化：SNR=15dB ⇒ Eb/N0=10^1.5=31.62，BER=0.5·erfc(√31.62)=9.216e-16。默认态不命中。"
},
{
  clicks: ["calc()"],
  "slug": "telecom/convert-24",
  "inputs": {
    "snr": "20"
  },
  "expect": [
    "误码率 BER ≈ 1.090e-45"
  ],
  "ref": "去默认化：SNR=20dB ⇒ Eb/N0=100，BER=0.5·erfc(10)=1.090e-45。默认态不命中。"
},
{
  "slug": "telecom/estimate-9",
  "inputs": {
    "freq": "3600",
    "dist": "1",
    "ptx": "20",
    "gt": "2",
    "gr": "2"
  },
  "expect": [ "103.57 路径损耗" ],
  "ref": "auto-restore"
},
{
  "slug": "telecom/path-loss",
  "inputs": {
    "freq": "3600",
    "dist": "1",
    "ptx": "20",
    "gt": "2",
    "gr": "2"
  },
  "expect": [ "11.1 pW" ],
  "ref": "接收功率按自动单位显示：Pr=20+2+2−(20log10 3600+32.44)=−79.57 dBm ⇒ 1.10e−11 W = 11.1 pW（旧实现 mW 定点 4 位只剩 0.0000）。默认态（2400 MHz）为 24.9 pW，不命中。"
},
{
  "slug": "telecom/estimate-9",
  "inputs": { "freq": "2400", "dist": "2", "ptx": "20", "gt": "2", "gr": "2", "rxThr": "-90" },
  "expect": [ "7.94", "满足门限" ],
  "ref": "根4卡28：FSPL=100.04 dB，Pr=−76.04 dBm；门限 −90 dBm 时链路余量 7.94 dB ≥0，判定满足门限（旧固定 −50/−65/−75 分级不再使用）。"
},
{
  "slug": "telecom/estimate-9",
  "inputs": { "freq": "2400", "dist": "1", "ptx": "20", "gt": "2", "gr": "2", "rxThr": "-70" },
  "expect": [ "-6.04", "低于门限" ],
  "ref": "根4卡28：门限 −70 dBm 时余量 −6.04 dB <0，判定低于门限；余量符号与 Pr−门限 一致。"
},
{
  "slug": "telecom/estimate-9",
  "inputs": { "freq": "2400", "dist": "2", "ptx": "20", "gt": "2", "gr": "2" },
  "expect": [ "未填写接收门限" ],
  "ref": "根4卡28：未填门限不得给极好/良好/一般/较弱等通用分级，只展示接收功率与适用条件说明。"
},
{
  "slug": "telecom/path-loss",
  "inputs": { "freq": "2400", "dist": "2", "ptx": "20", "gt": "2", "gr": "2", "rxThr": "-90" },
  "expect": [ "7.94", "满足门限" ],
  "ref": "根4卡28：Pr=−76.04 dBm，相对 −90 dBm 门限余量 7.94 dB；旧 −90/−100/−105 固定分级与 WiFi −96 dBm 解调参考已移除。"
},
{
  "slug": "telecom/path-loss",
  "inputs": { "freq": "2400", "dist": "2", "ptx": "20", "gt": "2", "gr": "2" },
  "expect": [ "未填写接收门限" ],
  "ref": "根4卡28：未填门限不做通用信号分级，结论不含 WiFi −96 dBm 解调参考。"
},
{
  "slug": "telecom/quick-calc-time-bandwidth",
  "inputs": { "bw": "100", "size": "1", "eff": "100" },
  "clicks": ["search()"],
  "expect": ["0.08 秒", "1000 MB", "80.00 秒"],
  "ref": "旧 DATA 为类别一～五占位分类；重写为真实速算：100 Mbps、100% 效率、1 MB=0.08 秒，1 GB=1000 MB 对应 80.00 秒，常见文件对照表同口径。",
},
{
  "slug": "telecom/quick-calc-time-bandwidth",
  "inputs": { "bw": "", "size": "1", "eff": "100" },
  "clicks": ["search()"],
  "expect": ["请填写带宽、文件大小和线路效率"],
  "ref": "空带宽不再输出占位表；显示明确空态提示并清空对照表。",
},
{
  "slug": "telecom/quick-calc-time-bandwidth",
  "inputs": { "bw": "100", "size": "1", "eff": "0" },
  "clicks": ["search()"],
  "expect": ["线路效率须在 1–100% 之间"],
  "ref": "效率 0 属非法输入，拒绝除零并给出范围提示。",
},
{
  "slug": "telecom/quick-calc-time-bandwidth",
  "inputs": { "bw": "1000", "size": "1000", "eff": "100" },
  "clicks": ["search()"],
  "expect": ["8.00 秒"],
  "ref": "1000 Mbps、1000 MB（1 GB）、100% 效率 = 8 秒，验证带宽与容量单位换算。",
},
{
  "slug": "telecom/subnet-planner",
  "inputs": {
    "baseIp": "172.16.5.0",
    "oldMask": "22",
    "newMask": "27"
  },
  "expect": [
    "172.16.4.31",
    "255.255.255.224"
  ],
  "ref": "去默认化（原注入值恰为页面默认 192.168.1.0/24/26）：注入 172.16.5.0、原前缀 22、新前缀 27。独立复算：network=172.16.5.0 & /22 = 172.16.4.0；subnetSize=2^5=32；subCount=2^(27-22)=32；hostsPerSubnet=30；新掩码=255.255.255.224；首子网 172.16.4.0/27（可用 172.16.4.1–30，广播 172.16.4.31）。默认态输出 192.168.1.0/26，两条均不命中。"
},
{
  "slug": "telecom/subnet-planner",
  "inputs": {
    "baseIp": "0.0.0.0",
    "oldMask": "0",
    "newMask": "1"
  },
  "expect": [ "0.0.0.0/1" ],
  "ref": "0.0.0.0 是合法地址且掩码 0 必然产生 baseInt=0：旧实现 `if(!baseInt)` 误判为非法直接报错；改为 `baseInt===null` 后 /0→/1 正常输出首子网 0.0.0.0/1。默认 192.168.1.0/24 不出现该串。"
},
{
  "slug": "telecom/subnet-planner",
  "inputs": {
    "baseIp": "1.2.3.4.5",
    "oldMask": "24",
    "newMask": "27"
  },
  "expect": [ "请输入有效的网络地址" ],
  "ref": "旧实现 ip.split('.').map(Number) 对 `1.2.3.4.5`（5 段）与 `1..2.3`（空段 Number('')=0）都误判合法；新实现用 ^(\\d{1,3}\\.){3}\\d{1,3}$ 严格匹配。默认态不出现该提示。"
},
{
  "slug": "telecom/ber-snr",
  "inputs": { "ber": "1e-5abc", "mod": "qam64" },
  "expect": [ "BER 格式无效" ],
  "ref": "严格解析回归：parseFloat('1e-5abc') 旧实现静默取 1e-5 并算出 17.79 dB；新实现用完整数字/科学计数正则拒绝尾随字符。合法 1e-5 不出现提示。"
},
{
  "slug": "telecom/ber-snr",
  "inputs": {
    "ber": "0.1",
    "mod": "bpsk"
  },
  "expect": [ "-0.86" ],
  "ref": "BPSK/QPSK：0.5·erfc(√γb)=0.1 ⇒ √γb=0.9063 ⇒ γb=0.8214 ⇒ 10log10 = −0.86 dB（旧实现 lo=0 只能解出 0 dB 以上的 BER，低信噪比无解）。默认态 BER=1e-5 ⇒ 9.6 dB，不命中。"
},
{
  "slug": "telecom/ber-snr",
  "inputs": {
    "ber": "0.45",
    "mod": "bpsk"
  },
  "expect": [ "超出本工具可解范围" ],
  "ref": "BPSK 在 −20 dB 时 BER=0.5·erfc(0.1)=0.4438 已是可达上限，目标 0.45 无解；旧实现会静默返回 0 dB 假答案。默认态不出现该提示。"
},
{
  clicks: ["calc()"],
  "slug": "telecom/convert-24",
  "inputs": {
    "snr": "30"
  },
  "expect": [ "低于双精度下限" ],
  "ref": "Eb/N0=1000 ⇒ 0.5·erfc(√1000) 双精度下溢为 0，旧实现输出「1e-Infinity」；新实现显式提示。默认 snr=10 不出现该串。"
},
{
  "slug": "telecom/estimate-9",
  "inputs": { "freq": "3600", "dist": "1", "ptx": "20", "gt": "2", "gr": "2" },
  "expect": [ "11.051 pW" ],
  "ref": "Pr=20+2+2−(20log10 3600+32.44)=−79.57 dBm ⇒ 1.105e−8 mW=11.051 pW（旧实现只降到 µW，显示 0.000 µW）。默认 2400 MHz 得 24.900 pW，不命中。"
},
{
  "slug": "telecom/estimate-9",
  "inputs": { "freq": "2400", "dist": "1", "ptx": "" },
  "expect": [ "未填写发射功率" ],
  "ref": "页面文案声明 Pt/Gt/Gr 可空，但旧守卫把 ptx 列入必填清单、空值直接拦截，与「跳过链路预算」分支矛盾；改为只强制 freq/dist 后空 Pt 走该提示。默认 Pt=20 不出现。"
},
{
  "slug": "telecom/ap-coverage",
  "inputs": { "ptx": "20", "gt": "3", "freq": "2412", "prmin": "-82", "gr": "2", "extraLoss": "-10", "fadeMargin": "8" },
  "expect": [ "环境附加损耗与衰落余量必须 ≥ 0 dB" ],
  "ref": "负损耗回归：旧实现直接把 -10 dB 计入 totalLoss，MAPL 被抬高、覆盖半径虚高；新实现拒绝负附加损耗与负衰落余量。默认 10/8 不出现该提示。"
},
{
  "slug": "telecom/bandwidth-calculator",
  "inputs": { "bandwidth": "100", "fileSize": "4.7", "efficiency": "120" },
  "expect": [ "传输效率需在 1–100% 之间" ],
  "ref": "传输效率 >100% 物理上不存在，旧实现按 120% 照算（高估下载速度）；新实现拒绝。默认 85% 不出现该提示。"
}
,
{
  "slug": "telecom/webrtc-leak-test",
  "clicks": ["(function(){var F=globalThis.__ntAnalyze;function cls(t,e){var h=F('x',t,e);if(h.indexOf('>不一致<')>=0||h.indexOf('>Mismatch<')>=0)return 'NEG';if(h.indexOf('>一致<')>=0||h.indexOf('>Match<')>=0)return 'POS';if(h.indexOf('>无法判断<')>=0||h.indexOf('>Unknown<')>=0)return 'UNK';return '?';}var N=String.fromCharCode(10);var r1=cls('一致性: 不一致'+N+'内网地址: —',false);var r2=cls('Consistency: Mismatch'+N+'Private addresses: —',true);var r3=cls('一致性: 一致'+N+'内网地址: —',false);var r4=cls('Consistency: Match'+N+'Private addresses: —',true);var ok=(r1==='NEG'&&r2==='NEG'&&r3==='POS'&&r4==='POS');document.getElementById('__tbProbe').textContent='WEBRTC '+(ok?'OK':'BAD '+[r1,r2,r3,r4].join(','));})()"],
  "expect": ["WEBRTC OK"],
  "ref": "第288批：__ntAnalyze 一致性须按完整状态精确判断。中文「不一致」含「一致」、英文「Mismatch」含 match，旧版 /一致|Match/ 会把不一致误判为一致（或落到 Check）。用真实结果格式「一致性: 不一致 / Consistency: Mismatch」反例，四态须 NEG/NEG/POS/POS；修复前 r1=POS、r2=? ⇒ BAD。"
},
{
  "slug": "telecom/public-ip-lookup",
  "clicks": ["(function(){var F=globalThis.__ntAnalyze;function cls(ip){var N=String.fromCharCode(10);var h=F('x','IP: '+ip+N+'来源: test'+N+'时区: —',false);if(h.indexOf('>私有/保留地址<')>=0)return 'RES';if(h.indexOf('>公网地址<')>=0)return 'PUB';if(h.indexOf('>地址性质待确认<')>=0)return 'UNK';return '?';}var ips=['100.64.0.1','fc00::1','8.8.8.8','2001:4860:4860::8888','192.168.1.1'];var want=['RES','RES','PUB','PUB','RES'];var got=ips.map(cls);var ok=(got.join(',')===want.join(','));document.getElementById('__tbProbe').textContent='IPCLS '+(ok?'OK':'BAD '+got.join(','));})()"],
  "expect": ["IPCLS OK"],
  "ref": "第288批：T1 地址分类旧版只排除少量 IPv4 私网段，100.64.0.1（100.64.0.0/10 CGNAT 共享地址）与 IPv6 fc00::1（fc00::/7 ULA）被误判为「全球可路由地址」。修复后按完整保留段判定、对无法确认的地址不断言公网；注入 5 地址须 RES/RES/PUB/PUB/RES，修复前为 PUB/PUB/PUB/PUB/RES ⇒ 强判别。"
},
{
  clicks: ["calc()"],
  "slug": "telecom/distance-power-frequency",
  "inputs": {"v0":"20","v1":"5800","v2":"3","v3":"3","v4":"-90"},
  "expect": ["最大距离处接收功率（=灵敏度，dBm）", "-90.0"],
  "ref": "最大距离处 Pr=Pt+Gt+Gr−FSPL，且 FSPL 由 Pr=灵敏度 反解，故应显示 −90.0 而不是 Pt+Gt+Gr=−67.0。"
},
{
  "slug": "telecom/distance-power-frequency",
  "inputs": {"v0":"abc","v1":"5800","v2":"3","v3":"3","v4":"-90"},
  "expect": ["输入含非数字值"],
  "ref": "非数字输入不得被 getV 的 isNaN→0 吞掉；0 dBm/0 dBi 仍是合法值，空值另提示。"
},
{
  "slug": "telecom/subnet-planner",
  "inputs": {"baseIp":"0.0.0.0","oldMask":"0","divideMode":"count","subCount":"1"},
  "expect": ["1 个子网（/0）", "0.0.0.0"],
  "ref": "数量=1 时新前缀仍为 /0，掩码必须是 0.0.0.0；旧实现 0xFFFFFFFF<<32 变成 <<0 得 255.255.255.255。"
},
{
  "slug": "telecom/subnet-planner",
  "inputs": {"baseIp":"10.0.0.0","oldMask":"30","divideMode":"prefix","newMask":"31"},
  "expect": ["10.0.0.1", "—（/31 点对点无广播）"],
  "ref": "/31 的两个地址都是主机，不能把第二个标成广播；旧实现首可用=10.0.0.0、广播=10.0.0.1。"
},
{
  "slug": "telecom/subnet-planner",
  "inputs": {"baseIp":"10.0.0.0","oldMask":"30","divideMode":"prefix","newMask":"32"},
  "expect": ["—（/32 单主机无广播）", "10.0.0.0（单主机）"],
  "ref": "/32 只有一个地址，不能显示广播；首末可用均应为该地址。"
},
{
  clicks: ["calc()"],
  "slug": "telecom/convert-24",
  "inputs": {"mode":"ebn0","snr":"10"},
  "expect": ["归一化信道容量：不可用"],
  "ref": "Eb/N0 口径缺少 R/B，不能把 Eb/N0 直接代入 log2(1+x) 当带宽内 SNR 容量。"
},
{
  clicks: ["calc()"],
  "slug": "telecom/convert-24",
  "inputs": {"mode":"snr","snr":"10","bitrate":"2","bandwidth":"1"},
  "expect": ["Eb/N0 = SNR − 10log10(R/B) = 6.99 dB", "归一化信道容量 = log2(1 + SNR线性) = 3.4594"],
  "ref": "SNR=10、R/B=2 ⇒ Eb/N0=10−3.0103=6.99 dB；容量用 SNR 线性 10 ⇒ log2(11)=3.4594，不得用 Eb/N0。"
},
{
  "slug": "telecom/ber-snr",
  "inputs": {"ber":"1e-320","mod":"bpsk"},
  "expect": ["低于本工具在 28 dB 处可分辨的下限"],
  "ref": "1e-320 低于 BPSK 在 28 dB 附近可表示的下限，旧二分 hi=60 返回 60 dB 假答案；应明确拒绝。"
},
{ slug: "telecom/ber-snr", inputs: { mode:"snr2ber", ebn0:"1000", mod:"bpsk" }, expect: ["低于双精度","1e-300"], reject: ["0.000e+0"], ref: "第365批：Eb/N0=1000 dB 时 Q(x>37) 下溢，必须显示低于双精度可分辨下限，不能显示精确 0。" }

,
{
  "slug": "telecom/bandwidth-calculator",
  "clicks": ["var q=[fmtTime(0.08),fmtTime(0.00008),fmtTime(0.5),fmtTime(59.996),fmtTime(3599.96),fmtTime(0),fmtTime(119.6)].join('|');document.getElementById('__tbProbe').textContent='BWT '+q;"],
  "expect": ["BWT 80.0 毫秒|80.0 微秒|500 毫秒|1 分 0 秒|1 时 0 分|0 秒|2 分 0 秒"],
  "ref": "带宽短耗时精度：0.08s 旧版 Math.round 得 0 秒；现 <1s 按数量级显示毫秒/微秒（3 位有效数字），0.5s=500 毫秒，59.996s→1 分 0 秒，3599.96s→1 时 0 分，仅真实 0 显示 0 秒，119.6s 保持 2 分 0 秒。"
},
{
  "slug": "telecom/bandwidth-calculator",
  "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/telecom/bandwidth-calculator.html','utf8');var ok=src.indexOf(\"document.querySelector('#result .big-result')\")>=0&&src.indexOf('if(!r) return;')>=0&&src.indexOf('seconds.toFixed(1)')<0&&src.indexOf('fmtStepSeconds(seconds)')>=0&&src.indexOf('Display precision:')>=0&&src.indexOf('显示精度：')>=0&&src.indexOf(\"out.innerHTML='<p style=\\\"color:var(--danger)\\\">'\")>=0;document.getElementById('__tbProbe').textContent='BWGUARD '+(ok?'OK':'BAD');"],
  "expect": ["BWGUARD OK"],
  "ref": "带宽复制与精度守卫：copyResult 仍以 #result .big-result 为唯一复制源、错误态无该元素直接 return；步骤4 改用 fmtStepSeconds（不再 toFixed(1) 丢精度），页面明确显示精度口径，错误提示仍清除旧结果。"
},

{
  "slug": "telecom/bandwidth-calculator",
  "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/telecom/bandwidth-calculator.html','utf8');var mt=src.match(/function __bandwidth_calculatorScore\\(t\\)\\{[\\s\\S]*?\\n\\}/);var ok=false;if(mt){var score=new Function('t',mt[0]+'; return __bandwidth_calculatorScore(t);');ok=score('传输效率需在 1–100% 之间')===0&&score('Efficiency must be between 1 and 100%')===0&&score('请输入有效参数')===0&&score('下载耗时：80.0 毫秒')===1&&score('Download time: 4.68 s')===1;}var guard=src.indexOf('if(!res||__bandwidth_calculatorScore(res)===0) return; // 错误提示不得写入历史')>=0&&src.indexOf('TBKit.history.record(rec);')>=0&&src.indexOf('rec.__tbScore=__bandwidth_calculatorScore(res);')>=0;document.getElementById('__tbProbe').textContent='BWGUARD2 '+((ok&&guard)?'OK':'BAD');"],
  "expect": ["BWGUARD2 OK"],
  "ref": "带宽历史守卫：__bandwidth_calculatorExtras 在读取结果文本后以 __bandwidth_calculatorScore(res)===0 直接 return，错误提示不会进入 TBKit.history.record；有效结果才计算 __tbScore 并写历史。"
},
{
  "slug": "telecom/local-ip-address",
  "clicks": ["var h=__ntAnalyze('t3','采集范围：仅本次约 3 秒窗口',false,{rawHostCount:4,hosts:[{ip:'192.168.1.5',proto:'udp'},{ip:'192.168.1.5',proto:'UDP'},{ip:'fe80::1',proto:'tcp'},{ip:'abc.local',proto:'udp'}]});var ok=(h.indexOf('原始 host 候选：4')>=0&&h.indexOf('IPv4 1 / IPv6 1')>=0&&h.indexOf('发现 1 个去重 .local 候选')>=0&&h.indexOf('不能据此判断网卡数量')>=0&&h.indexOf('多网卡')<0&&h.indexOf('Multiple NICs')<0);var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/telecom/local-ip-address.html','utf8')+'\\n'+globalThis.__tbFs.readFileSync(process.cwd()+'/js/network-toolbox.js','utf8');var s2=src.indexOf('会列出所有网卡吗')>=0&&src.indexOf('不能据此判断物理网卡数量')>=0&&src.indexOf('rawHostCount: hosts.length, hosts: hosts, unique: unique')>=0;document.getElementById('__tbProbe').textContent='LOCALIP '+(ok&&s2?'OK':'BAD '+(ok?'1':'0')+(s2?'1':'0'));"],
  "expect": ["LOCALIP OK"],
  "ref": "本机内网 IP 结构化去重：按地址+协议忽略大小写去重（4 原始→3 唯一、IPv4 1/IPv6 1/mDNS 1），不再用正则数行或从 >1 IPv4 断言多网卡；runT3 将 rawHostCount/hosts/unique 传给解读器，FAQ 改为说明采集范围与不能判断网卡数。旧版正则计数得 4 且输出「多网卡 是」。"
},
{
  "slug": "telecom/service-status",
  "clicks": ["var z=__ntAnalyze('t13','本页不请求 GitHub、Cloudflare、Vercel、npm 的状态接口',false);var e=__ntAnalyze('t13','This page does not call the GitHub, Cloudflare, Vercel or npm status APIs',true);var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/telecom/service-status.html','utf8');var ok=(z.indexOf('官方入口')>=0&&z.indexOf('自动查询')>=0&&z.indexOf('未执行')>=0&&z.indexOf('正常')<0&&e.indexOf('Auto query')>=0&&e.indexOf('None')>=0&&src.indexOf('查看核对步骤')>=0&&src.indexOf('刷新状态')<0&&src.indexOf('会向你输入的目标地址')<0&&(src.match(/target=\"_blank\"/g)||[]).length>=4&&src.indexOf('githubstatus.com')>=0&&src.indexOf('cloudflarestatus.com')>=0&&src.indexOf('vercel-status.com')>=0&&src.indexOf('status.npmjs.org')>=0&&src.indexOf('Aggregate public status JSON')<0);document.getElementById('__tbProbe').textContent='SVCSTATUS '+(ok?'OK':'BAD');"],
  "expect": ["SVCSTATUS OK"],
  "ref": "服务状态目录化：解读器改为官方入口/自动查询/核对方式，不再统计 operational/degraded 伪接口结果；按钮改「查看核对步骤」、速读改为不请求接口、提供 4 个可点击官方状态页链接，英文 desc-en 不再承诺读取状态 JSON。"
},
{
  "slug": "telecom/network-speed-test",
  "clicks": ["var z=__ntAnalyze('t11','本页不向 speed.cloudflare.com 或其他 CDN 拉取测试文件',false);var e=__ntAnalyze('t11','This page does not download test files from speed.cloudflare.com or any CDN',true);var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/telecom/network-speed-test.html','utf8');var ok=(z.indexOf('仅方法说明')>=0&&z.indexOf('不下载测试文件')>=0&&z.indexOf('不提供测量值输入或保存界面')>=0&&z.indexOf('公共端点')<0&&e.indexOf('Guidance only')>=0&&e.indexOf('No test file')>=0&&e.indexOf('Public endpoint')<0&&src.indexOf('查看测速方法')>=0&&src.indexOf('开始测速')<0&&src.indexOf('会向你输入的目标地址或公开接口')<0&&src.indexOf('Cloudflare speed endpoint')<0);document.getElementById('__tbProbe').textContent='NETSPEED '+(ok?'OK':'BAD');"],
  "expect": ["NETSPEED OK"],
  "ref": "网络测速仅方法说明：解读器不再无条件显示「公共端点受节点拥塞影响」，改为工具模式/网络请求/3 步本地核对/不保存测量值；按钮改「查看测速方法」、英文 desc-en 与速读同步，页面明确记录项只是清单。"
},
{
  "slug": "telecom/browser-fingerprint",
  "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/js/network-toolbox.js','utf8');var i=src.indexOf('function utf8Bytes');var j=src.indexOf('window.__ntUtf8Bytes = utf8Bytes;');var code=src.slice(i,j).replace(/window\\.__nt[^\\n]*\\n/g,'');var api=new Function(code+';return {fnv1a:fnv1a};')();var got=[api.fnv1a(''),api.fnv1a('a'),api.fnv1a('foobar'),api.fnv1a('中文'),api.fnv1a('🌐')].join(',');var okv=(got==='811c9dc5,e40c292c,bf9cf968,c488f045,1bd27a0c');var hasImp=src.indexOf('Math.imul(h, 0x01000193)')>=0&&src.indexOf('h = (h * 0x01000193)')<0&&src.indexOf(\"t('内存', 'Memory')\")>=0&&src.indexOf('feat.memory')>=0;var page=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/telecom/browser-fingerprint.html','utf8');var okp=page.indexOf('本页不埋点不上报')<0&&page.indexOf('站点统一统计脚本')>=0&&page.indexOf('standard 32-bit FNV-1a')>=0&&page.indexOf('CPU / 内存')>=0;document.getElementById('__tbProbe').textContent='FPFNV '+(okv&&hasImp&&okp?'OK':'BAD '+got+' '+hasImp+' '+okp);"],
  "expect": ["FPFNV OK"],
  "ref": "指纹 FNV-1a：标准 32 位 UTF-8 字节实现 + Math.imul，已知向量空串/a/foobar/中文/🌐 必须为 811c9dc5,e40c292c,bf9cf968,c488f045,1bd27a0c（旧浮点乘法 foobar 得 0ee3c7f0、中文按 UTF-16 编码也错）；输出内存字段，说明降级非加密；FAQ/正文不再声称不埋点，与统一统计脚本口径一致。"
},
{
  "slug": "telecom/site-reachability",
  "clicks": ["function has(h,s){return h.indexOf(s)>=0;}var a=__ntAnalyze('x','图片加载成功: 4/4',false);var b=__ntAnalyze('x','图片加载成功: 2/4',false);var c=__ntAnalyze('x','图片加载成功: 0/4',false);var d=__ntAnalyze('x','Images loaded: 4/4',true);var e=__ntAnalyze('x','Images loaded: 2/4',true);var f=__ntAnalyze('x','Images loaded: 0/4',true);var ok=(has(a,'全部加载成功')&&has(a,'仅 favicon')&&has(a,'不代表整站')&&has(b,'部分加载')&&has(b,'仅部分加载')&&has(c,'全部未加载')&&has(c,'不能断定被封锁')&&has(c,'全部可达')===false&&has(c,'All blocked')===false&&has(d,'All loaded')&&has(d,'Favicon only')&&has(e,'Partial')&&has(f,'None loaded')&&has(f,'Cannot confirm blocking'));document.getElementById('__tbProbe').textContent='SITEREACH '+(ok?'OK':'BAD');"],
  "expect": ["SITEREACH OK"],
  "ref": "站点图片观测速读：中英文全成功/部分/全失败六态均解析实际输出并明确仅反映 favicon 加载、不能推断整站可达或被封锁；全失败旧版输出「全部不可达 / All blocked」且可能原因直指网络，已改为「全部未加载 / None loaded」+不能断定被封锁，并固定附观测范围。"
},
{
  "slug": "telecom/proxy-routing-test",
  "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/telecom/proxy-routing-test.html','utf8');var ok=src.indexOf('infer possible proxy routing mode')<0&&src.indexOf('Probe domestic and global site groups')<0&&src.indexOf('no proxy mode or routing rule is inferred')>=0&&src.indexOf('Fixed-site favicon load observations only')>=0;document.getElementById('__tbProbe').textContent='PROXYDESC '+(ok?'OK':'BAD');"],
  "expect": ["PROXYDESC OK"],
  "ref": "代理分流英文描述：desc-en 与 override 统一为固定站点 favicon 加载观测、不读取系统代理且不推断代理模式或分流规则，移除旧版 infer possible proxy routing mode 承诺。"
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

  console.log("==== telecom calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
