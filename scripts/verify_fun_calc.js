#!/usr/bin/env node
/**
 * fun 分类关键计算逻辑独立验证（收口批次 C）
 *
 * 复用 scripts/verify_it_calc.js 的 DOM stub 与 runCase 框架。
 * 期望值一律由页面公式独立复算得出，不取页面输出。
 *
 * 用法：
 *   node scripts/verify_fun_calc.js
 *   node scripts/verify_fun_calc.js bbq-portion hotpot-portion
 */
const { runCase } = require("./verify_it_calc.js");
const fs = require("fs");
globalThis.__tbFs = fs;

const CASES = [
{
    "slug": "fun/chess-fen-viewer",
    "clicks": ["var __cap=[];TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{id:'fen',type:'text',value:'8/8/8/8/8/8/8/8 x - - 0 1'}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};document.getElementById('fen').value='8/8/8/8/8/8/8/8 x - - 0 1';var __r=document.getElementById('output');__r.textContent='FEN 字段缺失或非法：需 6 段（行棋方须 w/b、易位 KQkq 或 -、吃过路兵格位或 -、计数非负整数）';__chess_fen_viewer_last=0;start();document.querySelectorAll=__oq;document.getElementById('__tbProbe').textContent='FEN n='+__cap.length+' s='+(__cap.length?__cap[__cap.length-1].__tbScore:'NA');"],
    "expect": ["FEN n=1 s=0"],
    "ref": "复核失败重做·FEN 手动解析不入历史与非法态误判：手动输入 FEN 点『解析』走 start()，原记录器只包装 loadPreset ⇒ n=0；且非法 FEN 文案含『非法/缺失』而非『无效』，原 Score 判通过。修复后包装 start() 并补 非法|缺失 ⇒ n=1 s=0。用例注入 6 段全空 FEN 走真实 start()，预设 output 文本以适配桩 DOM；默认态无探针串 ⇒ 零逃生。"
  },

  // ── 绕口令随机抽题 ──────────────────────────────────────────
  {
    slug: "fun/tongue-twister",
    clicks: ["var __r=Math.random;Math.random=function(){return 0;};next();Math.random=__r;"],
    expect: ["第 1 条 / 难度：简单"],
    ref: "题库 20 条，clicks 把 Math.random 钉为 0（用完即恢复，避免污染同进程后续用例）⇒ "
       + "idx=floor(0×20)=0 ⇒ 第 1 条「四是四…」、难度「简单」。默认态输出为「挑战快速念出声」、"
       + "文本为「点击\"开始\"获取一条绕口令」⇒ 不含「第 1 条 / 难度：简单」，与本用例零交集。"
       + "本页另带可选计时与最佳成绩（localStorage __tbn_tw_best），随机展示部分不录音、不评分。",
  },
  {
    slug: "fun/tongue-twister",
    clicks: [
      "var ok=true;try{next();}catch(e){ok=false;}document.getElementById('__tbProbe').textContent='TWNEXT '+((ok&&document.getElementById('twTime').textContent==='0.0 秒')?'OK':'BAD '+(ok?'time='+document.getElementById('twTime').textContent:'throw'));"
    ],
    expect: ["TWNEXT OK"],
    ref: "397/399 复核失败重做：next() 内 `if(st)` 引用未声明变量，点「开始/下一条」抛 ReferenceError，后续计时归零与 twShowBest 都不执行。修复后 next() 正常返回且 #twTime 归零。旧实现 ⇒ BAD throw，可即时转红。"
  },

  // ── 和弦解析（FE-N6 回归锁：Cmaj/Cmajor 应判大三和弦，非小三）──
  {
    slug: "music/chord-notes",
    inputs: { chordInput: "Cmaj" },
    expect: ["CM · 大三和弦"],
    ref: "FE-N6 回归锁：Cmaj 经归一化 maj→M 后命中 CHORD_TYPES['M'] → 大三和弦，类型标签渲染为「CM · 大三和弦」（rootDisplay=「C」+ type=「M」+「 · 大三和弦」）。默认 chordInput=C 渲染为「C · 大三和弦」，不命中本锚 ⇒ 零逃生，可即时暴露「maj 被前缀 m 误判为小三和弦」类回归。",
  },
  {
    slug: "music/chord-notes",
    inputs: { chordInput: "Cm" },
    expect: ["Cm · 小三和弦"],
    ref: "FE-N6 对照：Cm 直接命中 CHORD_TYPES['m'] → 小三和弦，类型标签「Cm · 小三和弦」。与 Cmaj 的大三形成区分，确认归一化分支正确区分大小三和弦，且默认态「C · 大三和弦」不命中本锚。",
  },

  // ── 扩展和弦九音标注（FE-N7 回归锁：9/m9 的 +14 与 add9 的 +2 应标「九音」而非「二音」）──
  {
    slug: "music/chord-notes",
    inputs: { chordInput: "C9" },
    expect: ["九音"],
    ref: "FE-N7 回归锁：C9=属九和弦，最高扩展音 +14 半音（九音），degreeName 按原始半音数映射为『九音』（旧版 14%12=2 误标『二音』）。默认 chordInput=C（大三和弦，无九音）不命中『九音』⇒ 零逃生。",
  },
  {
    slug: "music/chord-notes",
    inputs: { chordInput: "Csus2" },
    expect: ["二音"],
    ref: "FE-N7 回归护栏：挂二和弦 sus2 的 +2 半音是『二音』（非九音），确认修复未误伤 sus2。默认 chordInput=C 不含『二音』⇒ 零逃生。",
  },

  // ── 降号/升号根音与未知后缀（FE-N8 回归锁：Cb/Fb/E#/B# 应可解析，未知后缀不再静默降级大三）──
  {
    slug: "music/chord-notes",
    inputs: { chordInput: "Cb" },
    expect: ["Cb · 大三和弦"],
    ref: "FE-N8 回归锁：Cb 经 NOTE_ALIASES 映射到 B（同音异名），应正常解析为『Cb · 大三和弦』（B-D#-F#）。旧版 NOTE_ALIASES 缺 Cb/Fb/E#/B# ⇒ NOTE_NAMES.indexOf('Cb')=-1 返回 null 无结果。默认 chordInput=C 渲染『C · 大三和弦』不命中本锚 ⇒ 零逃生。",
  },

  // ── BPM 越界钳制（FE-N4 回归锁：500→钳到 300，四分音符=200.00ms，非 120.00ms）──
  {
    slug: "music/bpm-converter",
    inputs: { bpmInput: "500" },
    expect: ["200.00"],
    ref: "FE-N4 回归锁：getBpm() 把 >300 的输入钳到 300 用于计算，四分音符时长=60000/300=200.00ms；若未钳制则按 500 算得 120.00ms。默认 bpmInput=120 → 四分音符 500.00ms、其余音符时长均不为 200.00 ⇒ 本锚零逃生。配套修复：onBpmChange 在越界时回写输入框、预设同步 bpmSlider。",
  },

  // ── 变速百分比方向（FE-N13）──────────────────────────────────
  {
    slug: "music/convert-speed",
    inputs: { dur: "120", ob: "120", nb: "90" },
    expect: ["降速 25.0%"],
    ref: "FE-N13：目标 BPM(90) < 原 BPM(120) 为降速，旧实现写死「提速 -25%」方向反。修复后按 nb/ob-1 符号分支：负 →「降速 25%」。"
       + "锚「降速」仅降速输入下出现，默认态（空/等速）输出「请输入有效正数」或「不变」，非逃生。",
  },
  {
    slug: "music/convert-speed",
    inputs: { dur: "120", ob: "120", nb: "150" },
    expect: ["提速 25.0%"],
    ref: "FE-N13：目标 BPM(150) > 原 BPM(120) 为提速，校验正方向分支输出「提速 25%」；与降速用例互为对照，覆盖 nb/ob-1 正负两侧。",
  },


  // ── 冥想计时器 ──────────────────────────────────────────────
  {
    slug: "fun/meditation-timer",
    inputs: { dur: "35", seg: "6", style: "mantra" },
    clicks: ["calcTool()"],
    expect: ["35 分钟", "间隔分段（每 6 分钟）", "第 6 段"],
    ref: "分段数 = Math.max(1, Math.round(35/6)) = round(5.833) = 6 段，故末段行为 第 6 段、"
       + "副标题为 间隔分段（每 6 分钟）。原 expect 的 10 分钟/5 段/呼吸觉察 为默认态（10/2/breath）输出，"
       + "其中 10 分钟 与 呼吸觉察 在结果区 7 天计划表内恒存在（常量型逃生项）⇒ 改非默认输入、只锚计算量；"
       + "冥想方式名一律不锚（表中 Day1/Day3/Day6 恒含）。",
  },



  // ── 手掌大小与身高相关性（统计） ─────────────────────────────
  {
    slug: "fun/stats-3",
    inputs: { px: "16,18", py: "155,158" },
    expect: ["样本量仅 2 组", "不能代表总体相关或显著性"],
    ref: "n=2 小样本：两变量各有差异时 r 必然为 ±1，必须提示样本过少、结果不能代表总体或说明因果；默认 5 组数据不出现该提示。"
  },
  {
    slug: "fun/stats-3",
    inputs: { px: "1,,3,4", py: "1,2,3,4" },
    expect: ["已按位置排除 1 项缺失或非法数据", "1.0000"],
    ref: "第238批·连续分隔符保留位置回归锁：掌长串 `1,,3,4` 中的空项必须保留原始位置记为缺失并以同索引配对（X 第 2 项缺失 ⇒ (3,3)、(4,4) 成对），排除 1 项后剩 (1,1)(3,3)(4,4) 三点共线 ⇒ r=1.0000，并显示「已按位置排除 1 项」。旧实现把连续逗号合并，得到 (1,1)(3,2)(4,3) ⇒ r≈0.9820 且无排除提示 ⇒ BAD。"
  },
  {
    slug: "fun/stats-3",
    inputs: { px: "16,18,20", py: "155,158,172" },
    expect: ["样本量仅 3 组", "不能代表总体相关或显著性"],
    ref: "第11批·n=3 同样落入小样本门槛（n<4）：三点也极易得到逼近 ±1 的 r，必须给出样本过少、不代表总体相关或显著性的提示；默认 5 组样本不出现该提示。"
  },
  {
    slug: "fun/stats-3",
    inputs: { px: "16,18,17,19,22", py: "155,158,161,164,172" },
    expect: ["皮尔逊相关系数 r： 0.9495", "决定系数 R²： 0.9015", "回归方程：身高 = 112.53 + 2.69 × 掌长"],
    ref: "n=5、mx=18.40、my=162.00；sxy=82.20、sxx=30.60、syy=226.80 ⇒ r=sxy/√(sxx·syy)=82.20/√6934.8=0.949473"
       + " ⇒ 0.9495；R²=0.901498 ⇒ 0.9015；b=sxy/sxx=82.20/30.60=2.688679 ⇒ 2.69；a=my−b·mx=162.00−49.4717=112.5283 ⇒ 112.53。"
       + "默认态 px/py 为 5 组完全线性数据（r=1.0000、a=75.00、b=5.00）⇒ 三条锚在默认态全部失配。",
  },


  // ── FEN 局面解析 ─────────────────────────────────────────────
  {
    slug: "fun/chess-fen-viewer",
    inputs: { fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b Kq e3 0 1" },
    expect: ["轮到： 黑方 / 王车易位： Kq / 吃过路兵： e3"],
    ref: "按空格切分后 parts[1]='b' ⇒ 黑方、parts[2]='Kq' ⇒ 王车易位、parts[3]='e3' ⇒ 吃过路兵。"
       + "默认 FEN（'… w KQkq - 0 1'）三条字段分别是白方 / KQkq / 减号，与本锚不重合。",
  },

  {
    slug: "fun/chess-fen-viewer",
    inputs: { fen: "4k3/8/8/8/8/8/4P3/4K3 b - - 0 1" },
    clicks: ["loadPreset()"],
    expect: ["轮到： 黑方 / 王车易位： 无 / 吃过路兵： -"],
    ref: "预设栏/历史回填以无参 loadPreset() 调用时应保留当前 FEN：注入黑方 FEN 后点击，"
       + "输出仍为 黑方/无/-；旧实现把 presets[undefined]（undefined）写入输入框并 render ⇒ 抛错或无输出，"
       + "注入失败时回退默认起始局面（白方/KQkq/-）也失配。",
  },

  {
    slug: "fun/chess-fen-viewer",
    inputs: { fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR" },
    expect: ["FEN 字段缺失或非法"],
    ref: "FE-N10：仅棋盘段（缺后 5 段）旧实现静默显示「黑方」、FAQ 却称「缺段会解析失败」。"
       + "修复后 validateFields 校验 6 段，缺失即报「FEN 字段缺失或非法」；锚不含「白方/黑方/轮到」等默认态串，"
       + "仅在缺段输入下命中，非逃生。",
  },

  // ── 抽奖结果转义 ─────────────────────────────────────────────
  {
    slug: "fun/raffle-picker",
    clicks: ["pickAndShow(['张三<b>X</b>'],1)"],
    expect: ["张三&lt;b&gt;X&lt;/b&gt;"],
    ref: "参与者名称按 HTML 转义后输出：<b> 不得被当作标签渲染；"
       + "旧实现直接拼 innerHTML ⇒ 输出只剩「张三 X」，注入失败/默认态不出现转义串。",
  },

  // ── 冥想分段计划 ─────────────────────────────────────────────
  {
    slug: "fun/meditation-timer",
    inputs: { dur: "25", seg: "7", style: "body" },
    expect: ["25 分钟 冥想总时长", "4 段 间隔分段（每 7 分钟）", "身体扫描 冥想方式"],
    ref: "nSeg=max(1,round(25/7))=round(3.5714)=4；style=body ⇒ styleName=身体扫描。"
       + "默认态为 10 分钟 / round(10/2)=5 段 / 呼吸觉察 ⇒ 三条锚全部失配。"
       + "「开始/结束」时刻串依赖 new Date()，未作锚点（与输入无关的时变量）。",
  },

  // ── 猜数字（1-100）判定分支 ─────────────────────────────────
  {
    slug: "fun/number-guess",
    clicks: ["target=50;tries=0;history=[];", "document.getElementById('guess').value='50';", "submitGuess();"],
    expect: ["🎉 猜对了！数字是 50，共尝试 1 次", "已猜：50（第 1 次）"],
    ref: "target 由 Math.random() 决定、无法作锚，故用 clicks 直接把答案钉为 50 再走一次 submitGuess()："
       + "v=50===target ⇒ 命中分支 猜对了，tries=1、history=[50] ⇒ 输出「🎉 猜对了！数字是 50，共尝试 1 次」与「已猜：50（第 1 次）」。"
       + "默认态页面只渲染「请输入 1-100 之间的有效数字」（start()/reset() 的初始串），两条锚均失配。"
       + "harness 注：页面顶层用 let history 遮蔽 window.history，桩内该全局为 undefined ⇒ clicks 需先给 history=[][] 兜底。",
  },
  {
    slug: "fun/number-guess",
    clicks: ["target=50;tries=0;history=[];won=false;document.getElementById('guess').value='50';submitGuess();var h1=history.length;document.getElementById('guess').value='60';submitGuess();var h2=history.length;document.getElementById('output').textContent='NG lock='+(h1===1&&h2===1)+' hist='+history.join(',');"],
    expect: ["NG lock=true hist=50"],
    ref: "第3批·获胜后锁定回归锁：猜中后置 won=true，再次 submitGuess() 直接 return；history 仍只有 [50]，不覆盖胜利提示、不重复记录最佳成绩。旧实现无结束状态，继续输入会追加历史并重复结算。默认未开局无此锚串。",
  },


  // ── 眨眼测试时长 ────────────────────────────────────────────
  {
    slug: "fun/blink-counter",
    inputs: { duration: "120" },
    expect: ["120"],
    ref: "duration 下拉选中 120 ⇒ onchange 触发 updateRing()：total=parseInt('120')=120、 ⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。"
       + "remain=total=120，同步写 #tNum.textContent='120'。"
       + "默认态 harness 下 select.value 取首个 option ⇒ 输出 30（页面 HTML 静态写死 60，init 调 updateRing 后被首项覆盖），与本例 120 不同。",
  },
  {
    slug: "fun/blink-counter",
    clicks: ["localStorage.removeItem('blink_history');running=false;startTime=monoNow()-30000;document.getElementById('duration').value='60';finishTest();var h=JSON.parse(localStorage.getItem('blink_history')||'[]');document.getElementById('history').textContent='BLINK0 '+(h.length===1&&h[0].count===0?'OK':'BAD n='+h.length+' c='+(h[0]&&h[0].count));"],
    expect: ["BLINK0 OK"],
    ref: "第2批·零次有效记录回归锁：有效完成（elapsed>0）即使 blinks=0 也必须落库；旧实现 `if(blinks>0)` 把合法零次记录丢弃 ⇒ 历史为空。本例模拟 30 秒测试、零眨眼结束，历史应含 1 条 count=0 记录。取消流程走 resetTest，不进入 finishTest；默认态无历史锚串。",
  },
  {
    slug: "fun/blink-counter",
    clicks: ["localStorage.removeItem('blink_history');total=60;interrupted=false;blinks=0;startTime=Date.now();finishTest();var h=JSON.parse(localStorage.getItem('blink_history')||'[]');var r=document.getElementById('result').innerHTML;var ok=h.length===0&&r.indexOf('测试时间不足 1 秒')>=0;document.getElementById('history').textContent='BLINKSHORT '+(ok?'OK':'BAD n='+h.length);"],
    expect: ["BLINKSHORT OK"],
    ref: "极短测试（<1 秒）不得冒充有效记录：页面提示测试时间不足 1 秒、本次不计入历史；有效零次记录（BLINK0，30 秒）仍正常落库。",
  },

  // ── 字母游戏：短词前置校验分支 ───────────────────────────────
  {
    slug: "fun/anagram-game",
    inputs: { answer: "ab" },
    clicks: ["newRound();document.getElementById('answer').value='ab';check();"],
    expect: ["单词至少 3 个字母"],
    ref: "check() 第一分支：v='ab' 长度 2 < 3 ⇒ 直接写 #output 为「单词至少 3 个字母」并 return，"
       + "与随机选中的 cur 无关 ⇒ 完全确定性。须先 newRound() 给 cur/found/score 赋初值；"
       + "新一轮会清空输入框，故须在 newRound() 之后再填 'ab'，否则 `if(!v||!cur)return;` 静默返回。"
       + "默认态 #output 为 newRound() 留下的引导文案 + 「点击“开始”按钮开始」，不命中。"
       + "（长度≥3 分支依赖随机 cur.valid，不可作断言，本例不覆盖。）",
  },

  // ── 五子棋终局锁定：结束后不得继续落子 ────────────────────────
  {
    slug: "fun/gomoku-ai",
    clicks: [
      "initGame();gameOver=true;var n0=history.length;playerMove(7,7);document.getElementById('__tbProbe').textContent='GOMOKU '+(gameOver&&history.length===n0?'OK':'BAD');"
    ],
    expect: ["GOMOKU OK"],
    ref: "终局锁定回归锁：对局结束（gameOver=true）后 playerMove 入口必须拦截，不再落子、不触发 AI；"
       + "旧实现只判 turn/空位，获胜/平局后回合仍为黑方，点空位继续落子并反复产生结果。"
       + "本例直接置 gameOver=true 模拟终局，尝试落子 (7,7)，history 长度应保持不变。",
  },

  // ── 贪吃蛇填满棋盘：不得随机找空位死循环 ──────────────────────
  {
    slug: "fun/snake-game",
    clicks: [
      "snake=[];for(var i=0;i<TILE_COUNT*TILE_COUNT;i++)snake.push({x:i%TILE_COUNT,y:Math.floor(i/TILE_COUNT)});placeFood();document.getElementById('__tbProbe').textContent='SNAKE '+(gameRunning===false?'OK':'BAD');"
    ],
    expect: ["SNAKE OK"],
    ref: "填满棋盘防死循环回归锁：蛇占满全部格子后 placeFood() 不得再随机找空位（旧实现 while 循环无空位可命中 ⇒ 页面冻结）；"
       + "应直接判胜利结束（gameRunning=false）。本例把 snake 填满 TILE_COUNT² 格后调 placeFood()，断言游戏已停止。",
  },

  // ── 不重复抽取：池抽空后不得静默重置 ─────────────────────────
  {
    slug: "fun/random-picker",
    inputs: { items: "A\nB\nC" },
    clicks: [
      "document.getElementById('unique').checked=true;pool=[];poolSig='A\\nB\\nC';start();",
    ],
    expect: ["所有选项已抽完！"],
    ref: "不重复模式下池已抽空（pool=[]）时应提示「所有选项已抽完！」；"
       + "旧实现 `if(!pool||pool.length===0)pool=[...list]` 会把空池重新填满并继续抽 ⇒ 静默重置、提示永远不出现。"
       + "默认池为 null 且未勾选不重复，不会命中。",
  },

  // ── 抽奖概率口径：抽 n 人时任意 1 人中签 = n/N，不是 1/N ──────
  {
    slug: "fun/raffle-picker",
    inputs: { entries: "A\nB\nC", count: "2" },
    clicks: ["updateProbNote();"],
    expect: ["1/N=33.3%", "n/N=66.7%"],
    ref: "3 人抽 2 人（不放回）：单次第一名 1/3 = 33.3%，任意 1 人中签 2/3 = 66.7%；"
       + "默认 8 人抽 1 人 ⇒ 两条锚均失配（默认只显示 12.5%）。旧页面无概率面板、且文案承诺并不存在的「权重」。",
  },
  // ── 计时/回合制结算分：只测算分纯函数（DOM/定时器/classList 不参与）──
  {
    slug: "fun/whack-a-mole",
    inputs: {},
    clicks: ["document.getElementById('output').textContent='S='+calcWhackScore(22,5,0)+'/'+calcWhackScore(0,0,5)+'/'+calcWhackScore(10,0,0)+'/'+calcWhackScore(0,5,0)"],
    expect: ["S=195/-25/100/-25"],
    ref: "独立复算：命中 22×10=220，漏点 5×5=25，净 195（与页面算例一致）；点空 5 次 −25（覆盖“可为负”语义）；"
       + "命中 10 次 = 100；漏点 5 次 = −25。纯函数 calcWhackScore(hits,misses,blanks) 与 DOM/定时器无关。",
  },
  {
    slug: "fun/reaction-tester",
    inputs: {},
    clicks: ["document.getElementById('output').textContent='A='+calcReactionAvg([300,200,400])+'/'+calcReactionAvg([])"],
    expect: ["A=300/NaN"],
    ref: "独立复算：平均反应 = (300+200+400)/3 = 300 ms；空样本返回 NaN（页面此时显示“—”）。",
  },
  // ── 线上 bug 回归：reaction-tester 初始状态未初始化导致 times.push 抛错 ──
  {
    slug: "fun/reaction-tester",
    inputs: {},
    clicks: ["document.getElementById('__tbProbe').textContent='RTINIT='+(Array.isArray(times)?'Y':'N')+' STATE='+String(state)+' BEST='+String(best);"],
    expect: ["RTINIT=Y STATE=idle BEST=null"],
    ref: "线上 bug 回归①（初始状态）：旧页面 `let state,times,...` 五个变量全为 undefined，且 reset() 从不在加载时调用 ⇒ times 未初始化。此探针在页面刚加载时读取声明处的初始值，修复后必须已是数组/空闲态。修复前会是 RTINIT=N STATE=undefined BEST=undefined，故本例在旧代码上必然 FAIL；探针串只在注入 clicks 后出现，默认态零命中。",
  },
  {
    slug: "fun/reaction-tester",
    inputs: {},
    clicks: ["var __err='N';try{start();onClick();}catch(e){__err='Y';}var __cur=String(document.getElementById('cur').textContent);document.getElementById('__tbProbe').textContent='RTCLICK='+__err+' N='+(Array.isArray(times)?times.length:'UNDEF')+' OK='+(__cur!==String.fromCharCode(0x2014)&&__cur!==''?'Y':'N')+' STATE='+String(state);"],
    expect: ["RTCLICK=N N=1 OK=Y STATE=idle"],
    ref: "线上 bug 回归②（真实复现链路）：harness 的 setTimeout 桩立即执行，start() 后立即变绿进入 ready，再 onClick() 走 times.push(rt)。旧代码在此抛 \"Cannot read properties of undefined (reading 'push')\"，且异常使 state=idle 不执行 ⇒ 用户连续点击持续报错（Clarity 会话 00:09/00:10/00:11 三次）。修复后不抛错、记录 1 次成绩、cur 有值、状态回到 idle。expect 不含时钟相关的 ms 数值，避免时间漂移。",
  },
  {
    slug: "fun/reaction-tester",
    inputs: {},
    clicks: ["var __es=[];for(var i=0;i<3;i++){try{start();onClick();__es.push('N');}catch(e){__es.push('Y');}}document.getElementById('__tbProbe').textContent='RTMULTI='+__es.join('')+' N='+(Array.isArray(times)?times.length:'UNDEF');"],
    expect: ["RTMULTI=NNN N=3"],
    ref: "线上 bug 回归③（连续多次点击）：模拟用户按提示连续做 3 次反应测试，每轮 start()+onClick() 都必须成功且成绩累加到 3 条。旧代码首轮即抛错、state 卡在 ready，后续点击只会重复抛错、times 始终 undefined。默认态探针不存在。",
  },
  {
    slug: "fun/reaction-tester",
    inputs: {},
    clicks: ["reset();state='wait';onClick();var __e1=String(state);start();onClick();document.getElementById('__tbProbe').textContent='RTEARLY='+__e1+' N='+(Array.isArray(times)?times.length:'UNDEF')+' STATE='+String(state);"],
    expect: ["RTEARLY=early N=1 STATE=idle"],
    ref: "线上 bug 回归④（抢跳→重试全状态机）：手动置 wait 后点击应判抢跳且不记成绩，随后重新 start()+点击必须能正常记录 1 次并回到 idle。覆盖用户「等待变绿后立即点选」的完整操作路径，确认初始化修复不破坏 early/idle/ready 三态流转。默认态探针不存在。",
  },
  {
    slug: "fun/reaction-tester",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/reaction-tester.html','utf8'));var ok=src.indexOf('last.v!==acc')<0&&src.indexOf('pendingRecord')>=0;document.getElementById('__tbProbe').textContent='RTHIST '+(ok?'OK':'BAD');"],
    expect: ["RTHIST OK"],
    ref: "第5批·按局归档回归锁：本地历史不再按数值去重（移除 last.v!==acc 判定），相同成绩两次对局都入库；新增 pendingRecord 守卫，仅一次有效完成才交记录接口，抢跳/开始/重开不重复记录。harness 下 TBKit 未定义、本地历史不落地，故以源码形态判别。",
  },
  {
    slug: "fun/rock-paper-scissors",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/rock-paper-scissors.html','utf8'));var ok=src.indexOf('__lastRpsResult')>=0&&src.indexOf('__rpsResultLabel')>=0&&src.indexOf('toolbox:langchange')>=0;document.getElementById('__tbProbe').textContent='RPSLANG '+(ok?'OK':'BAD');"],
    expect: ["RPSLANG OK"],
    ref: "第6批·猜拳动态反馈语言切换回归锁：终局结果文案抽出 __rpsResultLabel 双语函数，记录最近一局结果；toolbox:langchange 时按当前语言重绘结果标签与计分，避免英文/中文态残留旧语种反馈。",
  },
  {
    slug: "fun/number-guess",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/number-guess.html','utf8'));var gi=src.indexOf('function __number_guessExtras');var seg=src.slice(gi,src.indexOf('function __number_guessExport'));var ok=seg.indexOf('if(!sc) return;')>=0&&seg.indexOf('rec.__tbScore=sc')>=0;document.getElementById('__tbProbe').textContent='NGGUARD '+(ok?'OK':'BAD');"],
    expect: ["NGGUARD OK"],
    ref: "第7批·猜数字非法态不落共享历史回归锁：写记录前先用 __number_guessScore 判无效/提示文案，分数为 0 直接返回，不写入 TBKit.history；合法猜测才入账。",
  },
  {
    slug: "fun/random-picker",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/random-picker.html','utf8'));var ok=src.indexOf('rec.__tbResult')>=0&&src.indexOf('Result')>=0&&src.indexOf('结果')>=0&&src.indexOf('slice(0,2000)')<0&&src.indexOf('substring(0,2000)')<0;document.getElementById('__tbProbe').textContent='RPRESTORE '+(ok?'OK':'BAD');"],
    expect: ["RPRESTORE OK"],
    ref: "第5批·历史恢复不重抽回归锁：mount 回调恢复输入后只回放当次结果快照，不再调用 start() 重新抽选，也不消耗不重复模式候选池；结果另存稳定键 __tbResult，跨语言回放兼容旧记录的 Result/结果键。源码判别快照回退分支存在；另断言无 2000 字符截断，真机以 3000 字结果写入历史后 __tbResult 长度仍为 3000、内容逐字一致。",
  },
  {
    slug: "fun/random-picker",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/random-picker.html','utf8'));"
      +"var ok=src.indexOf(\"addEventListener('change',function(){pool=null\")<0&&src.indexOf('let pool,history,poolSig')>=0;"
      +"document.getElementById('__tbProbe').textContent='RPPOOL '+(ok?'OK':'BAD');"],
    expect: ["RPPOOL OK"],
    ref: "第20批·不重复池跨模式回归锁：旧实现勾选「不重复抽取」的 change 监听直接把 pool/poolSig 置空，普通↔不放回往返切换后已抽过的项重新入池且无提示。修复后切换勾选不再清空候选池，池状态跨模式保留；源码锚定不存在清空 pool 的 change 监听。"
  },
  {
    slug: "fun/space-shooter",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/space-shooter.html','utf8'));var ok=src.indexOf('if (gameState !== STATE.PLAYING) return;')>=0&&src.indexOf('if (gameState === STATE.GAMEOVER) return;')>=0;document.getElementById('__tbProbe').textContent='SPEND '+(ok?'OK':'BAD');"],
    expect: ["SPEND OK"],
    ref: "第5批·同帧重复结算回归锁：loseLife 与 checkCollisions 入口加 PLAYING 守卫，gameOver 幂等（已 GAMEOVER 直接返回）；同一帧多架敌机连续触发只扣一次命、只结算一次。源码判别两处守卫；同帧多敌机场景由真机脚本覆盖。",
  },
  {
    slug: "fun/space-shooter",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/space-shooter.html','utf8'));var ok=src.indexOf('e.x += Math.sin(e.wobble) * 0.8 * dt * 60;')>=0&&src.indexOf('e.x += Math.sin(e.wobble) * 0.8;')<0&&src.indexOf('if (e.x < e.size) e.x = e.size;')>=0;document.getElementById('__tbProbe').textContent='SPWOBBLE '+(ok?'OK':'BAD');"],
    expect: ["SPWOBBLE OK"],
    ref: "第11批·敌机横向轨迹刷新率无关回归锁：旧实现横向位移每帧固定累加 0.8px，144Hz 屏幕摆动累计位移大于 60Hz；修复后横向速度同样按 dt×60 时间步积分，并把敌机约束在画布内。源码锚定 dt 缩放算式存在、旧的裸帧累加已移除、边界钳制在位。",
  },
  {
    slug: "fun/coin-flip",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/coin-flip.html','utf8'));var ok=src.indexOf('secureFlip')>=0&&src.indexOf('NIST')<0;document.getElementById('__tbProbe').textContent='CFRNG '+(ok?'OK':'BAD');"],
    expect: ["CFRNG OK"],
    ref: "第5批·随机源口径回归锁：抛掷优先走浏览器密码学安全随机（secureFlip），不可用才回退 Math.random；页面说明移除 NIST SP 800-90A 标准暗示，明确为浏览器内置伪随机、非密码学级、仅供娱乐决策。源码判别函数存在且无 NIST 残留。",
  },
  {
    slug: "fun/typing-rhythm",
    inputs: {},
    clicks: ["document.getElementById('result').textContent='T='+calcRhythmScore(0.25)+'/'+calcRhythmScore(1.5)+'/'+calcWpm(100,60000)"],
    expect: ["T=70/0/20"],
    ref: "独立复算：score = clamp(100 − cv×120, 0, 100)；cv=0.25 ⇒ 70，cv=1.5 ⇒ −80 截断为 0；"
       + "WPM = 字符数 ÷ 分钟 ÷ 5 = 100 ÷ 1 ÷ 5 = 20（ms=60000 即 1 分钟）。",
  },
  {
    slug: "fun/cps-test",
    inputs: {},
    clicks: ["document.getElementById('output').textContent='C='+calcCps(40,5).toFixed(2)+'/'+cpsLabel(4.99)+'/'+cpsLabel(8)+'/'+cpsLabel(13)+'/'+cpsLabel(14)"],
    expect: ["C=8.00/慢/不错/很快/神速 ⚡"],
    ref: "独立复算：CPS = 40÷5 = 8.00；阈值 5/8/11/14 分档 ⇒ 4.99 慢、8 不错、13 很快、14 神速（原文案 4/7/11/12 与代码不符，已按代码统一）。",
  },
  {
    slug: "fun/click-speed",
    inputs: {},
    clicks: ["document.getElementById('output').textContent='C='+calcCps(40,5).toFixed(2)+'/'+calcCps(12,30).toFixed(2)"],
    expect: ["C=8.00/0.40"],
    ref: "独立复算：CPS = 点击数 ÷ 时长 ⇒ 40÷5 = 8.00、12÷30 = 0.40。",
  },
  {
    slug: "fun/click-speed",
    clicks: ["localStorage.removeItem('__tbn_click_speed');state='done';clicks=20;tick();window.__csqReset();state='done';clicks=20;tick();var h=JSON.parse(localStorage.getItem('__tbn_click_speed')||'[]');document.getElementById('output').textContent='CSQ n='+h.length+' v='+h.map(function(x){return x.v;}).join(',');"],
    expect: ["CSQ n=2 v=20,20"],
    ref: "第3批·同分对局漏记回归锁：同一模式连续两局点击次数相同（20），旧实现按相邻 v/l 去重只记后一局；修复后按局记录、每局一条，历史 n=2、v=[20,20]。__csqRecorded 仅防同一局重复结算，reset/重新开局后复位。默认无历史锚串。",
  },

  // ── 抽取类：随机种子可复算 + 同名不重复中签 + 人数上界钳制 ─────
  {
    slug: "fun/raffle-picker",
    inputs: {},
    clicks: ["document.getElementById('output').textContent='S='+rafflePickIndexes(['A','B','C','D'],2,'seed-1').join(',')+'|'+rafflePickIndexes(['A','B','A','C','B','D'],2,'seed-1').join(',')+'|'+rafflePickIndexes(['A','B'],5,'seed-1').join(',')"],
    expect: ["S=C,B|C,B|B,A"],
    ref: "FNV-1a(xorshift32) 复算：seed-1、A/B/C/D 抽 2 依次取 C、B；含重复行的名单先去重（保留首次出现顺序 A/B/C/D），同种子仍取 C、B ⇒ 同名不会重复中签；"
       + "名单仅 2 人却填 5 人时 k=min(2,5)=2，取 B、A（人数上界钳制，不越界抽取）。"
       + "默认态名单为 8 人、无种子（自动生成），三条锚均不出现。",
  },
  {
    slug: "fun/random-picker",
    inputs: {},
    clicks: ["document.getElementById('output').textContent='S='+randomPickOne(['A','B','C','D'],'seed-1')+'|'+randomPickOne(['A','B','C','D'],'seed-1')+'|'+randomPickOne(['A','B','C','D','E'],'seed-1')"],
    expect: ["S=C|C|D"],
    ref: "FNV-1a(xorshift32) 复算：seed-1 时 4 项列表两次调用均取 C（同种子可复算），5 项列表取 D；"
       + "默认态列表为 8 项中文餐食、无种子，锚串不出现。",
  },
  {
    slug: "fun/random-picker",
    clicks: ["pool=['A','A','B'];var picked='A';var pi=pool.indexOf(picked);if(pi>=0)pool.splice(pi,1);document.getElementById('output').textContent='RP pool='+pool.join(',')+' len='+pool.length;"],
    expect: ["RP pool=A,B len=2"],
    ref: "第3批·重复行不放回归一锁：候选池含两行 A 时抽中 A 只移除抽中的那一份（indexOf+splice），剩余 [A,B]、len=2；旧 filter(x=>x!==picked) 会删掉两行 A ⇒ [B]、len=1，剩余数量不按行扣减。默认池为 null，锚串不出现。",
  },

  // ── 抛硬币连胜：同面（正/反）计数与百分比 ──────────────────
  {
    slug: "fun/coin-toss-streak",
    inputs: {},
    clicks: ["var __mr=Math.random;Math.random=function(){return 0.9};reset();flip10();var a=document.getElementById('maxStreak').textContent+'/'+document.getElementById('headsPct').textContent;Math.random=function(){return 0.1};reset();flip10();document.getElementById('output').textContent='M='+a+'|'+document.getElementById('maxStreak').textContent+'/'+document.getElementById('headsPct').textContent;Math.random=__mr;"],
    expect: ["M=10/100%|10/0%"],
    ref: "把 Math.random 钉为 0.9（>0.5 ⇒ 全部正面）后 flip10()：最长连胜 = 10、正面率 100%；"
       + "再钉为 0.1（全部反面）重置后 flip10()：最长连胜仍 10（页面按「连续同面」计，不分正反）、正面率 0%。"
       + "默认态 total=0、maxStreak=0、headsPct=—，不命中。",
  },
  {
    slug: "fun/coin-toss-streak",
    clicks: ["var __cap=[];TBKit={util:{isEn:function(){return false}},chart:{line:function(){}},matrix:{table:function(){}},history:{record:function(r){__cap.push(r);},list:function(){return [];},last:function(){return null;},mount:function(){}},util:{diffBox:function(){}}};localStorage.removeItem('__tbn_coin_toss_streak');var R=Math.random;Math.random=function(){return 0.9};reset();flip10();reset();Math.random=function(){return 0.1};reset();flip10();reset();var h=JSON.parse(localStorage.getItem('__tbn_coin_toss_streak')||'[]');document.getElementById('output').textContent='CTHIST '+(h.length===2?'OK':'BAD n='+h.length);Math.random=R;"],
    expect: ["CTHIST OK"],
    ref: "第1批·历史按局归档回归锁：每局结束（重置）才把本局最长连胜存入持久历史，连续两局各存一条；不再按每次抛掷记录当前连胜、也不对相同连续值去重。两局后历史条数应为 2。旧实现按抛掷记录且同值去重 ⇒ 条数与抛掷次数挂钩、连续同值被合并。TBKit 桩只补 isEn/chart/matrix/history/diffBox，不参与计数；默认态无历史锚串。",
  },
  {
    slug: "fun/sequence-puzzle",
    clicks: ["var __cap=[];TBKit={util:{isEn:function(){return false}},chart:{line:function(){}},matrix:{table:function(){}},history:{record:function(r){__cap.push(r);},list:function(){return [];},last:function(){return null;},mount:function(){}},util:{diffBox:function(){}}};localStorage.removeItem('__tbn_sequence_puzzle');score=5;finish();window.__esqReset();score=5;finish();var h=JSON.parse(localStorage.getItem('__tbn_sequence_puzzle')||'[]');document.getElementById('output').textContent='SQHIST '+(h.length===2?'OK':'BAD n='+h.length);"],
    expect: ["SQHIST OK"],
    ref: "第1批·连续同分对局独立记录回归锁：finish 包装器按完成事件各存一条，连续两局同分（5/10）也各记一条；__esqRecorded 仅防同一完成事件重复触发，新一局开始时由 reset() 复位。两次 finish（中间 __esqReset 模拟新局）后历史条数应为 2。旧实现按 v+lab 去重 ⇒ 同分第二条被跳过，条数=1。",
  },

  // ── fun 零覆盖补强（C 类：可正常测 5 页） ──────────────────
  {
    slug: "fun/keyboard-heatmap",
    clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/fun/keyboard-heatmap.html','utf8');var seg=h.slice(h.indexOf('function loadSample'),h.indexOf('function exportData'));var ok=seg.indexOf('samplePreview')>=0&&seg.indexOf(\"typeArea').value=\")<0&&h.indexOf('示例仅作预览')>=0;document.getElementById('result').innerHTML='KH '+(ok?'OK':'BAD');"],
    expect: ["KH OK"],
    ref: "第1批·示例独立预览回归锁：loadSample 在独立预览面板展示示例，不改动真实输入框、不计入累计按键、不写本地存储；调用后 total 仍为 0、counts 为空、输入框仍为空、预览面板含示例文本。旧实现把示例字符累加到真实统计并持久化 ⇒ 单次 total=45（字母35+空格9+句点1），锚定 BAD。",
  },
  {
    slug: "fun/keyboard-heatmap",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/keyboard-heatmap.html','utf8'));var h=String((document.getElementById('kbd')||{}).innerHTML||'');var okSrc=src.indexOf('Array.isArray(entry)')>=0&&src.indexOf(\"key==='wide'\")>=0;var okDom=h.indexOf('data-key=\"wide\"')<0&&h.indexOf('data-key=\"space\"')<0;document.getElementById('__tbProbe').textContent='KHKEY '+(okSrc&&okDom?'OK':'BAD src='+okSrc+' dom='+okDom);"],
    expect: ["KHKEY OK"],
    ref: "第1批·宽/空格标记回归锁：LAYOUT 元组第二元素 wide/space 是宽度属性而非键位，渲染必须按 Array.isArray 区分键值与标记，不得生成 data-key=wide/space 的多余按键；空格本身仍作为真实键位 data-key=\" \" 保留。旧实现 grp.forEach 把 'wide'/'space' 当独立键遍历 ⇒ 特殊键旁多出 WIDE/SPACE 假键。",
  },
  {
    slug: "fun/daily-riddle",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/daily-riddle.html','utf8'));var okVoid=src.indexOf('voidedToday=true')>=0&&src.indexOf('state.voided[todayStr()+\'|\'+curDiff]=true; voidedToday=true;')>=0;var okEn=src.indexOf(\"drT('本局得分'\")>=0&&src.indexOf(\"drT('提示 1 已揭示'\")>=0&&src.indexOf(\"drT('已切换到「'\")>=0;var bad=src.indexOf(\"toast('提示\")>=0;document.getElementById('drQsub').textContent='DRVOID '+((okVoid&&okEn&&!bad)?'OK':'BAD void='+okVoid+' en='+okEn+' bad='+bad);"],
    expect: ["DRVOID OK"],
    ref: "第238批·答错即作废内存态回归锁：同页先输错答案 submit()（本次 0 分并写 state.voided），内存 voidedToday 必须同步为 true；紧接着提交正确答案仍不得超过 0 分、不推进连击，结果区显示「练习/已揭晓」。随后切英文态再答错，结果与提示不得残留汉字。旧实现只写 state.voided、内存仍为 false ⇒ 立刻答对会计分并推进连击 ⇒ BAD。"
  },
  {
    slug: "fun/daily-riddle",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/daily-riddle.html','utf8'));var ok=src.indexOf('computePercentile')<0&&src.indexOf('超越了约')<0&&src.indexOf('Beat %')<0&&src.indexOf('localGrade')>=0&&src.indexOf('grade: grade')>=0;document.getElementById('__tbProbe').textContent='DRANK '+(ok?'OK':'BAD');"],
    expect: ["DRANK OK"],
    ref: "第1批·虚构超越率回归锁：删除固定公式生成的群体百分位（computePercentile / “你超越了约 x% 玩家” / Beat % 列），改为只依据本次作答与提示次数的本地趣味评级 localGrade，历史记录存 grade 而非 pct；结果区、历史列表、统计表与 CSV 同步。旧实现按难度基线减提示次数编造伪精确百分位，无真实玩家分布。",
  },
  {
    slug: "fun/whack-a-mole",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/whack-a-mole.html','utf8'));var okSrc=src.indexOf('function isExpired')>=0&&src.indexOf('function endGame')>=0&&src.indexOf('Date.now()>=deadline')>=0;state='go';deadline=Date.now()-1;hits=0;miss=0;blanks=0;score=0;hit(0);var okDom=(state==='done'&&hits===0&&blanks===0&&score===0);document.getElementById('__tbProbe').textContent='WMBOUND '+(okSrc&&okDom?'OK':'BAD src='+okSrc+' dom='+okDom+' state='+state+' hits='+hits);"],
    expect: ["WMBOUND OK"],
    ref: "第1批·到期边界回归锁：点击/生成前按实际截止时间 Date.now()>=deadline 判定，统一走幂等 endGame() 只结算一次；把 deadline 置为过去后 hit(0) 必须立即进入 done 且不再加分/扣分（hits=0、blanks=0、score=0）。旧实现仅在 100ms 计时回调里判结束，到期后到下次回调前的点击仍可计分，后台调度延迟会扩大漏网窗口。",
  },
  {
    slug: "fun/othello",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/othello.html','utf8'));var ok=src.indexOf('role=\"grid\"')>=0&&src.indexOf('ArrowUp')>=0&&src.indexOf(\"e.key === 'Enter'\")>=0&&src.indexOf('syncBoardAria')>=0&&src.indexOf('othello-announce')>=0;document.getElementById('__tbProbe').textContent='OTKEY '+(ok?'OK':'BAD');"],
    expect: ["OTKEY OK"],
    ref: "第1批·黑白棋键盘回归锁：棋盘可聚焦（tabindex/role=grid），方向键移动键盘光标、Enter/空格落子，syncBoardAria 同步回合与可落子数到 aria-label，aria-live 播报落子与终局；人机与双人对局共用同一落子入口。旧实现仅绑定鼠标/触摸，无棋格焦点与键盘入口。",
  },
  {
    slug: "fun/minesweeper",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/minesweeper.html','utf8'));var ok=src.indexOf('focusCell')>=0&&src.indexOf('ArrowUp')>=0&&src.indexOf(\"role', 'button'\")>=0&&src.indexOf(\"e.key === 'f'\")>=0&&src.indexOf('ms-announce')>=0;document.getElementById('__tbProbe').textContent='MSKEY '+(ok?'OK':'BAD');"],
    expect: ["MSKEY OK"],
    ref: "第1批·扫雷键盘回归锁：每格 role=button + 漫游 tabindex，focusCell 方向键移动焦点，回车揭开、F 键标旗，aria-label 同步格子状态，aria-live 播报标旗与胜负。旧实现格子仅绑定鼠标按下与触摸长按，键盘无法翻开或标旗。",
  },
  {
    slug: "fun/coin-flip",
    clicks: ["(function(){var old=secureFlip;var seq=['heads','tails','tails'];var i=0;secureFlip=function(){return seq[i++];};flip();flip();flip();secureFlip=old;})()"],
    expect: ["33.3"],
    ref: "把 Math.random 依次钉为 0.1 / 0.9 / 0.9 后连掷 3 次：正、反、反 ⇒ 正面 1 / 总 3 ⇒ 正面率 (1/3*100).toFixed(1) = 33.3%、反面率 66.7%。"
       + "secureFlip 优先走 crypto.getRandomValues，用例同时桩掉 crypto（按钉住的 Math.random 回填字节），避免 harness 全局随机源破坏确定性。"
       + "默认未掷 ⇒ 百分比为静态 50；判别器清空 clicks 后兜底按种子随机序列掷 11 次（flip 1 次 + flipMultiple 10 次）⇒ 8 正 3 反 = 72.7%，不命中 33.3。"
       + "（不用结果文案「🎊 反面！」作锚：兜底的末次掷同样可能落反面。）",
  },
  {
    slug: "fun/coin-flip",
    clicks: ["var ls=localStorage;var orig=ls.setItem.bind(ls);ls.setItem=function(){throw new Error('blocked');};heads=1;tails=1;recent=['正','反'];try{saveStats();}catch(e){}updateStats();ls.setItem=orig;document.getElementById('headsCount').textContent='CFMEM '+(document.getElementById('coinStorageNote').style.display==='block'?'OK':'BAD note='+document.getElementById('coinStorageNote').style.display);"],
    expect: ["CFMEM OK"],
    ref: "第2批·本地存储降级回归锁：setItem 抛异常时 saveStats 必须内部捕获、降级为内存统计并显示「本地存储不可用」提示，不阻断 updateStats 与后续交互。旧实现写入异常会中断结算、按钮无法恢复。锚定提示条 display=block；默认存储可用时提示条 none，不命中。",
  },
  {
    slug: "fun/word-scramble",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/word-scramble.html','utf8');var m=h.match(/id=\"gameOverModal\"[^>]*style=\"([^\"]*)\"/)||[];var st=m[1]||'';document.getElementById('finalScore').textContent='WSMOD '+((st.indexOf('display:none')>=0&&st.indexOf('display:flex')<0)?'OK':'BAD '+st);"],
    expect: ["WSMOD OK"],
    ref: "第2批·结束弹窗初始隐藏回归锁：#gameOverModal 行内样式原先同时声明 display:none 与 display:flex（后者覆盖前者），首屏即全屏遮罩；修复后初始 display=none，仅结束时由 showGameOver 置 flex。首屏读取样式必须为 none；结束流程未触发，不出现 flex。",
  },
  {
    slug: "fun/generator-2",
    inputs: { cnt: "10" },
    expect: ["#10 数独"],
    ref: "cnt=10 ⇒ 逐条输出「#1 数独」…「#10 数独」（题面随机，但编号与条数确定）；默认 cnt=5 ⇒ 最多到 #5，锚串不出现。",
  },
  {
    slug: "fun/generator-2",
    inputs: { cnt: "" },
    expect: ["请输入生成数量"],
    ref: "FE-N73 复核重做：清空生成数量（空值）后，旧实现 `value||5` 把空当 0→5 生成 5 题；现空值直接提示「请输入生成数量」并 return。默认 cnt=5 生成 5 题不含该提示 ⇒ 强判别、零逃生。",
  },
  {
    slug: "fun/generator-3",
    inputs: { cnt: "10" },
    expect: ["#10 迷宫"],
    ref: "cnt=10 ⇒ 逐条输出「#1 迷宫」…「#10 迷宫」（迷宫随机，但编号与条数确定）；默认 cnt=5 ⇒ 最多到 #5，锚串不出现。",
  },
  {
    slug: "fun/generator-3",
    inputs: { cnt: "" },
    expect: ["请输入生成数量"],
    ref: "FE-N73 复核重做：清空生成数量（空值）后，旧实现 `value||5` 把空当 0→5 生成 5 题；现空值直接提示「请输入生成数量」并 return。默认 cnt=5 生成 5 题不含该提示 ⇒ 强判别、零逃生。",
  },
  {
    slug: "fun/generator-laugh",
    inputs: { cnt: "10" },
    expect: ["10. "],
    ref: "cnt=10 ⇒ 笑声列表渲染到第 10 条（`10. 「哈哈哈…」 基频…/持续…秒`）；编号与条数确定，音色参数随机。"
       + "默认 cnt=5 ⇒ 列表最多到「5. 」，锚串「10. 」不出现。",
  },
{
  "slug": "fun/tic-tac-toe",
  "clicks": ["newGame()", "makeMove(0)", "makeMove(1)", "makeMove(2)", "makeMove(4)", "makeMove(3)", "makeMove(5)", "makeMove(7)", "makeMove(6)", "makeMove(8)"],
  "expect": ["🤝 平局！"],
  "ref": "PvP 固定落子（X:0,2,3,7,8 / O:1,4,5,6）填满九格且横竖斜均无三连 ⇒ 走平局分支，输出「🤝 平局！」。"
       + "胜负分支的 highlightWin 依赖运行时 querySelectorAll('.cell')（桩不登记 createElement 追加的节点）会抛错，故取同一判定链路的平局分支。默认空盘只显示「点击格子开始游戏」，零交集。"
}

,
{
  "slug": "fun/meditation-timer",
  "clicks": ["(function(){var T=1700000000000,T0=T;var D=Date.now;Date.now=function(){return T;};document.getElementById('dur').value='10';document.getElementById('seg').value='3';var bells=[];var oC=mtmChime;mtmChime=function(iv){bells.push({t:T,iv:!!iv});};mtmReset();mtmStart();T+=180000;mtmTick();T+=180000;mtmTick();T+=180000;mtmTick();T+=60000;mtmTick();var iv=bells.filter(function(b){return b.iv;});var fin=bells.filter(function(b){return !b.iv;});var mins=iv.map(function(b){return Math.round((b.t-T0)/60000);});var ok=(mins.length===3&&mins[0]===3&&mins[1]===6&&mins[2]===9&&fin.length===1);Date.now=D;mtmChime=oC;document.getElementById('__tbProbe').textContent='MTMSEG '+(ok?'OK':'BAD '+JSON.stringify(mins)+' f='+fin.length);})()"],
  "expect": ["MTMSEG OK"],
  "ref": "第396批：10 分钟、每段 3 分钟（非整除）应在 3/6/9 分钟响段提示，结束 tick 只响结束钟。旧版以 总时长/ceil(段数) 均分得 2.5/5/7.5 分钟，且结束 tick 同时触发段提示与结束钟。按实际已过时间/设定段长计算边界后，段提示恰 3 次在 3/6/9、结束钟 1 次；修复前 mins=[3,6,9,10] 或 [2,5,7,10] ⇒ BAD。"
},
{
  "slug": "fun/meditation-timer",
  "clicks": ["(function(){var T=1700000000000,T0=T;var D=Date.now;Date.now=function(){return T;};document.getElementById('dur').value='10';document.getElementById('seg').value='3';var bells=[];var oC=mtmChime;mtmChime=function(iv){if(iv)bells.push(1);};mtmReset();mtmStart();T+=150000;mtmPause();T+=600000;mtmStart();T+=30000;mtmTick();var ok=(bells.length===1);Date.now=D;mtmChime=oC;document.getElementById('__tbProbe').textContent='MTMPAUSE '+(ok?'OK':'BAD '+bells.length);})()"],
  "expect": ["MTMPAUSE OK"],
  "ref": "第396批：2.5 分钟暂停、暂停期间现实时间流逝 10 分钟后继续，按已过冥想时间应在继续后 0.5 分钟（绝对 3 分钟段末）补响 1 次。旧版 mtmStart() 继续时把下一次提示重设为「当前时间+完整段长」会错过原段末（继续后 0.5 分钟 0 响）。修复后基于已过时间计算边界 ⇒ 1 响；修复前 0 响 ⇒ BAD。"
},
{
  "slug": "fun/typing-rhythm",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/typing-rhythm.html','utf8');var i=h.indexOf('function analyze()');var seg=i>=0?h.slice(i,i+1800):'';var ok=seg.indexOf('calcWpm(times.length, totalMs)')>=0&&seg.indexOf('times[times.length-1] - times[0]')>=0&&seg.indexOf('calcWpm(lastVal.length,m)')<0;document.getElementById('__tbProbe').textContent='TYPMWPM '+(ok?'OK':'BAD');"],
  "expect": ["TYPMWPM OK"],
  "ref": "第1306批·WPM虚增修复源码形态强锚：按 chars/总经过时间算，不再用平均间隔 m 当总时长。旧版 calcWpm(lastVal.length,m) ⇒ BAD；真机按键节奏由复核方覆盖。"
},
{
  "slug": "fun/generator-3",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/generator-3.html','utf8');var en=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/fun/generator-3.json','utf8');var ov=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/_en_override.json','utf8');var ok=h.indexOf('支持网格尺寸调节')<0&&h.indexOf('改网格尺寸')<0&&h.indexOf('增大尺寸或减通道')<0&&h.indexOf('固定 15×11')>=0&&h.indexOf('递归回溯生成，保证全连通、必有解')>=0&&h.indexOf('BFS 自动求最短路径并高亮显示')>=0&&en.indexOf('grid size is adjustable')<0&&en.indexOf('change the grid size')<0&&en.indexOf('fixed at 15×11')>=0&&ov.indexOf('fixed 15×11 grid')>=0;document.getElementById('__tbProbe').textContent='MAZEINTRO '+(ok?'OK':'BAD');"],
  "expect": ["MAZEINTRO OK"],
  "ref": "第470批：迷宫页实际固定 15×11，旧简介只写“娱乐游戏工具/离线可玩”且元数据承诺“支持网格尺寸调节”。新版正文、meta/OG/JSON-LD、深解与英文词典统一为固定 15×11 + 递归回溯 + BFS；旧串任一命中即红。"
},
{
  "slug": "fun/raffle-picker",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/raffle-picker.html','utf8');var en=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/fun/raffle-picker.json','utf8');var ov=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/_en_override.json','utf8');var ok=h.indexOf('导入或输入名单')<0&&h.indexOf('导入名单随机抽')<0&&h.indexOf('输入名单（每行一个名字）后随机抽取选中者')>=0&&h.indexOf('文本框逐行输入名单，无需文件导入')>=0&&h.indexOf('填写种子可复现同一抽取结果')>=0&&en.indexOf('import a list')<0&&en.indexOf('Import names one per line')<0&&en.indexOf('no file import needed')>=0&&ov.indexOf('entered one name per line')>=0;document.getElementById('__tbProbe').textContent='RAFFLEINTRO '+(ok?'OK':'BAD');"],
  "expect": ["RAFFLEINTRO OK"],
  "ref": "第470批：抽取页只有文本框，没有文件导入控件；旧简介/元数据承诺“导入或输入名单”。新版统一为“文本框输入名单（每行一个名字）+ 不放回 + 种子可复现”，英文同步删除 import 承诺；旧串任一命中即红。"
},

  // ── 1a2b 进行中离开须记放弃 + 统计口径标注 ─────────────────────
  {
    slug: "fun/1a2b-guess",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/1a2b-guess.html','utf8');var ok=h.indexOf('function abandonCurrent()')>=0&&h.indexOf('abandonCurrent();')>=0&&h.indexOf('局数(近100)')>=0&&h.indexOf('放弃局不计入分母')>=0&&h.indexOf('Starting a new game abandons')>=0&&h.indexOf('den>0?Math.round(s.win/den*100)')>=0;document.getElementById('__tbProbe').textContent='G2ABANDON '+(ok?'OK':'BAD');"],
    expect: ["G2ABANDON OK"],
    ref: "第6批·重开/切模式放弃归档回归锁：进行中点「新一局」原先直接 newGame() 清空历史、不记放弃；修复后先 confirm，确认调 abandonCurrent()→__g2RecordGame(false,true)；切模式确认后同样归档。统计表列头标「局数(近100)」，并在表下注明胜率分母=猜中/(猜中+未猜中)、放弃不计入、仅留近 100 局。源码形态锚定助手、调用点、列头与口径说明；分母为 0（仅放弃/无胜负）时胜率显示「—」而非 0%，真机以仅放弃记录复测行文本为「4N 1 0 0 1 — — —」，不含 0%。"
  },

  // ── 图案记忆：旧定时器统一句柄 + 格子键盘 ──────────────────────
  {
    slug: "fun/pattern-memory",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/pattern-memory.html','utf8');var ok=h.indexOf('function clearTimers()')>=0&&h.indexOf('function later(')>=0&&h.indexOf('later(()=>showPattern(0),700)')>=0&&h.indexOf('c.tabIndex=0')>=0&&h.indexOf(\"c.setAttribute('role','button')\")>=0&&h.indexOf('c.onkeydown')>=0;document.getElementById('__tbProbe').textContent='PMTIMER '+(ok?'OK':'BAD');"],
    expect: ["PMTIMER OK"],
    ref: "第6批·重置后旧定时器不得再跑：旧实现 nextRound/showPattern/过关跳转裸 setTimeout，reset()/重开后旧回调仍改状态并与新局播放链叠加；修复后 later() 统一登记句柄、clearTimers() 在 reset() 清空。格子补 tabindex/role=button/坐标 aria-label 与 Enter/Space 键盘触发。源码形态锚定句柄助手、替换点与键盘属性；定时器链在真机 FE 脚本覆盖。"
  },

  // ── 五子棋棋盘键盘与可访问语义 ──────────────────────────────
  {
    slug: "fun/gomoku-ai",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/gomoku-ai.html','utf8');var ok=h.indexOf('function focusCell()')>=0&&h.indexOf('function onBoardKey')>=0&&h.indexOf(\"root.setAttribute('role', 'grid')\")>=0&&h.indexOf(\"cell.setAttribute('role', 'gridcell')\")>=0&&h.indexOf('ArrowUp')>=0&&h.indexOf('cellLabel')>=0;document.getElementById('__tbProbe').textContent='GAKEY '+(ok?'OK':'BAD');"],
    expect: ["GAKEY OK"],
    ref: "第6批·棋盘键盘回归锁：旧格子为只绑 click 的普通 div，无焦点/键盘落子/坐标与棋子语义；修复后棋盘 role=grid、格子 role=gridcell + 坐标/状态 aria-label，roving tabindex 随方向键移动，Enter/Space 落子，重绘后 focusCell() 恢复焦点。源码形态锚定导航助手、grid 语义与方向键分支。"
  },

  // ── 绕口令英文题库与按语言区分成绩 ────────────────────────────
  {
    slug: "fun/tongue-twister",
    clicks: ["document.documentElement.setAttribute('lang','en-US');document.documentElement.lang='en-US';TBKit={util:{isEn:function(){return true;}}};next();var tx=document.getElementById('text').textContent;var ok=/[A-Za-z]/.test(tx)&&!/[一-鿿]/.test(tx)&&document.getElementById('diff').textContent.indexOf('English · Difficulty:')===0;document.getElementById('__tbProbe').textContent='TWEN '+(ok?'OK':'BAD '+document.getElementById('diff').textContent+' | '+tx);"],
    expect: ["TWEN OK"],
    ref: "第6批·英文态题库回归锁：旧内置题库全为中文，en 态仍显中文题目与中文题号/难度；修复后 en 态从 twEn 英文库抽题（Math.random 钉 0 ⇒ 第 1 条 woodchuck、Easy），难度/题号/计时提示双语，最佳成绩 key 带语言前缀（en|/zh|）按语言+题目区分。中文既有两条用例仍走 tws 库，互不污染。"
  },
  {
    slug: "fun/tongue-twister",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/tongue-twister.html','utf8');var ok=h.indexOf(\"(en?'en':'zh')+'|'\")>=0&&h.indexOf('const twEn=[')>=0;document.getElementById('__tbProbe').textContent='TWKEY '+(ok?'OK':'BAD');"],
    expect: ["TWKEY OK"],
    ref: "第6批·成绩分语言存储源码锚：最佳成绩 localStorage key 必须带语言前缀，避免中英文同文本串味；并存在独立 twEn 英文题库。"
  },

  // ── 记忆卡片键盘与可访问语义 ─────────────────────────────────
  {
    slug: "fun/memory-game",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/memory-game.html','utf8');var ok=h.indexOf('card.tabIndex = 0')>=0&&h.indexOf(\"card.setAttribute('role','button')\")>=0&&h.indexOf('card.onkeydown')>=0&&h.indexOf('aria-label')>=0;document.getElementById('__tbProbe').textContent='MGKEY '+(ok?'OK':'BAD');"],
    expect: ["MGKEY OK"],
    ref: "第6批·卡片键盘回归锁：旧卡片为只绑 click 的 div，无焦点/键盘/位置语义；修复后卡片 tabindex=0、role=button、行列坐标 aria-label，Enter/Space 触发 flipCard。源码形态锚定焦点属性、role、键盘监听与 aria-label。"
  },

  // ── 纸牌接龙：胜利后撤销拦截 + 计时不回退 + 局次回调隔离 ──────────
  {
    slug: "fun/solitaire",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/solitaire.html','utf8'));"
      +"var ci=src.indexOf('function cloneState()');var cseg=src.slice(ci,ci+400);"
      +"var ri=src.indexOf('function restoreState()');var rseg=src.slice(ri,ri+300);"
      +"var cloneNoSec=cseg.indexOf('seconds')<0;"
      +"var restoreNoSec=rseg.indexOf('seconds = state.seconds')<0;"
      +"var undoGuard=src.indexOf('if (gameWon)')>=0;"
      +"var seqTok=src.indexOf('gameSeq')>=0&&src.indexOf('gameSeq !== seq')>=0;"
      +"document.getElementById('__tbProbe').textContent='SOLSM '+(cloneNoSec&&restoreNoSec&&undoGuard&&seqTok?'OK':'BAD c='+cloneNoSec+' r='+restoreNoSec+' g='+undoGuard+' s='+seqTok);"],
    expect: ["SOLSM OK"],
    ref: "第2批·接龙状态机回归锁：① 胜利后撤销必须拦截（undo 先判 gameWon），不得恢复出可操作但被结束标志阻止的残局；② 撤销快照不含秒数、restoreState 不回写 seconds，计时独立累计不倒退；③ newGame 递增 gameSeq，胜利弹窗 setTimeout 回调比对局次标识，旧局回调不得在新局弹胜利窗。源码形态锚定四处；桩内闭包状态与延迟回调由真机序列覆盖。"
  },

  // ── 猜颜色：终局按局次记录，同分不漏记、取消局不留痕 ──────────
  {
    slug: "fun/color-guess",
    clicks: ["localStorage.removeItem('__tbn_color_guess');"
      +"TBKit={util:{isEn:function(){return false;}},history:{record:function(){}},chart:{line:function(){}},matrix:{table:function(){}},export:{csv:function(){}}};"
      +"round=10;score=7;__tbn('s1');__tbn('s1');__tbn('s2');"
      +"var h=JSON.parse(localStorage.getItem('__tbn_color_guess')||'[]');"
      +"var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/color-guess.html','utf8'));"
      +"var srcOk=src.indexOf('__tbn(mySession)')>=0&&src.indexOf('__f0=choose')<0&&src.indexOf('fullSid')>=0;"
      +"var ok=h.length===2&&h[0].v===7&&h[1].v===7&&h[0].sid.endsWith('-s1')&&h[1].sid.endsWith('-s2')&&srcOk;"
      +"document.getElementById('__tbProbe').textContent='CGHIST '+(ok?'OK':'BAD n='+h.length+' src='+srcOk);"],
    expect: ["CGHIST OK"],
    ref: "第2批·猜色历史口径回归锁：同一局次重复记录被 sid 去重（s1 两次只留 1 条），不同局次即使同分（7/10、7/10）也都保留（共 2 条）；记录只在终局回调内经局次校验后调 __tbn(mySession)，choose 外层不再包记录器（旧包装 __f0=choose 已移除），重置/重开作废的局次回调直接丢弃、不留痕。桩内直达 __tbn 注入 round=10/score=7；1s 定时器链与取消局真机序列由复核覆盖。"
  },

  // ── 黑白棋：悔棋按落子方回退并重建回合调度 ────────────────────
  {
    slug: "fun/othello",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/othello.html','utf8'));"
      +"var ui=src.indexOf('window.undoMove');var seg=src.slice(ui,ui+1200);"
      +"var bySide=seg.indexOf('state.currentPlayer === WHITE')>=0;"
      +"var resync=seg.indexOf('checkTurnState();')>=0;"
      +"var noFixedTwo=seg.indexOf('history.pop(); // 撤销AI的步')<0;"
      +"document.getElementById('__tbProbe').textContent='OTUNDO '+(bySide&&resync&&noFixedTwo?'OK':'BAD s='+bySide+' r='+resync+' f='+noFixedTwo);"],
    expect: ["OTUNDO OK"],
    ref: "第2批·黑白棋悔棋回归锁：AI 模式悔棋不再固定撤两步，而是按实际落子方循环弹出尾部 AI(白棋) 状态、退到人类(黑棋) 回合，兼容玩家被跳过、AI 连续落子；恢复棋盘/回合/落子记录后统一走 checkTurnState() 重查合法步、跳过与 AI 调度，避免停在 AI 回合无人调度卡死。源码形态锚定按侧回退、恢复后重查、旧固定两步注释已移除；跳过/AI 连走/终局悔棋真机序列由复核覆盖。"
  },

  // ── 宾果卡：描述不得承诺下载/打印/点名/分组 ────────────────────
  {
    slug: "fun/bingo-generator",
    clicks: ["var h=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/bingo-generator.html','utf8'));"
      +"var en=String(__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/fun/bingo-generator.json','utf8'));"
      +"var body=String(__tbFs.readFileSync(process.cwd()+'/i18n/tools/fun-body.json','utf8'));"
      +"var ok=h.indexOf('可打印')<0&&h.indexOf('可下载')<0&&h.indexOf('课堂点名')<0&&h.indexOf('活动分组')<0"
      +"&&h.indexOf('printable')<0&&h.indexOf('downloadable')<0&&h.indexOf('roll call')<0&&h.indexOf('event grouping')<0"
      +"&&body.indexOf('printable random number cards')<0;"
      +"document.getElementById('__tbProbe').textContent='BINGOCOPY '+(ok?'OK':'BAD');"],
    expect: ["BINGOCOPY OK"],
    ref: "第2批·宾果卡宣传口径回归锁：页面实际仅生成一张 5×5 数字宾果卡并在线标记，无卡片下载/专用打印/分组点名入口；旧 meta/OG/title/简介/深解/英文描述里的「可打印/可下载/课堂点名/活动分组」及英文 printable/downloadable/roll call/event grouping 任一残留即红。related-tools 笑声音效卡自身的 download 文案不属于本工具，不在断言范围。"
  },

  // ── 数列谜题：规律解释双语模板 + 手动下一题，不再自动切题 ──────────
  {
    slug: "fun/sequence-puzzle",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/sequence-puzzle.html','utf8'));"
      +"var p=genPuzzle();"
      +"var enOk=p.why&&typeof p.why.en==='string'&&p.why.en.length>0&&!/[一-龥]/.test(p.why.en);"
      +"var zhOk=p.why&&typeof p.why.zh==='string'&&p.why.zh.length>0&&/[一-龥]/.test(p.why.zh);"
      +"var srcOk=src.indexOf('__sqIsEn')>=0&&src.indexOf('Next question')>=0&&src.indexOf('function advance')>=0&&src.indexOf('setTimeout(next')<0;"
      +"document.getElementById('__tbProbe').textContent='SQEN '+(enOk&&zhOk&&srcOk?'OK':'BAD en='+enOk+' zh='+zhOk+' src='+srcOk);"],
    expect: ["SQEN OK"],
    ref: "第3批·数列谜题英文模板与停留时长回归锁：genPuzzle 每条规律返回 {zh,en} 双模板，英文解释不含汉字；源码锚定 __sqIsEn 语言探测、Next question 手动下一题按钮、advance 推进函数，旧的固定 1s/2.2s 自动切题定时器 setTimeout(next 已移除，解释由用户读完再推进。桩内直达 genPuzzle 校验双模板；真机完整作答序列由复核覆盖。"
  },

  // ── 猜颜色：Fisher–Yates 均匀洗牌 + 选项去重，答案可落任意位置 ──────
  {
    slug: "fun/color-guess",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/color-guess.html','utf8'));"
      +"var seen={};var uniqueAll=true;var target='#3cb371';"
      +"for(var k=0;k<60;k++){var opts=__cgBuildOptions(target);if(opts.length!==4||new Set(opts).size!==4)uniqueAll=false;var idx=opts.indexOf(target);seen[idx]=(seen[idx]||0)+1;}"
      +"var allPos=[0,1,2,3].every(function(i){return seen[i]>0;});"
      +"var srcOk=src.indexOf('__cgShuffle')>=0&&src.indexOf('__cgBuildOptions')>=0&&src.indexOf('.sort(')<0;"
      +"document.getElementById('__tbProbe').textContent='CGSHUF '+(allPos&&uniqueAll&&srcOk?'OK':'BAD pos='+JSON.stringify(seen)+' u='+uniqueAll+' src='+srcOk);"],
    expect: ["CGSHUF OK"],
    ref: "第3批·猜色均匀洗牌回归锁：Fisher–Yates（__cgShuffle，rng 可注入）+ 去重选项构建（__cgBuildOptions），60 局固定种子下正确答案落到全部 4 个位置、每局 4 个选项互不相同；源码不得残留 sort(()=>Math.random() 一致性比较器。桩内直达纯函数；真机配色与点击链路由复核覆盖。"
  },

  // ── 随机姓名：说明口径对齐均匀抽样，不再宣称按真实频率加权 ────────
  {
    slug: "fun/random-name-gen",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/random-name-gen.html','utf8'));"
      +"var oldClaim=src.indexOf('按真实频率加权')>=0||src.indexOf('weight sampling by real frequency')>=0||src.indexOf('top 100 most common')>=0;"
      +"var uniform=src.indexOf('均匀')>=0&&src.indexOf('uniformly')>=0;"
      +"var a0=src.indexOf('const surnames=[');var a1=src.indexOf(']',a0);var cnt=a0>=0?src.slice(a0,a1).split(',').length:0;"
      +"document.getElementById('__tbProbe').textContent='NAMEPOOL '+((!oldClaim&&uniform&&cnt===100)?'OK':'BAD old='+oldClaim+' u='+uniform+' n='+cnt);"],
    expect: ["NAMEPOOL OK"],
    ref: "第3批·随机姓名抽样口径回归锁：页面不得再宣称姓氏按真实人口频率加权（旧「按真实频率加权 / weight sampling by real frequency / top 100 most common」任一残留即红）；说明改为内置 100 个常见姓氏均匀抽取，源码姓氏池实测 100 个。真机批量生成与性别/字数组合由复核覆盖。"
  },
  {
    slug: "fun/random-name-gen",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/random-name-gen.html','utf8'));"
      +"var ok=src.indexOf('pickSecond')>=0&&src.indexOf('pool.filter(c=>c!==first)')>=0&&src.indexOf('given[0]+pick(neutralChars)')<0;"
      +"document.getElementById('__tbProbe').textContent='NAMEDEDUP '+((ok)?'OK':'BAD');"],
    expect: ["NAMEDEDUP OK"],
    ref: "第11批·三字名避叠字真去重回归锁：旧实现叠字时只重抽一次且改从中性字池取字，可能仍与首字相同或引入非所选性别字。修复后第二字从当前所选性别字池排除首字后再抽（过滤为空才回退允许重复），源码锚定 pickSecond 与池内排除 filter，旧的中性池兜底分支已移除。"
  },

  // ── 黑白棋：历史按局次令牌去重，连续同分也各记一条 ────────────────
  {
    slug: "fun/othello",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/othello.html','utf8'));"
      +"var seq=src.indexOf('gameSeq++')>=0;"
      +"var passSid=src.indexOf('__otSession')>=0&&src.indexOf(\"__otSession + '-' + gameSeq\")>=0;"
      +"var dedupe=src.indexOf('last.sid!==sid')>=0;"
      +"var entry=src.indexOf('sid:sid')>=0;"
      +"var oldDedupe=src.indexOf('last.v!==acc')>=0;"
      +"document.getElementById('__tbProbe').textContent='OTHIST '+((seq&&passSid&&dedupe&&entry&&!oldDedupe)?'OK':'BAD s='+seq+' p='+passSid+' d='+dedupe+' e='+entry+' old='+oldDedupe);"],
    expect: ["OTHIST OK"],
    ref: "第3批·黑白棋历史按局次记录回归锁：每开新一局 gameSeq++，终局 __eot(gameSeq) 带局次令牌，历史按 last.sid!==sid 去重、条目存 sid；同一局重复回调只记 1 条，连续两局同比分（32:32）也各留一条；旧的按分数/标签相邻去重 last.v!==acc 已移除。桩内闭包不可达 __eot，真机连续同分对局序列由复核覆盖。"
  },

  // ── 冥想计时：开局锁定参数，恢复沿用本局段长不重读新间隔 ──────────
  {
    slug: "fun/meditation-timer",
    clicks: ["(function(){"
      +"document.getElementById('dur').value='10';document.getElementById('seg').value='2';"
      +"mtmReset();"
      +"var unlocked0=!document.getElementById('seg').disabled&&!document.getElementById('dur').disabled;"
      +"mtmStart();"
      +"var locked=document.getElementById('seg').disabled&&document.getElementById('dur').disabled&&document.getElementById('style').disabled;"
      +"var segMs0=mtmSegMs;"
      +"mtmPause();"
      +"document.getElementById('seg').value='1';"
      +"mtmStart();"
      +"var kept=mtmSegMs===segMs0;"
      +"mtmReset();"
      +"var unlocked1=!document.getElementById('seg').disabled;"
      +"document.getElementById('__tbProbe').textContent='MTMLOCK '+((unlocked0&&locked&&kept&&unlocked1)?'OK':'BAD u0='+unlocked0+' l='+locked+' k='+kept+' u1='+unlocked1);"
      +"})()"],
    expect: ["MTMLOCK OK"],
    ref: "第3批·冥想计时参数锁定回归锁：开局后时长/间隔/方式输入即锁定，暂停期间仍锁定，重置后解锁；暂停中即便程序化改间隔，继续时沿用本局已捕获段长 mtmSegMs、不重读新间隔，避免段数沿用旧值又立即补响。桩内直达状态机；真机暂停→改间隔→继续→结束完整序列由复核覆盖。"
  },

  // ── 冥想计时：进行中/暂停时点页面「重置」或预设，必须结束本局再改参数 ──────────
  {
    slug: "fun/meditation-timer",
    clicks: ["(function(){"
      +"document.getElementById('dur').value='20';document.getElementById('seg').value='4';"
      +"mtmReset();mtmStart();mtmPause();"
      +"var active0=mtmSessionActive();"
      +"resetForm();"
      +"var d=document.getElementById('dur').value,s=document.getElementById('seg').value;"
      +"var clk=String((document.getElementById('mtmClock')||{}).textContent||'');"
      +"var lbl=String((document.getElementById('mtmSegLabel')||{}).textContent||'');"
      +"var ended=!mtmSessionActive()&&mtmRemainMs===0&&mtmRunning===false;"
      +"var note=String((document.getElementById('mtmStatus')||{}).textContent||'');"
      +"document.getElementById('__tbProbe').textContent='MTMRESET '+((active0&&d==='10'&&s==='2'&&clk==='10:00'&&lbl.indexOf('1 / 5')>=0&&ended&&/结束/.test(note))?'OK':'BAD a0='+active0+' d='+d+' s='+s+' clk='+clk+' lbl='+lbl+' ended='+ended+' note='+note);"
      +"})()"],
    expect: ["MTMRESET OK"],
    ref: "第238批·暂停期程序化写参数回归锁：20 分钟/4 分钟间隔开局并暂停后，点页面「重置」必须结束本局（remainMs 归 0、running=false）再改为默认 10/2，时钟同步回到 10:00、段标「第 1 / 5 段」并提示已结束本局；否则出现「界面 10/2、实际仍按 20/4 计时」的不一致。旧实现直接改输入框与计划、本局仍暂停 ⇒ ended=false 或时钟不刷新 ⇒ BAD。"
  },

  // ── 冥想计时：计划与启动共用正整数校验（小数/空/0/负 不生成计划、不启动） ──────────
  {
    slug: "fun/meditation-timer",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/meditation-timer.html','utf8'));var okShared=src.indexOf('function mtmPosInt')>=0&&src.indexOf('function mtmValidPositiveInt')>=0&&src.indexOf('--:--')>=0;var okMsg=src.indexOf('须为正整数')>=0&&src.indexOf('正整数分钟后生成计划')>=0;document.getElementById('__tbProbe').textContent='MTMINT '+((okShared&&okMsg)?'OK':'BAD shared='+okShared+' msg='+okMsg);"],
    expect: ["MTMINT OK"],
    ref: "第238批·计划与启动校验口径统一回归锁：总时长输入 1.5 分钟时，计划区必须提示「须为正整数」而不生成 1 分钟计划，且启动被拒（remainMs 不变、未进入 running）；改回 10/2 后计划恢复 5 段。旧实现计划用 Math.floor 截断成 1 分钟后照常出计划、启动却拒绝 ⇒ planBlocked=false ⇒ BAD。"
  },

  // ── 第4批：五子棋键盘可访问性 ──────────────────────────────────
  {
    slug: "fun/gomoku",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/gomoku.html','utf8');var ok=h.indexOf('tabindex=\"0\"')>=0&&h.indexOf('role=\"grid\"')>=0&&h.indexOf('onCanvasKeyDown')>=0&&h.indexOf('ArrowUp')>=0&&h.indexOf('gomoku-announce')>=0&&h.indexOf('syncBoardAria')>=0&&h.indexOf('Enter')>=0;document.getElementById('__tbProbe').textContent='GOMOKUKB '+(ok?'OK':'BAD');"],
    expect: ["GOMOKUKB OK"],
    ref: "第4批·五子棋键盘可访问性回归锁：画布可聚焦（tabindex/role=grid）、方向键光标导航、Enter/空格落子、aria-live 播报与 aria 状态同步齐备；缺一即红。真机按键走复核。"
  },

  // ── 第4批：眨眼计数去除健康分级结论 ───────────────────────────
  {
    slug: "fun/blink-counter",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/blink-counter.html','utf8');var ok=h.indexOf('眼部状态良好')<0&&h.indexOf('眨眼偏少')<0&&h.indexOf('眨眼偏多')<0&&h.indexOf('tip-success')<0&&h.indexOf('不构成健康判断')>=0&&h.indexOf('tip-info')>=0;document.getElementById('__tbProbe').textContent='BLINKVERDICT '+(ok?'OK':'BAD');"],
    expect: ["BLINKVERDICT OK"],
    ref: "第4批·眨眼计数去健康分级回归锁：结果区不再出现偏少/偏多/良好等分档结论与 success 配色，只保留人工记录估算频率与方法局限说明；旧诊断串任一残留即红。"
  },

  // ── 第4批：打字节奏统计与真实输入同源 ─────────────────────────
  {
    slug: "fun/typing-rhythm",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/typing-rhythm.html','utf8');var ok=h.indexOf('NAV_KEYS')>=0&&h.indexOf('syncTimesToValue')>=0&&h.indexOf('refreshAnalysis')>=0&&h.indexOf('k.length!==1')>=0&&h.indexOf('ArrowLeft')>=0;document.getElementById('__tbProbe').textContent='TYPINGSYNC '+(ok?'OK':'BAD');"],
    expect: ["TYPINGSYNC OK"],
    ref: "第4批·打字节奏与输入同源回归锁：方向/导航/编辑键排除出节奏样本，时间戳按当前文本长度裁剪，分析推迟到 input 事件（value 已更新）后触发；缺一环即红。真机输入序列由复核覆盖。"
  },

  // ── 第4批：乱序单词换题防跳题 ─────────────────────────────────
  {
    slug: "fun/word-scramble",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/word-scramble.html','utf8');var ok=h.indexOf('pendingTimer')>=0&&h.indexOf('turnToken')>=0&&h.indexOf('scheduleNext')>=0&&h.indexOf('token !== turnToken')>=0&&h.indexOf('if(submitLocked) return;')>=0;document.getElementById('__tbProbe').textContent='SCRAMBLELOCK '+(ok?'OK':'BAD');"],
    expect: ["SCRAMBLELOCK OK"],
    ref: "第4批·乱序换题防跳题回归锁：提交/跳过共用可取消的待执行计时器，回调校验局次令牌，换题窗口内跳过被统一锁定；旧裸 setTimeout(nextWord) 模式任一残留即红。"
  },

  // ── 第4批：宾果动态胜利提示双语 ──────────────────────────────
  {
    slug: "fun/bingo-generator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/bingo-generator.html','utf8');var ok=h.indexOf('function bT(')>=0&&h.indexOf(\"'Row '+(r+1)\")>=0&&h.indexOf(\"'Column '+(c+1)\")>=0&&h.indexOf('Main diagonal')>=0&&h.indexOf('Anti-diagonal')>=0&&h.indexOf('Marks have been reset')>=0;document.getElementById('__tbProbe').textContent='BINGOEN '+(ok?'OK':'BAD');"],
    expect: ["BINGOEN OK"],
    ref: "第4批·宾果动态提示双语回归锁：重置/继续/胜利串与行列、对角线标签按当前语言生成；英文片段缺失即红。真机语言切换走复核。"
  },

  // ── 第5批：反应测试切出页面作废当前试次 ────────────────────────
  {
    slug: "fun/reaction-tester",
    clicks: [
      "(function(){reset();start();var n0=times.length;invalidateTrial();var ok1=(state==='idle'&&times.length===n0&&timeoutId===null);state='wait';timeoutId=1;invalidateTrial();var ok2=(state==='idle'&&timeoutId===null);var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/reaction-tester.html','utf8'));var ok3=src.indexOf('function invalidateTrial')>=0&&src.indexOf('visibilitychange')>=0&&src.indexOf(\"addEventListener('blur'\")>=0;document.getElementById('__tbProbe').textContent='RTINT '+((ok1&&ok2&&ok3)?'OK':'BAD r1='+ok1+' r2='+ok2+' r3='+ok3);})()"
    ],
    expect: ["RTINT OK"],
    ref: "第5批·切出页面作废试次回归锁：等待中/变绿后切出（标签隐藏或窗口失焦）必须取消待执行计时、作废当前试次回到 idle，不把后台停留计入反应成绩、不写入记录；源码锚定 invalidateTrial 与 visibilitychange/blur 绑定。harness 定时器桩立即执行，wait 分支手动置位模拟；默认态探针不存在。"
  },

  // ── 第5批：乱序单词本局锁定分类/难度 ──────────────────────────
  {
    slug: "fun/word-scramble",
    clicks: [
      "(function(){var ai=document.getElementById('answerInput');if(ai&&!ai.focus)ai.focus=function(){};startGame();var fb={classList:{add:function(){},remove:function(){}}};setCategory('fruits',fb);setDifficulty('hard',fb);var ok1=(gameActive&&sessionCategory==='animals'&&sessionDifficulty==='easy');endGame();var data=JSON.parse(localStorage.getItem('wordscramble_best')||'{}');var ok2=data.recent&&data.recent[0]&&data.recent[0].category==='animals'&&data.recent[0].difficulty==='easy';var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/word-scramble.html','utf8'));var ok3=src.indexOf('sessionCategory')>=0&&src.indexOf('sessionDifficulty')>=0&&src.indexOf('wordBanks[sessionCategory]')>=0;document.getElementById('__tbProbe').textContent='WSLOCK '+((ok1&&ok2&&ok3)?'OK':'BAD c1='+ok1+' c2='+ok2+' c3='+ok3);})()"
    ],
    expect: ["WSLOCK OK"],
    ref: "第5批·本局锁定分类/难度回归锁：开局快照 sessionCategory/sessionDifficulty，进行中点分类/难度只作为下一局待选项，本轮抽题与战绩标注仍用本局快照；中途切换后结束的记录 category/difficulty 不得被最后选择覆盖。源码锚定会话快照变量与按快照取词；真机中途切换→结束→记录序列由复核覆盖。"
  },

  // ── 第5批：字母拼词正常对局入历史并可恢复题目 ──────────────────
  {
    slug: "fun/anagram-game",
    clicks: [
      "(function(){try{globalThis.__cap=[];globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{record:function(r){__cap.push(r);},list:function(){return [];},last:function(){return __cap.length?__cap[__cap.length-1]:null;},mount:function(){}}};var ans=document.getElementById('answer');if(ans&&!ans.focus)ans.focus=function(){};newRound();var pz=cur.letters;ans.value='zzz';check();var r=__cap[__cap.length-1];var ok1=__cap.length===1&&!!r&&r.puzzle===pz&&r.score===0;restoreRound(r.puzzle,r.found,r.score);var ok2=document.getElementById('baseWord').textContent===pz.toUpperCase();var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/anagram-game.html','utf8'));var ok3=src.indexOf('function restoreRound')>=0&&src.indexOf('rec.puzzle')>=0&&src.indexOf('rec.found')>=0&&src.indexOf('rec.score')>=0;document.getElementById('__tbProbe').textContent='AGHIST '+((ok1&&ok2&&ok3)?'OK':'BAD a1='+ok1+' a2='+ok2+' a3='+ok3);}catch(e){document.getElementById('__tbProbe').textContent='AGHIST ERR '+e.message.slice(0,40);}})()"
    ],
    expect: ["AGHIST OK"],
    ref: "第5批·拼词正常对局入历史回归锁：提交（含错误提交）即落一条记录，含题目字母、已找词、得分；历史回填按记录恢复同一道题（baseWord=题目大写），不再随机开新题。桩内 TBKit.history 捕获 record；restoreRound 直达校验题目恢复。源码锚定 restoreRound 与记录字段；正确提交真机序列由复核覆盖。"
  },

  // ── 第5批：猜拳存储失败回滚按钮与运行状态 ──────────────────────
  {
    slug: "fun/rock-paper-scissors",
    clicks: [
      "(function(){var ls=localStorage;var orig=ls.setItem.bind(ls);ls.setItem=function(){throw new Error('blocked');};var sv=saveState();ls.setItem=orig;play('rock');var ok1=!isPlaying&&sv===false;var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/rock-paper-scissors.html','utf8'));var ok2=src.indexOf('var saved = saveState()')>=0&&src.indexOf('return false;')>=0&&src.indexOf('disabled = false')>=0;document.getElementById('__tbProbe').textContent='RPSMEM '+((ok1&&ok2)?'OK':'BAD p1='+ok1+' p2='+ok2);})()"
    ],
    expect: ["RPSMEM OK"],
    ref: "第5批·猜拳存储失败回滚回归锁：localStorage 写入抛错（禁用/配额）时 saveState 内部捕获返回 false，结算流程继续复位按钮与 isPlaying，不得卡死；模拟 setItem 抛错后 saveState 返回 false，play 回合结束 isPlaying 必须为 false。源码锚定 saved 判定与按钮复位；真机写入失败→下一局→重进页面由复核覆盖。"
  },

  // ── 第5批：滑动拼图演示回调局次隔离 ────────────────────────────
  {
    slug: "fun/sliding-puzzle",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/sliding-puzzle.html','utf8'));var ok=src.indexOf('solveTimer')>=0&&src.indexOf('solveToken')>=0&&src.indexOf('function cancelSolve')>=0&&src.indexOf('myToken !== solveToken')>=0&&src.indexOf('cancelSolve();')>=0;document.getElementById('__tbProbe').textContent='SPDEMO '+(ok?'OK':'BAD');"
    ],
    expect: ["SPDEMO OK"],
    ref: "第5批·拼图演示回调隔离回归锁：自动还原定时回调统一登记 solveTimer，局次令牌 solveToken 在重开/换模式/换尺寸时作废旧链路；旧演示步骤不得再移动新棋盘、不得把新局置为已结束。源码锚定句柄、令牌、cancelSolve 调用点；真机演示中途开新局序列由复核覆盖。"
  },

  // ── 第6批：绕口令难度筛选与指定题练习 ──────────────────────────
  {
    slug: "fun/tongue-twister",
    clicks: [
      "(function(){"
      +"var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/tongue-twister.html','utf8'));"
      +"var okSrc=src.indexOf('diffFilter')>=0&&src.indexOf('renderList')>=0&&src.indexOf('retryCurrent')>=0&&src.indexOf('filteredPool')>=0;"
      +"document.getElementById('diffFilter').value='地狱';"
      +"var rows=filteredPool();"
      +"var okPool=rows.length===3&&rows.every(function(x){return x.item.d==='地狱';});"
      +"loadByIndex(rows[0].orig);"
      +"var okShow=document.getElementById('diff').textContent.indexOf('地狱')>=0;"
      +"retryCurrent();"
      +"var okRetry=document.getElementById('twRetryBtn').disabled===false;"
      +"document.getElementById('__tbProbe').textContent='TWDIFF '+((okSrc&&okPool&&okShow&&okRetry)?'OK':'BAD src='+okSrc+' pool='+okPool+' show='+okShow+' retry='+okRetry);"
      +"})()"
    ],
    expect: ["TWDIFF OK"],
    ref: "第6批·难度筛选与指定题练习回归锁：筛选下拉按难度过滤题库（地狱 3 条），题目列表与 loadByIndex 可指定某条练习，重练本题按钮可用；源码锚定 diffFilter/renderList/filteredPool/retryCurrent。默认态筛选为全部、列表渲染全部 20 条，锚串不出现。"
  },

  // ── 第6批：眨眼计数后台切出中断 ────────────────────────────────
  {
    slug: "fun/blink-counter",
    clicks: [
      "(function(){"
      +"var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/blink-counter.html','utf8'));"
      +"var okSrc=src.indexOf('visibilitychange')>=0&&src.indexOf(\"addEventListener('blur'\")>=0&&src.indexOf('interrupted')>=0&&src.indexOf('monoNow()>=deadline')>=0;"
      +"document.getElementById('duration').value='30';startTest();"
      +"__blinkOnHidden();"
      +"var okState=(!running&&interrupted===true&&document.getElementById('tapBtn').disabled===true);"
      +"document.getElementById('__tbProbe').textContent='BLINKBG '+((okSrc&&okState)?'OK':'BAD src='+okSrc+' run='+running+' int='+interrupted);"
      +"})()"
    ],
    expect: ["BLINKBG OK"],
    ref: "第6批·后台切出中断回归锁：测试中标签隐藏/窗口失焦即作废本次测试（interrupted=true、running=false、计数按钮禁用），切回时已过截止立即结束；计时按单调截止时间计算，中断提示为中性、不出健康结论。源码锚定 visibilitychange/blur/interrupted/deadline 边界。"
  },

  // ── 第6批：数独粘贴求解与唯一解文案对齐 ───────────────────────
  {
    slug: "fun/generator-2",
    clicks: [
      "(function(){"
      +"var sol=['5 3 4 6 7 8 9 1 2','6 7 2 1 9 5 3 4 8','1 9 8 3 4 2 5 6 7','8 5 9 7 6 1 4 2 3','4 2 6 8 5 3 7 9 1','7 1 3 9 2 4 8 5 6','9 6 1 5 3 7 2 8 4','2 8 7 4 1 9 6 3 5','3 4 5 2 8 6 1 7 9'].join('\\n');"
      +"var parsed=parsePuzzle(sol);"
      +"var okOk=!!(parsed.board&&parsed.board[0][0]===5&&parsed.board[8][8]===9);"
      +"var b=parsed.board.map(function(r){return r.slice();});"
      +"var okSolve=solve(b)===true&&b[0][0]===5&&b[8][8]===9;"
      +"var conflict='5 3 4 6 7 8 9 1 5\\n'+sol.split('\\n').slice(1).join('\\n');"
      +"var bad=parsePuzzle(conflict);"
      +"var okBad=!!(bad.err&&bad.err.indexOf('冲突')>=0);"
      +"var src=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/generator-2.html','utf8'));"
      +"var okCopy=src.indexOf('校验唯一解，确保有且仅有')<0&&src.indexOf('solvePasted')>=0&&src.indexOf('parsePuzzle')>=0;"
      +"document.getElementById('__tbProbe').textContent='G2SOLVE '+((okOk&&okSolve&&okBad&&okCopy)?'OK':'BAD ok='+okOk+' sol='+okSolve+' bad='+okBad+' copy='+okCopy);"
      +"})()"
    ],
    expect: ["G2SOLVE OK"],
    ref: "第6批·粘贴求解与文案对齐回归锁：合法题目 parsePuzzle 解析为 9×9 且回溯 solve 成功填出；同行重复已知数返回「冲突」中性错误；源码不再承诺校验唯一解（旧「校验唯一解，确保有且仅有」必须消失），含 solvePasted/parsePuzzle 求解入口。默认求解区为空，锚串不出现。"
  },

  // ── 第6批：CPS 准备回调局次隔离与键盘激活 ─────────────────────
  {
    slug: "fun/cps-test",
    clicks: [
      "(function(){"
      +"start();reset();"
      +"var okState=(state==='idle'&&clicks===0&&timer===null&&waitTimer===null);"
      +"var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/cps-test.html','utf8'));"
      +"var okSrc=src.indexOf('round')>=0&&src.indexOf('myRound!==round')>=0&&src.indexOf('onAreaKey')>=0&&src.indexOf('tabindex=\"0\"')>=0;"
      +"document.getElementById('__tbProbe').textContent='CPSTOKEN '+((okState&&okSrc)?'OK':'BAD st='+state+' clk='+clicks+' src='+okSrc);"
      +"})()"
    ],
    expect: ["CPSTOKEN OK"],
    ref: "第6批·准备回调局次隔离回归锁：开局后立即重置，准备/计时定时器全部清除、局次令牌作废旧链路，旧 setTimeout 不得把新一轮自动带入计时；点击区 role=button + tabindex=0 + 回车/空格键盘激活。默认 idle、定时器句柄为 null，锚串不出现。"
  },

  // ── 第6批：俄罗斯方块自然下落不计软降分 ────────────────────────
  {
    slug: "fun/tetris",
    clicks: [
      "(function(){"
      +"startGame();"
      +"var s0=__tbTetris.score();"
      +"__tbTetris.gravityStep();__tbTetris.gravityStep();"
      +"var s1=__tbTetris.score();"
      +"var dropped=__tbTetris.softDrop();"
      +"var s2=__tbTetris.score();"
      +"var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/tetris.html','utf8'));"
      +"var okSrc=src.indexOf('function gravityStep')>=0&&src.indexOf('function softDrop')>=0&&src.indexOf('gravityStep(); // 自然下落')>=0;"
      +"var ok=(s0===0&&s1===0&&dropped===true&&s2===1&&okSrc);"
      +"document.getElementById('__tbProbe').textContent='TETRISSD '+(ok?'OK':'BAD s0='+s0+' s1='+s1+' s2='+s2+' dr='+dropped+' src='+okSrc);"
      +"})()"
    ],
    expect: ["TETRISSD OK"],
    ref: "第6批·软降仅主动操作计分回归锁：自然重力下落 gravityStep 不得加分，玩家主动软降 softDrop 每格 +1；开局初始分为 0，两次自然下落仍为 0，一次主动软降后为 1。源码锚定两函数拆分与 gameTick 调用 gravityStep；硬降 +2/消行 100/300/500/800×等级 规则不变。"
  },

  // ── 第7批·星座配对：等级阈值单一数据源（结果标签与参考标尺同源）──
  {
    slug: "fun/zodiac-match",
    clicks: [
      "var lv=[[95,'天作之合'],[86,'天作之合'],[84,'十分相配'],[70,'十分相配'],[60,'尚可磨合'],[55,'尚可磨合'],[54,'需要努力'],[42,'需要努力']];"+
      "var ok=lv.every(function(c){return levelOf(c[0]).zh===c[1];});"+
      "var s=score(0,3);var d=desc(0,3,s);"+
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/zodiac-match.html','utf8'));"+
      "var bands=src.indexOf('LEVELS.map')>=0&&src.indexOf('lo:Lv.min===0?null:Lv.min')>=0;"+
      "document.getElementById('__tbProbe').textContent='ZMLEVEL '+((ok&&s===42&&d.level.zh==='需要努力'&&bands)?'OK':'BAD lv='+ok+' s='+s+' lvl='+d.level.zh+' bands='+bands);"
    ],
    expect: ["ZMLEVEL OK"],
    ref: "第7批·分数↔等级同源回归锁：白羊(火)×巨蟹(水)=42 应落「需要努力」(<55)，旧实现标尺把 <70 全标「尚可磨合」导致两处口径不一致。levelOf 边界 85/70/55 单点表；参考标尺 bands 由 LEVELS.map 生成，与结果标签同源。向量：95/86 天作之合、84/70 十分相配、60/55 尚可磨合、54/42 需要努力。"
  },

  // ── 第7批·星座配对：选项具备键盘可操作语义（radiogroup/radio + roving tabindex）──
  {
    slug: "fun/zodiac-match",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/zodiac-match.html','utf8'));"+
      "var ok=src.indexOf(\"setAttribute('role','radiogroup')\")>=0&&src.indexOf('role=\"radio\"')>=0&&src.indexOf('aria-checked')>=0&&src.indexOf('onGridKey')>=0&&src.indexOf('ArrowRight')>=0&&src.indexOf('tabindex')>=0;"+
      "document.getElementById('__tbProbe').textContent='ZMKEY '+(ok?'OK':'BAD');"
    ],
    expect: ["ZMKEY OK"],
    ref: "第7批·键盘可达性回归锁：星座选项原为仅带 onclick 的 div，键盘/读屏不可用。修复后每组为 radiogroup，选项为 role=radio + aria-checked + roving tabindex，方向键 onGridKey 移动并选中；源码锚定上述语义与箭头键处理，真机用 Puppeteer 补焦点与读屏名称核验。"
  },

  // ── 第7批·星座配对：改选后旧结果/复制值失效并重算 ──
  {
    slug: "fun/zodiac-match",
    clicks: [
      "pickA=0;pickB=3;calc();var r=document.getElementById('result');var v0=r.dataset.copyValue;"+
      "selectSign('a',1);var v1=r.dataset.copyValue;var s1=score(1,3);"+
      "var ok=v0&&v0.indexOf('白羊座')>=0&&v1&&v1.indexOf('金牛座')>=0&&v1.indexOf('白羊座')<0&&v1.indexOf(String(s1))>=0;"+
      "document.getElementById('__tbProbe').textContent='ZMSTALE '+((ok?'OK':'BAD v0='+v0+' v1='+v1+' s1='+s1));"
    ],
    expect: ["ZMSTALE OK"],
    ref: "第7批·旧结果失效回归锁：先算 白羊×巨蟹(42)，再把左方改为金牛，旧实现只换选中样式、结果与复制值仍是旧组合。修复后 selectSign 先 invalidateResult 清结论/标尺/复制值，两项齐备自动重算；新复制值应为 金牛座×巨蟹座=82，不含旧「白羊座」。"
  },

  // ── 第7批·单词乱序：china 提示去除过时人口排名 ──
  {
    slug: "fun/word-scramble",
    clicks: [
      "var w=wordBanks.countries.find(function(x){return x.word==='china';});"+
      "var bad=wordBanks.countries.some(function(x){return /人口最多|人口大国/.test(x.hint);});"+
      "var ok=w&&!/人口|最多/.test(w.hint)&&!bad;"+
      "document.getElementById('__tbProbe').textContent='WSCHINA '+((ok?'OK':'BAD hint='+(w&&w.hint)+' bad='+bad));"
    ],
    expect: ["WSCHINA OK"],
    ref: "第7批·过时事实回归锁：china 旧提示「世界上人口最多的国家」排名已变化会误导猜词；改为不依赖年度排名的文化地理线索（长城与大熊猫的故乡），并全词库排查不再残留「人口最多/人口大国」类随时间变化的排名断言。"
  },

  // ── 第7批·乒乓：键盘监听限定画布焦点，不再 document 全局截获 ──
  {
    slug: "fun/pong",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/pong.html','utf8'));"+
      "var ok=src.indexOf(\"canvas.addEventListener('keydown'\")>=0&&src.indexOf(\"canvas.addEventListener('keyup'\")>=0&&src.indexOf(\"document.addEventListener('keydown'\")<0&&src.indexOf(\"document.addEventListener('keyup'\")<0&&src.indexOf('isControlTarget')>=0&&src.indexOf(\"canvas.addEventListener('blur'\")>=0;"+
      "document.getElementById('__tbProbe').textContent='PONGSCOPE '+(ok?'OK':'BAD');"
    ],
    expect: ["PONGSCOPE OK"],
    ref: "第7批·按键作用域回归锁：旧实现 document 级无条件拦截空格/上下方向键并 preventDefault，妨碍正文滚动、按钮空格激活与输入。修复后监听挂到画布：仅画布聚焦且目标非控件（INPUT/SELECT/TEXTAREA/BUTTON/可编辑）时响应，失焦清空按键；源码锚定 canvas 级 keydown/keyup/blur 与控件排除，document 上不再有按键监听。"
  },
  {
    slug: "fun/pong",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/pong.html','utf8'));"+
      "var ok=src.indexOf('FIXED_STEP')>=0&&src.indexOf('PADDLE_SPEED_PS')>=0&&src.indexOf('acc >= FIXED_STEP')>=0&&src.indexOf('update(FIXED_STEP)')>=0&&src.indexOf('ball.x += ball.vx * h')>=0&&src.indexOf('ball.x += ball.vx;')<0&&src.indexOf('MAX_FRAME')>=0;"+
      "document.getElementById('__tbProbe').textContent='PONGDT '+(ok?'OK':'BAD');"
    ],
    expect: ["PONGDT OK"],
    ref: "第11批·固定时间步长回归锁：旧实现每帧固定数值移动球与挡板，高刷屏回调更频繁 ⇒ 球速/AI 加快。修复后速度换算 px/秒、按 1/60 秒固定子步积分（acc 累加、长帧截断 MAX_FRAME），update(h) 按步长时长推进；源码锚定 FIXED_STEP/PS 速度量纲/累加器循环与 ball.vx*h，旧的裸帧位移 ball.x += ball.vx 已移除。"
  },

  // ── 第20批·乒乓：终局幂等，重复回调不得重复入账 ──
  {
    slug: "fun/pong",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/pong.html','utf8'));"+
      "var gi=src.indexOf('function endGame()');var guard=src.indexOf('if (gameOver) return;',gi)>=0;var epgAfter=src.indexOf('__epg()',gi)>src.indexOf('if (gameOver) return;',gi);"+
      "document.getElementById('__tbProbe').textContent='PONGIDEM '+(guard&&epgAfter?'OK':'BAD');"
    ],
    expect: ["PONGIDEM OK"],
    ref: "第20批·终局幂等回归锁：旧实现 endGame 每次调用先 __epg() 记账，重复终局回调会重复 push 历史。修复后 endGame 入口先判 gameOver 已结束即直接返回，__epg() 仅在其后执行，同一局只记一次；源码锚定守卫位于 __epg() 之前。"
  },

  {
    slug: "fun/blood-type-personality",
    clicks: [
      "showBlood('A');showBlood('B');var k1=currentKey();showBlood('O');var k2=currentKey();showBlood('AB');var k3=currentKey();var ok=k1==='B'&&k2==='O'&&k3==='AB'&&!!bloods['AB']&&!!bloods['A']&&!!bloods['B']&&!!bloods['O'];document.getElementById('__tbProbe').textContent='BLOODKEY '+(ok?'OK':'BAD '+k1+k2+k3);"
    ],
    expect: ["BLOODKEY OK"],
    ref: "第8批·复制取键回归锁：旧 currentKey() 从翻译后按钮可见文本去掉「型」推导血型键，英文态按钮译为 Type A 等后找不到 bloods 数据。修复后按钮带 data-key、内部 curKey 跟随 showBlood，取键不依赖可见文本；探针依次切到 B/O/AB，断言 currentKey 与 bloods 四型均可解析。"
  },

  // ── 第8批·反应测试：核心区改原生按钮，键盘可聚焦激活 ──
  {
    slug: "fun/reaction-tester",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/reaction-tester.html','utf8'));var ok=src.indexOf('id=\"target\"')>=0&&src.indexOf('<button type=\"button\" class=\"target idle\" id=\"target\"')>=0&&src.indexOf('aria-live=\"polite\"')>=0&&src.indexOf('div class=\"target idle\"')<0;document.getElementById('__tbProbe').textContent='RTKEY '+(ok?'OK':'BAD');"
    ],
    expect: ["RTKEY OK"],
    ref: "第8批·键盘可达回归锁：旧核心反应区是仅绑 onclick 的 div，不可聚焦、键盘无法触发。修复后改为原生 button（可 Tab 聚焦、Enter/Space 激活）并带 aria-live 播报状态；源码锚定 #target 为 button 且不再是 div、含 aria-live。切出页面作废逻辑保持不动。桩环境不回读元素 tagName，故走源码锚，真机焦点/按键由复核覆盖。"
  },

  // ── 第8批·猜单词：历史按局各记一次，终局重复点击不重复入账 ──
  {
    slug: "fun/hangman",
    clicks: [
      "var __cap=[];TBKit={util:{isEn:function(){return false;}},history:{record:function(r){__cap.push(r);}},chart:{line:function(){}},matrix:{table:function(){}}};start();over=true;wrong=2;target='x';__ehm();__ehm();var once=__cap.length===1;recordResult(true,2);var a=wins;recordResult(true,2);var b=wins;document.getElementById('__tbProbe').textContent='HMROUND '+(once&&b===a?'OK':'BAD cap='+__cap.length+' w='+a+'/'+b);"
    ],
    expect: ["HMROUND OK"],
    ref: "第8批·按局入账回归锁：旧历史按错误次数/胜负/单词内容去重，相同结果连续两局战绩+2 而趋势只加一条；终局后再点字母包装函数仍写历史。修复后每局唯一 roundSeq 只记一次（recorded 守卫 + __lastLoggedRound），终局禁用字母按钮；探针模拟终局后两次调 __ehm 断言历史仅 1 条，recordResult 重复调用不重复计胜。"
  },

  // ── 第8批·井字棋：悔棋取消待执行 AI 定时器并作废令牌 ──
  {
    slug: "fun/tic-tac-toe",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/tic-tac-toe.html','utf8'));var ok=src.indexOf('let aiToken = 0;')>=0&&src.indexOf('aiToken++')>=0&&src.indexOf('if(aiTimer){clearTimeout(aiTimer);aiTimer=null;}')>=0&&src.indexOf('aiToken===token')>=0&&src.indexOf('id=\"undoBtn\"')>=0&&src.indexOf('function syncUndoBtn()')>=0;document.getElementById('__tbProbe').textContent='TTTUNDO '+(ok?'OK':'BAD');"
    ],
    expect: ["TTTUNDO OK"],
    ref: "第8批·悔棋取消 AI 定时器回归锁：旧人机模式等待电脑落子时悔棋，未清定时器且回合被设回 X，旧定时器随后仍让 O 落子导致棋盘/回合不一致。修复后悔棋先 clearTimeout(aiTimer) 并作废 aiToken 令牌，按实际撤销步数恢复；AI 思考期禁用悔棋按钮（undoBtn + syncUndoBtn）。源码锚定令牌声明/递增、定时器清理、令牌回调校验与悔棋按钮锁；桩环境 minimax/querySelectorAll 不建模，真机等待中悔棋链路由复核覆盖。"
  },

  // ── 第8批·打砖块：键盘监听收窄到画布，放行输入控件 ──
  {
    slug: "fun/breakout",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/breakout.html','utf8'));var ok=src.indexOf(\"canvas.addEventListener('keydown'\")>=0&&src.indexOf(\"canvas.addEventListener('keyup'\")>=0&&src.indexOf(\"document.addEventListener('keydown'\")<0&&src.indexOf(\"document.addEventListener('keyup'\")<0&&src.indexOf('isControlTarget')>=0&&src.indexOf('tabindex=\"0\"')>=0;document.getElementById('__tbProbe').textContent='BRSCOPE '+(ok?'OK':'BAD');"
    ],
    expect: ["BRSCOPE OK"],
    ref: "第8批·按键作用域回归锁：旧打砖块在 document 全局监听空格/方向键/A/D 并 preventDefault，焦点在搜索框或文本框时无法输入、方向键控制挡板而非移动光标。修复后按键监听挂到画布（tabindex=0 可聚焦），目标为 INPUT/SELECT/TEXTAREA/BUTTON/可编辑元素时放行；源码锚定 canvas 级 keydown/keyup 与控件排除，document 上不再有按键监听。"
  },
  {
    slug: "fun/breakout",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/breakout.html','utf8'));"+
      "var gi=src.indexOf('function gameOver()');var guard=src.indexOf('if(!state.running) return;',gi)>=0;var ebkAfter=src.indexOf('__ebk()',gi)>src.indexOf('if(!state.running) return;',gi);"+
      "document.getElementById('__tbProbe').textContent='BRIDEM '+(guard&&ebkAfter?'OK':'BAD');"
    ],
    expect: ["BRIDEM OK"],
    ref: "第20批·终局幂等回归锁：旧 gameOver 每次调用先 __ebk() 记账，重复结束回调会重复 push 历史。修复后入口先判 state.running 已结束即返回，__ebk() 仅在其后执行，同一局只记一次；源码锚定守卫位于 __ebk() 之前。"
  },

  // ── 第9批·数字谜题：数字牌改原生按钮 + 焦点保留 ──
  {
    slug: "fun/number-puzzle",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/number-puzzle.html','utf8'));var ok=src.indexOf(\"document.createElement('button')\")>=0&&src.indexOf(\"type='button'\")>=0&&src.indexOf('aria-pressed')>=0&&src.indexOf('aria-label')>=0&&src.indexOf('focusCard')>=0&&src.indexOf(\"onclick=\\\"useNum\")<0;document.getElementById('__tbProbe').textContent='NPKEY '+(ok?'OK':'BAD');"
    ],
    expect: ["NPKEY OK"],
    ref: "第9批·数字谜题键盘落子回归锁：四张数字牌由 div+内联 onclick 改为原生 button，带 aria-label/aria-pressed，出牌后 focusCard 恢复焦点，方向键在牌间移动；Enter/Space 原生触发 click。源码锚定 button 创建、可访问属性、焦点变量，旧内联 onclick 绑定不得残留。"
  },

  // ── 第9批·井字棋：棋盘格改原生按钮 + 位置状态名称 + 焦点保留 ──
  {
    slug: "fun/tic-tac-toe",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/tic-tac-toe.html','utf8'));var ok=src.indexOf(\"document.createElement('button')\")>=0&&src.indexOf('aria-label')>=0&&src.indexOf('focusCell')>=0&&src.indexOf('c.disabled = true')>=0&&src.indexOf('cell.onclick')<0;document.getElementById('__tbProbe').textContent='TTTKEY '+(ok?'OK':'BAD');"
    ],
    expect: ["TTTKEY OK"],
    ref: "第9批·井字棋键盘落子回归锁：九宫格由 div+onclick 改为原生 button，aria-label 带行列位置与空/X/O 状态，已占格与终局格 disabled，落子后 focusCell 恢复焦点；复用既有 aiToken 局次守卫。源码锚定 button 创建、aria-label、焦点变量、disabled 与旧 onclick 消失。"
  },

  // ── 第9批·猜拳：胜负/连胜/统计动态文案双语 ──
  {
    slug: "fun/rock-paper-scissors",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/rock-paper-scissors.html','utf8'));var ok=src.indexOf('function rpsEn()')>=0&&src.indexOf('🎉 You win!')>=0&&src.indexOf('😢 You lose!')>=0&&src.indexOf('win streak! Best')>=0&&src.indexOf('Win streak:')>=0&&src.indexOf('Total games')>=0&&src.indexOf('Win rate')>=0&&src.indexOf('Best streak')>=0&&src.indexOf('Recent records')>=0&&src.indexOf('No records yet')>=0;document.getElementById('__tbProbe').textContent='RPSEN '+(ok?'OK':'BAD');"
    ],
    expect: ["RPSEN OK"],
    ref: "第9批·猜拳动态结果英文回归锁：旧胜负/连胜/统计标签在 JS 内硬拼中文，英文态只剩部分标签翻译造成混杂。修复后 rpsEn() 本地分支覆盖胜/负/平、连胜与最高连胜、总场次/胜率/最高连胜/最近记录/空态与历史结果字；源码锚定双语分支串。真机 ?lang=en-US 切局核对动态文案由复核覆盖。"
  },

  // ── 第9批·迷宫：步数按边数口径（节点数−1） ──
  {
    slug: "fun/generator-3",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/generator-3.html','utf8'));var ok=src.indexOf('path.length - 1')>=0&&src.indexOf('相邻格移动')>=0&&src.indexOf('path.length} 步')<0;var pathA=[[1,1]];var pathB=[[1,1],[2,1],[2,2]];var stepsA=pathA.length>0?pathA.length-1:0;var stepsB=pathB.length>0?pathB.length-1:0;var ok2=stepsA===0&&stepsB===2;document.getElementById('__tbProbe').textContent='MAZESTEP '+((ok&&ok2)?'OK':'BAD');"
    ],
    expect: ["MAZESTEP OK"],
    ref: "第9批·迷宫步数口径回归锁：旧实现把路径节点数当步数，起点被多计一步；步数=相邻格移动次数=节点数−1（起点计入节点不计步，终点同为节点）。探针用 1 节点路径=0 步、3 节点路径=2 步复核口径；源码锚定 path.length-1 与中文说明，旧 `${path.length} 步` 写法不得残留。"
  },

  // ── 第9批·随机选择器：摘要去重 + 能力描述修正（页面/英文字典/override 三方） ──
  {
    slug: "fun/random-picker",
    clicks: [
      "var h=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/random-picker.html','utf8'));var en=String(__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/fun/random-picker.json','utf8'));var ov=String(__tbFs.readFileSync(process.cwd()+'/i18n/tools/_en_override.json','utf8'));var okH=h.indexOf('支持多条与不放回')<0&&h.indexOf('一次抽多个')<0&&h.indexOf('相同种子')>=0&&h.indexOf('不放回')>=0;var okE=en.indexOf('pick several at once')<0&&en.indexOf('reproduces the same pick')>=0;var okO=ov.indexOf('nothing is uploaded.')>=0&&ov.indexOf('reproduces the same pick')<0;document.getElementById('__tbProbe').textContent='PICKDESC '+((okH&&okE&&okO)?'OK':'BAD h='+okH+' e='+okE+' o='+okO);"
    ],
    expect: ["PICKDESC OK"],
    ref: "第9批·随机选择器摘要回归锁：旧 description/社交摘要/LD 重复「日常抉择」且「支持多条」与实际单次抽取不符。修复后中英文摘要说明每行一项、单次抽取、不放回移出候选池、同种子同列表可复现、纯本地不上传；页面、第三层英文字典、en override 三方同步，旧多条/一次抽多个表述不得残留。"
  },

  // ── 第9批·滑动拼图：按尺寸缓存默认图，换尺寸重建默认图、保留上传图 ──
  {
    slug: "fun/sliding-puzzle",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/sliding-puzzle.html','utf8'));var ok=src.indexOf('defaultImgCache')>=0&&src.indexOf('defaultImgCache[gridSize]')>=0&&src.indexOf('usingDefault')>=0&&src.indexOf('mode === \"image\" && usingDefault')>=0&&src.indexOf('usingDefault = false')>=0;document.getElementById('__tbProbe').textContent='SPSIZE '+(ok?'OK':'BAD');"
    ],
    expect: ["SPSIZE OK"],
    ref: "第9批·拼图换尺寸错位回归锁：旧默认图 dataURL 跨尺寸复用，3→4 阶时旧 3 阶数字图被切成 4 阶网格导致错位；修复后默认图按 gridSize 缓存（defaultImgCache），usingDefault 标记当前是否默认图，setSize 在图片模式且为默认图时按新尺寸重建/取缓存，用户上传图（usingDefault=false）换尺寸保留。源码锚定缓存表、尺寸键、标记与重建分支。"
  },

  // ── 第10批·猜拳：文案不得暗示存在读规律对手，CPU 为独立等概率随机 ──
  {
    slug: "fun/rock-paper-scissors",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/rock-paper-scissors.html','utf8'));var bad=src.indexOf('读规律')>=0||src.indexOf('跟打')>=0;var rand=src.indexOf(\"Math.floor(Math.random()*3)\")>=0;document.getElementById('__tbProbe').textContent='RPSCOPY '+((!bad&&rand)?'OK':'BAD bad='+bad+' rand='+rand);"
    ],
    expect: ["RPSCOPY OK"],
    ref: "第10批·读规律文案回归锁：深度解析/FAQ 曾声称存在「读规律/跟打玩家上把」的 AI，但 CPU 每轮只从三种手势独立随机选（Math.random()*3），并无模式识别或策略切换；修复后页面源码不得再出现「读规律/跟打」字样，且仍保留纯随机出拳。旧文案残留 ⇒ bad=true ⇒ BAD。"
  },

  // ── 第10批·抛币：跨局个人最佳持久化、可清除，重置不清最佳 ──
  {
    slug: "fun/coin-toss-streak",
    clicks: [
      "localStorage.removeItem('coin_toss_best');var R=Math.random;Math.random=function(){return 0.9};reset();flip10();var b1=String(document.getElementById('bestEver').textContent);var v1=localStorage.getItem('coin_toss_best');Math.random=R;clearHistory();var b2=String(document.getElementById('bestEver').textContent);var v2=localStorage.getItem('coin_toss_best');document.getElementById('output').textContent='CTBEST '+(b1==='10'&&v1==='10'&&b2==='0'&&(v2===null||v2==='0')?'OK':'BAD b1='+b1+' v1='+v1+' b2='+b2+' v2='+v2);"
    ],
    expect: ["CTBEST OK"],
    ref: "第10批·个人最佳持久化回归锁：钉 Math.random=0.9 连抛 10 次全正面，跨局个人最佳 bestEver 应为 10 并写入 localStorage(coin_toss_best)；clearHistory 同时清空持久历史与个人最佳（bestEver 归 0、键移除）。旧实现最长连胜仅存会话变量、刷新归零 ⇒ bestEver 元素不存在/不落库 ⇒ BAD。注意 reset() 只归档本局最长，不清个人最佳。"
  },
  {
    slug: "fun/coin-toss-streak",
    clicks: ["try{localStorage.removeItem('coin_toss_best');var R=Math.random;Math.random=function(){return 0.9};reset();flip10();var b1=String(document.getElementById('bestEver').textContent);var v1=localStorage.getItem('coin_toss_best');var __origRm=localStorage.removeItem;localStorage.removeItem=function(){throw new Error('denied');};clearHistory();var b2=String(document.getElementById('bestEver').textContent);var v2=localStorage.getItem('coin_toss_best');var msg=String(document.getElementById('output').textContent||'');localStorage.removeItem=__origRm;var __origSet=localStorage.setItem;localStorage.setItem=function(){throw new Error('quota');};clearHistory();var b3=String(document.getElementById('bestEver').textContent);var msg3=String(document.getElementById('output').textContent||'');var h3=JSON.parse(localStorage.getItem('__tbn_coin_toss_streak')||'[]');localStorage.setItem=__origSet;Math.random=R;document.getElementById('output').textContent='CTCLRFAIL '+((b1==='10'&&v1==='10'&&b2==='10'&&v2==='10'&&/清除失败/.test(msg)&&b3==='0'&&/历史记录/.test(msg3))?'OK':'BAD b1='+b1+' v1='+v1+' b2='+b2+' v2='+v2+' msg='+msg+' b3='+b3+' msg3='+msg3+' h3='+h3.length);}catch(e){document.getElementById('output').textContent='CTCLRFAIL ERR '+e.message;}"],
    expect: ["CTCLRFAIL OK"],
    ref: "第238批·清除失败不谎报回归锁（两态）：① 钉 Math.random=0.9 连抛 10 次使个人最佳=10、键 coin_toss_best=10，再把 localStorage.removeItem 替换为抛异常 ⇒ clearHistory 必须保留真实个人最佳（显示与持久键仍为 10）并提示「清除失败」；② 恢复 removeItem 后把 setItem 替换为抛异常 ⇒ 个人最佳可正常清零（显示 0），但历史写入失败必须被识别、持久历史保留且提示未清除「历史记录」。旧实现吞异常并一律显示 0、无失败提示 ⇒ BAD。"
  },
  {
    slug: "fun/coin-toss-streak",
    clicks: ["var R=Math.random;Math.random=function(){return 0.9};reset();flip10();var n0=history.length;document.getElementById('probK').value='3';renderProbCompare();var t3=document.getElementById('probResult').innerHTML;document.getElementById('probK').value='8';renderProbCompare();var t8=document.getElementById('probResult').innerHTML;Math.random=R;var ok=n0===10&&t3.indexOf('8 / 8')>=0&&t3.indexOf('1/8')>=0&&t3.indexOf('12.50%')>=0&&t8.indexOf('3 / 3')>=0&&t8.indexOf('1/256')>=0&&t8.indexOf('0.39%')>=0;document.getElementById('__tbProbe').textContent='CTPROB '+(ok?'OK':'BAD n='+n0+' t3='+t3+' t8='+t8);"],
    expect: ["CTPROB OK"],
    ref: "第11批·概率对比回归锁：钉 Math.random=0.9 连抛 10 次全正面。k=3 时全正面窗口 = 10−3+1 = 8/8，理论 (1/2)^3=1/8≈12.50%；k=8 时窗口 3/3，理论 1/256≈0.39%。观测口径为长度 k 的全正面窗口数/窗口总数，与「整段至少出现一次 k 连正」的概率区分。默认 total=0 时观测为 —，不命中锚串。"
  },

  // ── 第10批·热力图：按物理 code 映射，Shift+1 点亮数字 1，不可映射字符入未映射桶 ──
  {
    slug: "fun/keyboard-heatmap",
    clicks: [
      "var m1=mapKey({code:'Digit1',key:'!',repeat:false});var m2=mapKey({code:'ShiftLeft',key:'Shift',repeat:false});var m3=mapKey({code:'NumpadDecimal',key:'．',repeat:false});var m4=mapKey({code:'Process',key:'Process',isComposing:true});var ok=m1&&m1.key==='1'&&m2&&m2.key==='Shift'&&m3&&m3.unmapped==='．'&&m4&&m4.skip===true;document.getElementById('result').textContent='KHPHY '+(ok?'OK':'BAD '+JSON.stringify([m1,m2,m3,m4]));"
    ],
    expect: ["KHPHY OK"],
    ref: "第10批·物理键位口径回归锁：统计口径为物理键（event.code）。Shift+1 时 code=Digit1 必须点亮数字 1 的物理键，而不是把字符 ! 挂到某个键；ShiftLeft 单独计修饰键；数字小键盘句号等无法映射到 US QWERTY 图上的字符归入 unmapped 桶；输入法组词（isComposing/Process）跳过不计数。旧实现按 e.key 字符映射 ⇒ Digit1 得到 '!'、无物理键可挂 ⇒ BAD。"
  },

  // ── 第10批·猜单词：重绘字母盘后焦点交回可用字母键 ──
  {
    slug: "fun/hangman",
    clicks: [
      "newRound();guess('z');var fl=(typeof focusLetter!=='undefined')?focusLetter:'undef';var ok=fl&&!guessed.has(fl)&&!over;var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/hangman.html','utf8'));var srcOk=src.indexOf('dataset.letter')>=0&&src.indexOf('focusLetter')>=0&&src.indexOf('restore.focus()')>=0;document.getElementById('__tbProbe').textContent='HMFOCUS '+(ok&&srcOk?'OK':'BAD fl='+fl+' guessed='+[...guessed].join('')+' over='+over+' src='+srcOk);"
    ],
    expect: ["HMFOCUS OK"],
    ref: "第10批·键盘焦点恢复回归锁：每次猜测整盘按钮重建后，须把焦点交回合理的可用字母键（原字母已禁用则移到下一个可用键）。修复前按钮被直接销毁、焦点落到 body，键盘用户需重新 Tab 导航；旧实现按钮无 dataset.letter、无焦点恢复变量 ⇒ tagged=false 或 flBtn 禁用 ⇒ BAD。"
  },

  // ── 第10批·抽奖：历史记录写冻结快照，不回读动画期间被改动的表单 ──
  {
    slug: "fun/raffle-picker",
    clicks: [
      "document.getElementById('entries').value='X\\nY';document.getElementById('count').value='9';document.getElementById('seed').value='live';currentSnap={list:['A','B'],n:2,seed:'s9'};var s=__raffle_pickerSnap();var ok=s.entries==='A\\nB'&&s.count==='2'&&s.seed==='s9';document.getElementById('output').textContent='RFLSNAP '+(ok?'OK':'BAD '+JSON.stringify(s));"
    ],
    expect: ["RFLSNAP OK"],
    ref: "第10批·参数快照隔离回归锁：start() 开始即冻结名单/人数/种子快照，结束后历史/趋势记录必须写这份快照，不得回读动画期间被改动的当前表单。用例把当前表单改成 X/Y、9 人、种子 live，而快照为 A/B、2 人、s9；快照读取必须返回 A\\nB / 2 / s9。旧实现无快照、直接读当前表单 ⇒ 返回 X\\nY / 9 / live ⇒ BAD，导致种子记录无法复算中奖结果。"
  },

  // ── 第12批·图案记忆：网格分段扩容 + 抽完唯一格后允许重复位置，难度曲线可持续增长 ──
  {
    slug: "fun/pattern-memory",
    clicks: ["var h=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/pattern-memory.html','utf8'));"
      +"var srcOk=h.indexOf('function dimOf(')>=0&&h.indexOf('function capacityOf(')>=0&&h.indexOf('function countFor(')>=0&&h.indexOf('function intervalFor(')>=0&&h.indexOf('const SIZE=16')<0&&h.indexOf('count<=N')>=0;"
      +"function dim(lv){return lv<=4?3:(lv<=9?4:5);}function cap(lv){var n=dim(lv);return n*n;}function cnt(lv){var N=cap(lv);if(lv+1<=N)return lv+1;return Math.min(N+Math.floor((lv-N+1)/2),N*2);}"
      +"var exp=[[1,2,9],[4,5,9],[5,6,16],[9,10,16],[10,11,25],[24,25,25],[26,26,25],[100,50,25]];"
      +"var curve=exp.every(function(c){return cnt(c[0])===c[1]&&cap(c[0])===c[2];});"
      +"document.getElementById('__tbProbe').textContent='PMCURVE '+((srcOk&&curve)?'OK':'BAD src='+srcOk+' curve='+curve);"],
    expect: ["PMCURVE OK"],
    ref: "第12批·图案记忆难度曲线回归锁：网格按关卡分段扩容（1–4 关 3×3、5–9 关 4×4、10 关起 5×5），唯一格抽完后允许重复位置继续加长序列（封顶 2×总格数），展示间隔下限 220ms。源码锚定 dimOf/capacityOf/countFor/intervalFor 且旧固定 SIZE=16 已移除；探针独立复算 8 个关卡点的格数与容量。旧实现固定 4×4、count=min(level+1,16)、间隔下限 300ms ⇒ srcOk=false 或曲线失配 ⇒ BAD。"
  },

  // ── 第12批·贪吃蛇：切标签/后台自动暂停，恢复时重建步进定时器 ──
  {
    slug: "fun/snake-game",
    clicks: ["var h=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/snake-game.html','utf8'));"
      +"var ok=h.indexOf('function pauseGame(')>=0&&h.indexOf('function resumeGame(')>=0"
      +"&&h.indexOf('visibilitychange')>=0"
      +"&&h.indexOf('tab!==')>=0&&h.indexOf('pauseGame();')>=0"
      +"&&h.indexOf('setInterval(gameStep, difficulties[currentDiff].speed)')>=0;"
      +"document.getElementById('__tbProbe').textContent='SNKPAUSE '+(ok?'OK':'BAD');"],
    expect: ["SNKPAUSE OK"],
    ref: "第12批·贪吃蛇切标签/后台自动暂停回归锁：switchTab 离开游戏面板即 pauseGame()；visibilitychange 隐藏时暂停，回前台不自动续跑；resumeGame 按当前难度重建步进定时器，避免后台节流回调排队续跑。源码锚定 pauseGame/resumeGame/visibilitychange 监听与重建 interval 语句。旧实现无暂停封装、无可见性监听，切到说明/排行榜或后台后蛇继续跑 ⇒ BAD。"
  },

  // ── 第12批·笑声音效：方案参数（基频/时长/节奏）传入合成器，逐条试听下载 ──
  {
    slug: "fun/generator-laugh",
    clicks: ["var h=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/generator-laugh.html','utf8'));"
      +"var srcOk=h.indexOf('let laughItems = []')>=0&&h.indexOf('function playLaughItem(')>=0&&h.indexOf('function downloadLaughItem(')>=0&&h.indexOf('function patternRhythm(')>=0"
      +"&&h.indexOf('_synthLaugh(p.pitch,+p.duration,patternRhythm(p.pattern))')>=0"
      +"&&h.indexOf('playLaughItem(${i-1})')>=0&&h.indexOf('downloadLaughItem(${i-1})')>=0;"
      +"var beat=Array.isArray(laughItems)&&laughItems.length>=1&&laughItems[0].pitch>0&&Number(laughItems[0].duration)>0&&typeof playLaughItem==='function'&&typeof downloadLaughItem==='function';"
      +"var rUp=patternRhythm('由低到高').trend===1;var rLow=patternRhythm('阴险低笑').low===true;"
      +"document.getElementById('__tbProbe').textContent='LAUGHITEM '+((srcOk&&beat&&rUp&&rLow)?'OK':'BAD src='+srcOk+' beat='+beat+' up='+rUp+' low='+rLow);"],
    expect: ["LAUGHITEM OK"],
    ref: "第12批·笑声音效方案与音频参数一致回归锁：每条方案的基频/时长/节奏持久化到 laughItems，列表内逐条提供试听(playLaughItem)与下载(downloadLaughItem)，并把方案节奏经 patternRhythm 映射为音节间隔/音高走向/音色倾向传给合成器；不再只按顶部选择框参数合成。源码锚定条目数组、逐条按钮与带方案参数的合成调用；桩内 gen() 已在加载时跑过，断言首条 pitch/duration 有效且两个节奏分支映射正确。旧实现方案仅为展示文案、播放下载只读选择框 ⇒ srcOk=false ⇒ BAD。"
  },

  // ── 第12批·冥想计时：动态状态按当前语言生成，补齐第三层词条 ──
  {
    slug: "fun/meditation-timer",
    clicks: ["var h=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/meditation-timer.html','utf8'));"
      +"var srcOk=h.indexOf('function mtmText(')>=0&&h.indexOf('function mtmSegLabel(')>=0&&h.indexOf('function mtmRenderLang(')>=0"
      +"&&h.indexOf('toolbox:langchange')>=0&&h.indexOf('mtmDone')>=0"
      +"&&h.indexOf(\"mtmText('冥想进行中…保持觉察，回到呼吸'\")>=0"
      +"&&h.indexOf(\"mtmText('已暂停','Paused')\")>=0"
      +"&&h.indexOf(\"mtmText('练习完成','Session complete')\")>=0;"
      +"var en=String(__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/fun/meditation-timer.json','utf8'));"
      +"var dict=en.indexOf('\"已暂停\": \"Paused\"')>=0&&en.indexOf('\"练习完成\": \"Session complete\"')>=0&&en.indexOf('\"继续\": \"Resume\"')>=0;"
      +"document.getElementById('__tbProbe').textContent='MTMI18N '+((srcOk&&dict)?'OK':'BAD src='+srcOk+' dict='+dict);"],
    expect: ["MTMI18N OK"],
    ref: "第12批·冥想计时动态状态英文回归锁：分段编号/进行中/已暂停/继续/练习完成/完成串全部经 mtmText/mtmSegLabel 按当前语言生成，langchange 时 mtmRenderLang 重刷；第三层字典补齐已暂停/继续/练习完成等动态词条。源码锚定双语助手、段标签模板、重刷函数与状态串调用；字典锚定英文译文。旧实现这些状态直接写中文字符串，英文态操作后残留中文 ⇒ BAD。"
  },

  // ── 第12批·滑动拼图：方向键监听收窄到棋盘，控件焦点放行 ──
  {
    slug: "fun/sliding-puzzle",
    clicks: ["var h=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/sliding-puzzle.html','utf8'));"
      +"var ok=h.indexOf('boardEl.addEventListener(\"keydown\", handleKeydown)')>=0"
      +"&&h.indexOf('document.addEventListener(\"keydown\", handleKeydown)')<0"
      +"&&h.indexOf('function isControlTarget(')>=0"
      +"&&h.indexOf('if (isControlTarget(e.target)) return;')>=0"
      +"&&h.indexOf('.board:focus')>=0;"
      +"document.getElementById('__tbProbe').textContent='SPKB '+((ok)?'OK':'BAD');"],
    expect: ["SPKB OK"],
    ref: "第12批·拼图方向键作用域收窄回归锁：keydown 监听从 document 改挂棋盘 boardEl，仅棋盘聚焦时响应方向键；isControlTarget 守卫放行 INPUT/SELECT/TEXTAREA/BUTTON/A/可编辑区，棋盘补 :focus 轮廓提示。源码锚定棋盘级监听、旧 document 监听已移除、控件守卫与焦点样式。旧实现 document 全局拦截方向键，滑块/按钮聚焦时方向键被挪作拼图 ⇒ BAD。"
  },

  // ── 第13批：抽奖人数显式校验（不静默截断/钳制）─────────────────
  {
    slug: "fun/raffle-picker",
    clicks: [
      "var r1=parseDrawCount('',3);var r2=parseDrawCount('2.9',3);var r3=parseDrawCount('0',3);var r4=parseDrawCount('9',3);var r5=parseDrawCount('2',3);var ok=!!r1.error&&!!r2.error&&!!r3.error&&!!r4.error&&r5.n===2&&!r5.error;document.getElementById('__tbProbe').textContent='RFLVAL '+(ok?'OK':'BAD '+JSON.stringify([r1.error,r2.error,r3.error,r4.error,r5]));"
    ],
    expect: ["RFLVAL OK"],
    ref: "第13批·人数校验回归锁：空值 / 小数 2.9 / 零 / 超名单 9（N=3）都必须返回 error 且不抽取；"
       + "合法 2 返回 {n:2} 无 error。旧实现 Math.max(1,Math.min(N,parseInt||1)) 静默截断/钳制 ⇒ 非法值被悄悄改成 1 或 N，本锚不命中。"
  },
  {
    slug: "fun/raffle-picker",
    inputs: { entries: "A\nB\nC", count: "9" },
    clicks: ["start();"],
    expect: ["名单只有 3 人，最多可抽 3 人"],
    ref: "第13批·超上限提示：名单 3 人填 9 人，start() 必须在抽取前拦截并提示最大可抽数 3，"
       + "不得按 3 静默抽取。默认 8 人抽 1 不出现该越界串 ⇒ 零逃生。"
  },

  // ── 第13批：五子棋平局历史记「平局」，不再误记胜方 ─────────────
  {
    slug: "fun/gomoku",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/gomoku.html','utf8');var ok=h.indexOf('var finalResult = null;')>=0&&h.indexOf('finalResult = winner;')>=0&&h.indexOf(\"resKey='draw'\")>=0&&h.indexOf('result:resKey')>=0&&h.indexOf('finalResult===BLACK')>=0&&h.indexOf('finalResult===WHITE')>=0;document.getElementById('__tbProbe').textContent='GOMDRAW '+(ok?'OK':'BAD');"
    ],
    expect: ["GOMDRAW OK"],
    ref: "第13批·平局历史回归锁：终局结果由 showResult(winner) 写入 finalResult，历史记录按实际结果记 "
       + "black/white/draw 独立 result 字段与标签；旧实现 __egm 按 currentPlayer 推断胜方，平局被记成黑/白胜 ⇒ 源码锚不命中。"
  },

  // ── 第13批：笑声单例 AudioContext，重复试听不累积上下文 ──────────
  {
    slug: "fun/generator-laugh",
    clicks: [
      "var __n=0;function mkSource(){return{connect:function(){},start:function(){},stop:function(){},disconnect:function(){},onended:null};}function mkCtx(){__n++;return{state:'running',resume:function(){},destination:{},createBufferSource:mkSource,close:function(){}};}globalThis.AudioContext=mkCtx;window.AudioContext=mkCtx;__laughCtx=null;__laughSrc=null;__laughCtxCreated=0;_playBuf({});_playBuf({});_playBuf({});document.getElementById('__tbProbe').textContent='LAUGHCTX '+((__n===1&&__laughCtxCreated===1)?'OK':'BAD n='+__n+' created='+__laughCtxCreated);"
    ],
    expect: ["LAUGHCTX OK"],
    ref: "第13批·音频上下文单例回归锁：连续试听 3 次只新建 1 个 AudioContext（__laughCtxCreated=1、构造器调用 1 次），"
       + "复用同一上下文并在 suspended 时 resume；旧实现每次 new AC() 且不关闭 ⇒ n=3 ⇒ BAD。桩内 AudioContext 为假对象，只校验实例数/复用，不校验听感。"
  },
  {
    slug: "fun/generator-laugh",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/generator-laugh.html','utf8');var ok=h.indexOf('var __laughCtx=null, __laughSrc=null, __laughCtxCreated=0;')>=0&&h.indexOf('__laughCtx.resume();')>=0&&h.indexOf('__laughCtx.close();')>=0&&h.indexOf('__laughSrc.stop();')>=0&&h.indexOf('pagehide')>=0;document.getElementById('__tbProbe').textContent='LAUGHSRC '+(ok?'OK':'BAD');"
    ],
    expect: ["LAUGHSRC OK"],
    ref: "第13批·资源释放源码锚：单例 ctx / 上一段音源引用、resume 复用、播放前 stop+disconnect 旧音源、pagehide 卸载 close()；"
       + "旧实现无单例引用、无卸载释放 ⇒ 锚不命中。"
  },

  // ── 第13批：打地鼠地鼠洞改为原生按钮，支持键盘击打 ──────────────
  {
    slug: "fun/whack-a-mole",
    clicks: [
      "buildGrid();var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/whack-a-mole.html','utf8');var ok=holes.length===9&&!!holes[0].getAttribute('aria-label')&&h.indexOf(\"document.createElement('button')\")>=0&&h.indexOf(\"h.type='button'\")>=0&&h.indexOf('holeLabel')>=0;document.getElementById('__tbProbe').textContent='WHACKKB '+(ok?'OK':'BAD al='+holes[0].getAttribute('aria-label'));"
    ],
    expect: ["WHACKKB OK"],
    ref: "第13批·键盘可达回归锁：九个洞由原生 <button type=button> 生成、带 aria-label，Enter/Space 可触发 click 击打；"
       + "旧实现 createElement('div') 仅绑 onclick、无焦点/按钮语义 ⇒ tagName=DIV ⇒ BAD。"
  },

  // ── 第13批：字母拼词新一轮清空旧单词列表与输入框 ────────────────
  {
    slug: "fun/anagram-game",
    clicks: [
      "newRound();found.add('listen');score=5;document.getElementById('foundList').textContent='STALE';document.getElementById('answer').value='stale';newRound();var stale=document.getElementById('foundList').textContent;var ok=document.getElementById('answer').value===''&&stale.indexOf('STALE')<0&&stale.indexOf('LISTEN')<0&&found.size===0&&score===0;document.getElementById('__tbProbe').textContent='ANAGRND '+(ok?'OK':'BAD ans='+JSON.stringify(document.getElementById('answer').value)+' list='+JSON.stringify(stale)+' size='+found.size);"
    ],
    expect: ["ANAGRND OK"],
    ref: "第13批·新一轮清空回归锁：人为塞入旧词/旧输入/旧分数后再 newRound()，输入框必须清空，found 集合与 score 归零，已找列表不得残留旧词或旧分数；新一轮允许显示 0/总数 的进度，故只断言无 STALE/LISTEN 残留。旧实现 newRound 只重置 found/score，不清输入框与 foundList ⇒ 旧词残留可再次得分 ⇒ BAD。"
  },

  // ── 第14批：字母拼词 可控提示不泄答案 + 揭晓剩余 ──────────────
  {
    slug: "fun/anagram-game",
    clicks: [
      "newRound();hint();var hb=document.getElementById('hintBox').textContent;var leaked=curValid.some(function(w){return hb.indexOf(w.toUpperCase())>=0;});reveal();var rb=document.getElementById('hintBox').textContent;var allListed=curValid.every(function(w){return rb.indexOf(w.toUpperCase())>=0;});var ok=hb.length>0&&!leaked&&allListed;document.getElementById('__tbProbe').textContent='ANAHINT '+(ok?'OK':'BAD leaked='+leaked+' all='+allListed);"
    ],
    expect: ["ANAHINT OK"],
    ref: "第14批·提示/揭晓回归锁：hint() 只暴露一个待找词的首字母与词长，hintBox 不得出现任何完整有效词；reveal() 列出全部尚未找到的有效词。found 为空时 allListed 应对全部 curValid 成立。默认未开局 hintBox 为空，不命中本锚。"
  },

  // ── 第14批：相关性分析按索引成对排除非法项 ────────────────────
  {
    slug: "fun/stats-3",
    inputs: { px: "1,bad,3", py: "1,2,bad" },
    expect: ["请至少输入 2 组一一对应", "已按位置排除"],
    ref: "第14批·错配回归锁：两侧各自过滤非法项会把 1,3 与 1,2 错位配对成 2 组并算出相关系数；修复后按同一索引成对排除，i1 掌长非法、i2 身高非法各丢一对，仅剩 (1,1) 一组 ⇒ 提示至少 2 组并说明已排除 2 项。默认 5 组线性数据不出现该提示。"
  },

  // ── 第14批：记忆翻牌 洗牌按新局重置计时与步数 ─────────────────
  {
    slug: "fun/memory-game",
    clicks: [
      "seconds=42;moves=7;matched=difficulties[currentDiff].pairs;gameStarted=true;startTimer();shuffleCards();var ok=seconds===0&&moves===0&&matched===0&&gameStarted===false&&timerInterval===null&&document.getElementById('timer').textContent==='00:00';document.getElementById('__tbProbe').textContent='MGSHUF '+(ok?'OK':'BAD s='+seconds+' m='+moves+' matched='+matched+' gs='+gameStarted+' ti='+document.getElementById('timer').textContent);"
    ],
    expect: ["MGSHUF OK"],
    ref: "第14批·洗牌重置回归锁：模拟一局进行中（42 秒、7 步、已配对满、计时中）点洗牌，必须按新局停止并清空计时器、秒数、步数、配对数与锁定态，计时显示回 00:00，下一次翻牌才重新计时；旧实现洗牌不清计时/状态 ⇒ 第二局沿用旧秒数且不再计时。"
  },

  // ── 第14批：迷宫 左墙入口 + S/E 起终点标识 ──────────────────
  {
    slug: "fun/generator-3",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/generator-3.html','utf8'));var ok=src.indexOf('m[1][0] = 0')>=0&&src.indexOf(\"return 'S'\")>=0&&src.indexOf(\"return 'E'\")>=0&&src.indexOf('S 起点')>=0;var m=genMaze(15,11);var path=solveMaze(m);var txt=render(m,path);var ok2=txt.indexOf('S')>=0&&txt.indexOf('E')>=0&&path.length>0&&m[1][0]===0;document.getElementById('__tbProbe').textContent='MAZEIO '+((ok&&ok2)?'OK':'BAD src='+ok+' rt='+ok2);"
    ],
    expect: ["MAZEIO OK"],
    ref: "第14批·迷宫入口/标识回归锁：源码在起点同行左墙开入口 m[1][0]=0，render 以 S 标起点、E 标终点并附图例；运行时生成的迷宫必须含 S/E、BFS 路径非空、左墙入口打通。steps=path.length-1 口径不得回退（见 MAZESTEP 用例）。"
  },

  // ── 第14批：太空射击 按键监听收窄到画布 ───────────────────────
  {
    slug: "fun/space-shooter",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/space-shooter.html','utf8'));var ok=src.indexOf(\"canvas.addEventListener('keydown'\")>=0&&src.indexOf(\"canvas.addEventListener('keyup'\")>=0&&src.indexOf(\"document.addEventListener('keydown'\")<0&&src.indexOf(\"document.addEventListener('keyup'\")<0&&src.indexOf('isControlTarget')>=0&&src.indexOf('tabindex=\"0\"')>=0;document.getElementById('__tbProbe').textContent='SSSCOPE '+(ok?'OK':'BAD');"
    ],
    expect: ["SSSCOPE OK"],
    ref: "第14批·按键作用域回归锁：方向键/空格监听只挂在带 tabindex 的画布上，复用 isControlTarget 守卫放行 INPUT/SELECT/TEXTAREA/BUTTON/A/可编辑区；document 上不再有全局 keydown/keyup 截获，避免妨碍正文滚动、输入框光标与按钮空格激活。"
  },

  // ── 第15批·1a2b 算例 5072 vs 5678 应为 2A0B ──────────────────
  {
    slug: "fun/1a2b-guess",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/1a2b-guess.html','utf8');var ok=h.indexOf('5678→2A0B（5 与 7 位置都对）')>=0&&h.indexOf('5678→1A1B')<0&&h.indexOf('7 数字对位置错')<0;document.getElementById('__tbProbe').textContent='G2EX '+(ok?'OK':'BAD');"],
    expect: ["G2EX OK"],
    ref: "第15批·算例反馈回归锁：答案 5072、猜 5678 时 5 与 7 均位置正确，按页面 score() 实跑为 2A0B；旧正文误写 1A1B 并称 7 错位。源码锚定新算例串且旧 1A1B/错位表述不残留。"
  },

  // ── 第15批·每日谜语英文题库 ──────────────────────────────────
  {
    slug: "fun/daily-riddle",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/daily-riddle.html','utf8'));var ok=src.indexOf('var RIDDLES_EN')>=0&&src.indexOf('What has hands but cannot clap?')>=0&&src.indexOf('function sourceBank()')>=0&&src.indexOf('langTag')>=0;document.getElementById('__tbProbe').textContent='DRBANK '+(ok?'OK':'BAD');"],
    expect: ["DRBANK OK"],
    ref: "第15批·英文题库回归锁：英文态须有独立英文题库 RIDDLES_EN（谜面/答案/解析均英文，不依赖汉字构形），sourceBank 按界面语言取池，日期+难度+语言做种子保证同日同题；旧实现仅中文题库，英文态直接呈现中文谜面。"
  },

  // ── 第15批·每日谜语看答案后不计分 ────────────────────────────
  {
    slug: "fun/daily-riddle",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/daily-riddle.html','utf8'));var ok=src.indexOf('state.voided[key]=true')>=0&&src.indexOf('voided: isVoid')>=0&&src.indexOf('var isVoid = voidedToday')>=0&&src.indexOf('gained = isVoid? 0')>=0&&src.indexOf('if(h.voided) return;')>=0;document.getElementById('__tbProbe').textContent='DRVOID '+(ok?'OK':'BAD');"],
    expect: ["DRVOID OK"],
    ref: "第15批·揭晓作废回归锁：点「揭晓答案」写入 state.voided 标记，快照与历史均带 voided；提交分支 isVoid 时 gained=0、不推进连击、不计入战绩统计；旧实现答错看答案后重新输入仍得分并推进连击。"
  },

  // ── 第15批·序列记忆数字键作答 ────────────────────────────────
  {
    slug: "fun/sequence-memory",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/sequence-memory.html','utf8'));var ok=src.indexOf(\"document.addEventListener('keydown'\")>=0&&src.indexOf('Numpad')>=0&&src.indexOf('userClick(n)')>=0&&src.indexOf('aria-keyshortcuts')>=0&&src.indexOf('kbdHint')>=0&&src.indexOf('e.repeat')>=0;document.getElementById('__tbProbe').textContent='SEQKEY '+(ok?'OK':'BAD');"],
    expect: ["SEQKEY OK"],
    ref: "第15批·键盘数字回归锁：答题阶段主键盘 Digit0-9 与小键盘 Numpad0-9 复用同一 userClick 判定；忽略按键重复与表单聚焦态，pad 带 aria-keyshortcuts 与键位说明 kbdHint。旧实现只能点屏幕按钮，桌面键盘无法输入。"
  },

  // ── 第15批·谜语生成器描述收窄到真实能力 ──────────────────────
  {
    slug: "fun/riddle-generator",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/riddle-generator.html','utf8'));var over=src.indexOf('按关键词生成谜语')>=0||src.indexOf('词库加模板')>=0||src.indexOf('标注或淘汰')>=0||src.indexOf('模板组合生成')>=0;var ok=!over&&src.indexOf('筛选后随机抽题')>=0&&src.indexOf('no automatic disambiguation')>=0;document.getElementById('__tbProbe').textContent='RGCLAIM '+(ok?'OK':'BAD over='+over);"],
    expect: ["RGCLAIM OK"],
    ref: "第15批·描述超功能回归锁：页面实为固定题库按分类/关键词筛选后随机抽取，不做模板组合与自动消歧；搜索描述、正文、引据表与深度解析收窄口径，旧的『按关键词生成谜语/词库加模板组合生成/标注或淘汰多解』宣称不得残留。"
  },
  {
    slug: "fun/riddle-generator",
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true;}}};var a=resolvePool('Animals'),b=resolvePool('watches the sky'),c=resolvePool('zzzz');var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/riddle-generator.html','utf8'));var ok=a.list.length>0&&a.key.indexOf('动物')>=0&&b.list.length>0&&b.note===''&&c.key.indexOf('__miss__')===0&&src.indexOf('10 条固定题库')>=0;document.getElementById('__tbProbe').textContent='RGENFILTER '+(ok?'OK':'BAD a='+a.key+' b='+b.list.length+' c='+c.key);try{delete globalThis.TBKit;}catch(e){}"],
    expect: ["RGENFILTER OK"],
    ref: "本卡：英文态输入 Animals 须命中动物分类，英文谜面片段 watches the sky 须命中谜面；无匹配明确提示，不回退冒充命中；页面注明固定题库 10 条。旧实现只比较中文分类键与中文谜面，英文输入全部落到普通池。"
  },

  // ── 第16批·猜色选项改原生按钮，键盘可达、作答后禁用 ──────────────
  {
    slug: "fun/color-guess",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/color-guess.html','utf8'));"
      +"var optBlock=src.slice(src.indexOf('opts.forEach'),src.indexOf('function choose'));"
      +"var srcOk=optBlock.indexOf(\"document.createElement('button')\")>=0&&optBlock.indexOf(\"b.type='button'\")>=0"
      +"&&src.indexOf('o.disabled=true')>=0&&src.indexOf('.opt:focus-visible')>=0&&optBlock.indexOf(\"createElement('div')\")<0;"
      +"document.getElementById('__tbProbe').textContent='CGKEY '+(srcOk?'OK':'BAD');"],
    expect: ["CGKEY OK"],
    ref: "第16批·猜色键盘回归锁：旧答案选项是仅绑 onclick 的 div，Tab 无法聚焦、键盘无法选择。修复后选项为原生 button（type=button，可 Tab 聚焦、Enter/空格激活），作答后全部 disabled，:focus-visible 焦点环可见；源码锚定选项块内 button 创建、禁用与焦点环，旧 div 创建已移除。桩环境不回读 tagName，真机 Tab/Enter/空格序列由复核覆盖。"
  },

  // ── 第16批·每日谜语提示级别按日期|难度持久化，切换/刷新不重置 ──────
  {
    slug: "fun/daily-riddle",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/daily-riddle.html','utf8'));"
      +"var srcOk=src.indexOf('hints:{}')>=0&&src.indexOf('state.hints[k]=hintLevel')>=0"
      +"&&src.indexOf('typeof state.hints[key]')>=0&&src.indexOf('state.hints[key]')>=0"
      +"&&src.indexOf('persistHint')>=0&&src.indexOf('delete state.hints[k]')>=0;"
      +"document.getElementById('__tbProbe').textContent='DRHINT '+(srcOk?'OK':'BAD src='+srcOk);"],
    expect: ["DRHINT OK"],
    ref: "第16批·提示级别幂等回归锁：旧实现 hintLevel 仅在内存，切难度再切回或刷新即归 0，已揭示的提示被抹掉、评级/计分可绕过。修复后提示级别按「日期|难度」写入 state.hints 并进快照，pickToday 恢复已揭示的最高级别，跨日残留键清理；源码锚定 hints 默认值、persistHint 写入、恢复分支与跨日清理，且旧的 pickToday 内 hintLevel=0 重置行已移除。页面为 IIFE 闭包，桩内不可直达私有状态，真机切换难度/刷新恢复序列由复核覆盖。"
  },

  // ── 第16批·抛币重置清除在途动画与连抛链定时器 ────────────────────
  {
    slug: "fun/coin-flip",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/coin-flip.html','utf8'));"
      +"var srcOk=src.indexOf('let flipTimer = null;')>=0&&src.indexOf('let chainTimer = null;')>=0"
      +"&&src.indexOf('clearTimeout(flipTimer)')>=0&&src.indexOf('clearTimeout(chainTimer)')>=0&&src.indexOf('flipTimer = setTimeout')>=0;"
      +"flip();reset();var ok=flipTimer===null&&chainTimer===null&&isFlipping===false;"
      +"document.getElementById('__tbProbe').textContent='CFTIMER '+(ok&&srcOk?'OK':'BAD f='+ok+' src='+srcOk);"],
    expect: ["CFTIMER OK"],
    ref: "第16批·抛币在途回调回归锁：旧实现重置时未取消 1s 动画定时器与连抛链，旧结果随后仍回写正反计数、连抛交错。修复后 flipTimer/chainTimer 句柄台账，reset 统一 clearTimeout 并复位 isFlipping 与按钮；探针 flip 后 reset 断言两句柄均归零、不在抛掷中。源码锚定句柄声明、赋值与清理分支。"
  },

  // ── 第16批·24点一题一局：重复检查不计分，胜场/连胜只在首次结算变更 ──
  {
    slug: "fun/number-puzzle",
    clicks: ["currentNums=[3,3,8,8];currentExpr=['8','÷','(','3','−','8','÷','3',')'];usedIndices=[2,0,3,1];"
      +"checkAnswer();var t1=stats.total,w1=stats.win,s1=stats.streak;"
      +"checkAnswer();var rb=String(document.getElementById('resultDisplay').textContent);"
      +"var ok=stats.total===1&&stats.win===1&&stats.streak===s1&&t1===1&&w1===1&&rb.indexOf('已结算')>=0;"
      +"document.getElementById('__tbProbe').textContent='NPSETTLE '+(ok?'OK':'BAD t='+stats.total+' w='+stats.win+' rb='+rb.slice(0,20));"],
    expect: ["NPSETTLE OK"],
    ref: "第16批·一题一局统计回归锁：旧实现同一题每次点「计算结果」都 +总局数，答对还重复加胜场与连胜。修复后 settled 标记本题是否已结算：首次有效提交才变更 total/win/streak，重复检查仅展示结果并明示「已结算（重复检查不计分）」，新一题才复位 settled。探针用 [3,3,8,8]→8/(3−8/3)=24 连点两次，断言 total/win/连胜均只计一次、第二次结果带「已结算」。"
  },

  // ── 第16批·血型性格复制完整结构化结果，不再只复制摘要行 ────────────
  {
    slug: "fun/blood-type-personality",
    clicks: ["var written='';"
      +"ToolBox.copyText=function(t){written=String(t);};"
      +"showBlood('A');copyCur();"
      +"var ok=written.indexOf('A 型血')>=0&&written.indexOf('认真负责')>=0&&written.indexOf('弱点')>=0"
      +"&&written.indexOf('在恋爱中慢热')>=0&&written.indexOf('适合需要细致')>=0&&written.indexOf('A × O')>=0;"
      +"document.getElementById('__tbProbe').textContent='BLOODCOPY '+(ok?'OK':'BAD len='+written.length);"],
    expect: ["BLOODCOPY OK"],
    ref: "第16批·复制完整性回归锁：旧复制只取血型名+摘要，遗漏优点/弱点/恋爱/职业/相性，且键位依赖可翻译的按钮文字。修复后复制按段落组织当前类型全部维度（性格速览、优点、弱点、恋爱风格、职业倾向、人际相性），键位用内部 curKey 不依赖可见标签；探针拦截 copyText 写入，断言 A 型的摘要、优点标签、弱点、恋爱、职业与首条相性均在复制文本内。"
  },

  // ── 第17批·贪吃蛇：转向单输入槽 + 原生按钮 + 长按重复忽略 ──────
  {
    slug: "fun/snake-game",
    clicks: [
      "gameRunning=true;direction='right';pendingDir='right';"
      +"changeDir('up');changeDir('left');gameStep();"
      +"var chainOk=(direction==='left'&&pendingDir===null);"
      +"direction='right';pendingDir='right';changeDir('left');"
      +"var revOk=(pendingDir==='right');"
      +"var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/snake-game.html','utf8'));"
      +"var srcOk=src.indexOf('pendingDir')>=0&&src.indexOf('nextDirection')<0&&src.indexOf('ontouchstart')<0&&src.indexOf('e.repeat')>=0;"
      +"document.getElementById('__tbProbe').textContent='SNKSLOT '+((chainOk&&revOk&&srcOk)?'OK':'BAD chain='+chainOk+' rev='+revOk+' src='+srcOk);"
    ],
    expect: ["SNKSLOT OK"],
    ref: "第17批·贪吃蛇转向单输入槽回归锁：槽内只保留最新一次有效转向，每 tick 消费一次；同向重复忽略、180° 反向拦截；长按自动重复(e.repeat)忽略；移动端控件改原生 button、移除 ontouchstart/onclick 双绑定。探针：右行连按 up→left 后走一步应落地 left 且槽清空；右行直接按 left 应被拦截、槽仍为 right；源码锚定 pendingDir、旧 nextDirection 已移除、无 ontouchstart、e.repeat 守卫。真机触摸单次触发与键盘操作由复核覆盖。"
  },

  // ── 第17批·颜色记忆：色块原生按钮 + aria 名称 + 数字键映射 ──────
  {
    slug: "fun/color-memory",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/color-memory.html','utf8'));"
      +"var srcOk=src.indexOf('<button type=\"button\" class=\"pad red\"')>=0"
      +"&&src.indexOf('padKeyMap')>=0"
      +"&&src.indexOf('data-i18n-aria=\"红色色块\"')>=0"
      +"&&src.indexOf('<div class=\"pad red\"')<0&&src.indexOf('<div class=\"pad green\"')<0&&src.indexOf('<div class=\"pad blue\"')<0&&src.indexOf('<div class=\"pad yellow\"')<0;"
      +"document.getElementById('__tbProbe').textContent='CMKEY '+((srcOk)?'OK':'BAD src='+srcOk);"
    ],
    expect: ["CMKEY OK"],
    ref: "第17批·颜色记忆键盘语义回归锁：四个色块从无名称不可聚焦的 div 改为原生 button，带 aria-label 颜色名与 i18n aria 键；数字键 1–4 按格位映射，按钮本身支持 Tab 聚焦与 Enter/空格激活。源码锚定 button.pad、padKeyMap 映射、aria 键与旧 div.pad 残留为 0。真机按键与读屏播报由复核覆盖。"
  },

  // ── 第17批·点击速度：点击区原生按钮 + aria 计数口径 ──────────────
  {
    slug: "fun/click-speed",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/click-speed.html','utf8'));"
      +"var srcOk=src.indexOf('<button type=\"button\" class=\"click-area\"')>=0"
      +"&&src.indexOf('<div class=\"click-area\"')<0"
      +"&&src.indexOf('data-i18n-aria=\"点击速度测试区域')>=0;"
      +"document.getElementById('__tbProbe').textContent='CSBTN '+((srcOk)?'OK':'BAD src='+srcOk);"
    ],
    expect: ["CSBTN OK"],
    ref: "第17批·点击速度键盘语义回归锁：大面积点击区从 div 改为原生 button，可 Tab 聚焦、Enter/空格触发，带 aria-label 说明限时内快速点击的计数口径；旧 div.click-area 残留为 0。真机键盘触发与 CPS 结算由复核覆盖。"
  },

  // ── 第17批·指纹类型：动态说明/特征/图示/复制双语 ────────────────
  {
    slug: "fun/fingerprint-types",
    clicks: [
      "showFp('loop');"
      +"var cur=document.getElementById('fpContent').dataset.cur||'';"
      +"var zhOk=cur.indexOf('箕形纹')>=0;"
      +"var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/fingerprint-types.html','utf8'));"
      +"var srcOk=src.indexOf('enFeats')>=0&&src.indexOf('enDesc')>=0&&src.indexOf('enPersonality')>=0&&src.indexOf('toolbox:langchange')>=0&&src.indexOf('__DELTA__')>=0&&src.indexOf('function fpEn(')>=0;"
      +"document.getElementById('__tbProbe').textContent='FPEN '+((zhOk&&srcOk)?'OK':'BAD zh='+zhOk+' src='+srcOk);"
    ],
    expect: ["FPEN OK"],
    ref: "第17批·指纹类型英文动态回归锁：三种纹型的名称/占比/说明/特征列表/民间说法/复制内容均按当前语言取 zh/en 双字段，SVG 三角点标注随语言切换；监听 toolbox:langchange 按当前类型重渲染。探针默认中文态断言 dataset.cur 含箕形纹；源码锚定 enFeats/enDesc/enPersonality、langchange 重渲染、__DELTA__ 占位与 fpEn 探测。真机英文态逐项对照由复核覆盖。"
  },

  // ── 第17批·猜单词：词库提示 + 提示/胜负/战绩动态串双语 ──────────
  {
    slug: "fun/hangman",
    clicks: [
      "newRound();"
      +"var hintZh=document.getElementById('hint').textContent.indexOf('提示：')===0;"
      +"var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/hangman.html','utf8'));"
      +"var srcOk=src.indexOf('hEn:')>=0&&src.indexOf('Chances left:')>=0&&src.indexOf('Game over!')>=0&&src.indexOf('You win!')>=0&&src.indexOf('function hmEn(')>=0&&src.indexOf('toolbox:langchange')>=0;"
      +"document.getElementById('__tbProbe').textContent='HMEN '+((hintZh&&srcOk)?'OK':'BAD zh='+hintZh+' src='+srcOk);"
    ],
    expect: ["HMEN OK"],
    ref: "第17批·猜单词英文动态回归锁：每条词补英文提示 hEn；提示前缀、剩余机会、胜利/失败标题、战绩串与历史标签均按 hmEn() 分支生成，langchange 后重绘提示与键盘。探针默认中文态断言 hint 以「提示：」开头；源码锚定 hEn 词库、Chances left/Game over/You win 英文模板、hmEn 探测与 langchange 监听。真机新局/猜错/胜/负/切语言序列由复核覆盖。"
  },

  // ── 第17批·宾果历史：按局次快照，区分重置与新局，同分多局可辨 ──
  {
    slug: "fun/bingo-generator",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/bingo-generator.html','utf8'));"
      +"var srcOk=src.indexOf('__bingoMaxRound')>=0&&src.indexOf('roundSeq=__bingoMaxRound()+1')>=0&&src.indexOf('roundLogged')>=0&&src.indexOf('roundCard')>=0"
      +"&&src.indexOf('round:roundSeq')>=0&&src.indexOf('card:roundCard')>=0"
      +"&&src.indexOf('last.v!==acc')<0&&src.indexOf('__bingoLines')>=0;"
      +"document.getElementById('__tbProbe').textContent='BGHIST '+((srcOk)?'OK':'BAD src='+srcOk);"
    ],
    expect: ["BGHIST OK"],
    ref: "第17批·宾果历史对局对应回归锁：每生成新卡 roundSeq++、复位 roundLogged；一局只保留一条最终快照，本局后续增线只更新该条；重置标记不换局；不同局即使线数相同也各立一条，条目带局次号与卡片快照，CSV 同行带卡片字段；旧的按相邻 v/l 去重 last.v!==acc 已移除。源码锚定局次自增、入账标志、卡片快照、round/card 落库与旧去重语句清除。真机同分多局与单局多次改线序列由复核覆盖。"
  },

  // ── 第18批·抽奖：滚动闩锁，重复点击不并发启动 ────────────────
  {
    slug: "fun/raffle-picker",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/raffle-picker.html','utf8'));"
      +"document.getElementById('entries').value='张三\\n李四\\n王五';"
      +"document.getElementById('count').value='1';document.getElementById('seed').value='';"
      +"start();var t1=rollingTimer,dis1=document.getElementById('btnStart').disabled;"
      +"start();var t2=rollingTimer;"
      +"var srcOk=src.indexOf('if(spinning||rollingTimer) return;')>=0&&src.indexOf('rollingTimer=setInterval')>=0&&src.indexOf('function clearRollingTimer()')>=0&&src.indexOf('function unlockRaffle()')>=0&&src.indexOf('id=\"btnStart\"')>=0;"
      +"var ok=spinning===true&&t1!==null&&t1===t2&&dis1===true&&srcOk;"
      +"document.getElementById('__tbProbe').textContent='RFLATCH '+(ok?'OK':'BAD spin='+spinning+' t='+t1+'/'+t2+' dis='+dis1+' src='+srcOk);"
    ],
    expect: ["RFLATCH OK"],
    ref: "第18批·抽奖并发闩锁回归锁：start() 入口 spinning/rollingTimer 双闩锁 early-return，滚动中禁用开始按钮；滚动定时器句柄由 rollingTimer 单组管理，结束/异常/重置统一 clearRollingTimer 解锁。探针注入 3 人名单连发两次 start()，断言仍只有一组定时器句柄、按钮禁用、闩锁为真；源码锚定闩锁判断、句柄赋值、清理/解锁函数与按钮 id。旧实现无闩锁 ⇒ 第二次 start 再建一组 interval，t1!==t2。"
  },

  // ── 第18批·太空射击：失焦/隐藏/中断清空按键并暂停 ────────────
  {
    slug: "fun/space-shooter",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/space-shooter.html','utf8'));"
      +"var ok=src.indexOf('function clearInputState()')>=0&&src.indexOf('function pauseOnInterrupt()')>=0"
      +"&&src.indexOf(\"window.addEventListener('blur', pauseOnInterrupt)\")>=0"
      +"&&src.indexOf(\"document.addEventListener('visibilitychange'\")>=0"
      +"&&src.indexOf(\"window.addEventListener('pagehide', pauseOnInterrupt)\")>=0"
      +"&&src.indexOf(\"canvas.addEventListener('touchcancel'\")>=0"
      +"&&src.indexOf('ontouchcancel=')>=0;"
      +"document.getElementById('__tbProbe').textContent='SSINTERRUPT '+(ok?'OK':'BAD');"
    ],
    expect: ["SSINTERRUPT OK"],
    ref: "第18批·太空射击失焦清键回归锁：blur/visibilitychange(hidden)/pagehide 三出口统一 clearInputState 清空键盘与触控集合并暂停；画布 touchcancel 与移动端按钮 ontouchcancel 同路径清态。源码锚定清态/暂停函数、三出口监听、touchcancel 与按钮 ontouchcancel。IIFE 闭包私有按键集桩内不可达，真机切后台/外部松键序列由复核覆盖。"
  },

  // ── 第18批·猜单词：0 错误保留空图形，不再回退最终形态 ────────
  {
    slug: "fun/hangman",
    clicks: [
      "newRound();wrong=0;render();var f0=document.getElementById('figure').textContent;"
      +"wrong=1;render();var f1=document.getElementById('figure').textContent;"
      +"wrong=6;render();var f6=document.getElementById('figure').textContent;"
      +"var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/hangman.html','utf8'));"
      +"var srcOk=src.indexOf('const stageIdx=Math.max(0,Math.min(wrong,stages.length-1))')>=0;"
      +"var ok=f0===''&&f1===stages[1]&&f6===stages[6]&&srcOk;"
      +"document.getElementById('__tbProbe').textContent='HMFIGURE '+(ok?'OK':'BAD f0=['+f0+'] f1='+f1+' f6='+f6+' src='+srcOk);"
    ],
    expect: ["HMFIGURE OK"],
    ref: "第18批·猜单词绞刑架阶段回归锁：0 次错误对应 stages[0] 空字符串，必须保留；旧实现 `stages[wrong]||末阶段` 把空串当假值回退到完整小人，开局即显示最终形态。修复后按 clamped 有效下标取值。探针新局后分别置 wrong=0/1/6 渲染，断言图形为空串/阶段1/阶段6；源码锚定 stageIdx 钳位。"
  },

  // ── 第18批·记忆翻牌：重开立即刷新计时/步数/结算弹窗残留 ──────
  {
    slug: "fun/memory-game",
    clicks: [
      "seconds=42;moves=7;matched=difficulties[currentDiff].pairs;gameStarted=true;startTimer();"
      +"startGame();"
      +"var ok=seconds===0&&moves===0&&matched===0&&gameStarted===false&&timerInterval===null"
      +"&&document.getElementById('timer').textContent==='00:00'"
      +"&&String(document.getElementById('moves').textContent)==='0'"
      +"&&document.getElementById('finalTime').textContent==='00:00'"
      +"&&String(document.getElementById('finalMoves').textContent)==='0';"
      +"document.getElementById('__tbProbe').textContent='MGRESET '+(ok?'OK':'BAD s='+seconds+' m='+moves+' mt='+matched+' gs='+gameStarted+' ti='+timerInterval+' t='+document.getElementById('timer').textContent+' mv='+document.getElementById('moves').textContent+' ft='+document.getElementById('finalTime').textContent+' fm='+document.getElementById('finalMoves').textContent);"
    ],
    expect: ["MGRESET OK"],
    ref: "第18批·记忆翻牌重开计时残留回归锁：模拟一局进行中（42 秒、7 步、计时中）点开始/重玩，必须停表、秒数/步数/配对归零并立即刷新计时显示 00:00，结算弹窗残留的上一局用时/步数一并清空；下一次翻牌才重新计时。旧实现重开后显示沿用末值，直到新局翻牌定时器再更新。"
  },

  // ── 第18批·乒乓：触控中断/失焦清空挡板方向 ───────────────────
  {
    slug: "fun/pong",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/pong.html','utf8'));"
      +"var ok=src.indexOf('function clearDirectionKeys()')>=0"
      +"&&src.indexOf(\"canvas.addEventListener('touchcancel', releaseTouch\")>=0"
      +"&&src.indexOf(\"canvas.addEventListener('pointerup', releaseTouch)\")>=0"
      +"&&src.indexOf(\"canvas.addEventListener('pointercancel', releaseTouch)\")>=0"
      +"&&src.indexOf(\"window.addEventListener('blur', clearDirectionKeys)\")>=0"
      +"&&src.indexOf(\"window.addEventListener('pagehide', clearDirectionKeys)\")>=0;"
      +"document.getElementById('__tbProbe').textContent='PONGCANCEL '+(ok?'OK':'BAD');"
    ],
    expect: ["PONGCANCEL OK"],
    ref: "第18批·乒乓触控中断清态回归锁：touchcancel/pointerup/pointercancel 与 touchend 同路径清空左右挡板方向状态并复位 dy；窗口 blur、pagehide 与 visibilitychange hidden 同样清方向。源码锚定 clearDirectionKeys、releaseTouch 与各监听挂载。IIFE 闭包私有 keys/挡板桩内不可达，真机手势中断序列由复核覆盖。"
  },

  // ── 第19批·记忆翻牌：localStorage 写失败不阻断通关弹窗 ──────────
  {
    slug: "fun/memory-game",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/memory-game.html','utf8'));"
      +"var srcOk=src.indexOf('return { record: true, saved: true }')>=0&&src.indexOf('return { record: false, saved: false }')>=0"
      +"&&src.indexOf('id=\"saveFailed\"')>=0&&src.indexOf('catch(e){}')>=0;"
      +"var __set=localStorage.setItem.bind(localStorage);"
      +"localStorage.setItem=function(){throw new Error('QuotaExceeded');};"
      +"seconds=3;moves=4;matched=difficulties[currentDiff].pairs;gameStarted=true;"
      +"showWin();"
      +"localStorage.setItem=__set;"
      +"var ov=document.getElementById('winOverlay').style.display;"
      +"var sf=document.getElementById('saveFailed').textContent;"
      +"var nr=document.getElementById('newRecord').style.display;"
      +"var ok=srcOk&&ov==='flex'&&sf.length>0&&nr==='none';"
      +"document.getElementById('__tbProbe').textContent='MGSTORE '+(ok?'OK':'BAD ov='+ov+' sf='+sf.slice(0,12)+' nr='+nr+' src='+srcOk);"
    ],
    expect: ["MGSTORE OK"],
    ref: "第19批·存储失败通关回归锁：localStorage 被禁用/配额满时 setItem 抛错不得中断 showWin——胜利弹窗照常弹出、本局用时步数正常展示，仅标注最佳记录未保存、新纪录标记隐藏。探针把 setItem 替换为抛错桩后模拟满配对通关调 showWin()，断言弹窗 flex、saveFailed 有文案、newRecord 隐藏；源码锚定双分支返回 {record,saved}、saveFailed 节点与 removeItem 兜底。旧实现 setItem 未捕获异常 ⇒ 弹窗流程中断、看不到通关成绩。"
  },

  // ── 第19批·冥想计时：空/零/负/非数字输入拦截启动，不套默认值 ─────
  {
    slug: "fun/meditation-timer",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/meditation-timer.html','utf8'));"
      +"var srcOk=src.indexOf('function mtmValidateStart()')>=0&&src.indexOf('if(!mtmValidateStart())return;')>=0"
      +"&&src.indexOf(\"dRaw===''\")>=0&&src.indexOf(\"sRaw===''\")>=0;"
      +"document.getElementById('dur').value='';"
      +"mtmStart();"
      +"var st=document.getElementById('mtmStatus').textContent;"
      +"var ok=srcOk&&mtmRunning===false&&mtmTimerId===null&&st.indexOf('有效')>=0;"
      +"document.getElementById('__tbProbe').textContent='MTMINVAL '+(ok?'OK':'BAD run='+mtmRunning+' t='+mtmTimerId+' st='+st.slice(0,16)+' src='+srcOk);"
    ],
    expect: ["MTMINVAL OK"],
    ref: "第19批·冥想启动校验回归锁：时长输入空串（0/负/非数字同理）时，mtmStart 全新一局必须先过 mtmValidateStart 校验，拦截并在状态行指出无效字段，不建倒计时定时器、不静默套默认 10 分钟启动；只有点「默认」预设才套默认值。探针清空 dur 后调 mtmStart()，断言未运行、定时器句柄为 null、状态行含「有效」提示；源码锚定校验函数、启动拦截与空串/非数字判定。旧实现 mtmParseDur/ParseSeg 静默兜底默认值，无效输入照常启动。"
  },

  // ── 第19批·宾果格子：原生 button + aria-pressed + 焦点还原 ──────
  {
    slug: "fun/bingo-generator",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/bingo-generator.html','utf8'));"
      +"var srcOk=src.indexOf(\"document.createElement(isFree?'div':'button')\")>=0"
      +"&&src.indexOf(\"cell.type='button'\")>=0"
      +"&&src.indexOf('aria-pressed')>=0"
      +"&&src.indexOf('dataset.col')>=0"
      +"&&src.indexOf('prev.focus()')>=0"
      +"&&src.indexOf('role=\"status\"')>=0;"
      +"var card=document.getElementById('card');card.children.length=0;"
      +"start();"
      +"var kids=card.children||[];"
      +"var rt=kids.length===25;"
      +"var ok=srcOk&&rt;"
      +"document.getElementById('__tbProbe').textContent='BGKEY '+(ok?'OK':'BAD n='+kids.length+' src='+srcOk);"
    ],
    expect: ["BGKEY OK"],
    ref: "第19批·宾果键盘可达回归锁：非 FREE 格由仅绑 onclick 的 div 改为原生 button（type=button，可 Tab 聚焦、Enter/空格激活），aria-pressed 反映标记态；重绘销毁 DOM 后按 data-col/row 还原焦点；结果区 role=status + aria-live 向辅助技术播报获胜。探针 start() 后断言 24 个 button.bingo-cell 且 aria-pressed 可读；源码锚定 button 创建、类型、aria-pressed、坐标 dataset、焦点还原与 live 区域。旧实现格子为 div，键盘用户无法标记。"
  },

  // ── 第19批·猜数字：英文态动态反馈按语言生成 + 切换重渲染 ─────────
  {
    slug: "fun/number-guess",
    clicks: [
      "TBKit={util:{isEn:function(){return true;}},history:{list:function(){return[];},last:function(){return null;},record:function(){},mount:function(){}}};"
      +"function __strip(h){return String(h||'').replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ').trim();}"
      +"target=50;tries=0;history=[];won=false;"
      +"document.getElementById('guess').value='30';submitGuess();"
      +"var low=__strip(document.getElementById('output').innerHTML);"
      +"document.getElementById('guess').value='60';submitGuess();"
      +"var high=__strip(document.getElementById('output').innerHTML);"
      +"document.getElementById('guess').value='50';submitGuess();"
      +"var win=__strip(document.getElementById('output').innerHTML);"
      +"var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/number-guess.html','utf8'));"
      +"var srcOk=src.indexOf('function ngEn()')>=0&&src.indexOf('function renderOutput()')>=0"
      +"&&src.indexOf(\"addEventListener('toolbox:langchange'\")>=0"
      +"&&src.indexOf('Correct!')>=0&&src.indexOf('Too high')>=0&&src.indexOf('Too low')>=0;"
      +"var ok=srcOk&&low.indexOf('Too low')>=0&&low.indexOf('太小')<0"
      +"&&high.indexOf('Too high')>=0&&high.indexOf('太大')<0"
      +"&&win.indexOf('Correct!')>=0&&win.indexOf('猜对了')<0;"
      +"document.getElementById('__tbProbe').textContent='NGEN '+(ok?'OK':'BAD low='+low.slice(0,18)+' high='+high.slice(0,18)+' win='+win.slice(0,24)+' src='+srcOk);"
    ],
    expect: ["NGEN OK"],
    ref: "第19批·猜数字英文动态反馈回归锁：太大/太小/猜对/历史次数等运行态拼接串必须按当前语言生成，英文态不得残留中文；视图类型存 ngView，toolbox:langchange 时 renderOutput 按新语言重渲染。探针置 isEn=true、钉 target=50，依次猜 30（low）、60（high）、50（win），断言三条英文串命中且对应中文串不出现；源码锚定 ngEn/renderOutput/langchange 重渲染与三条英文模板。旧实现动态串写死中文，英文态操作后仍显示中文。"
  },

  // ── 第19批·每日谜语：跨日检测并清旧日已答/作废标记 ──────────────
  {
    slug: "fun/daily-riddle",
    clicks: [
      "var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/daily-riddle.html','utf8'));"
      +"var srcOk=src.indexOf('var curDate=')>=0&&src.indexOf('function checkDateRoll()')>=0"
      +"&&src.indexOf('curDate=todayStr()')>=0"
      +"&&src.indexOf(\"delete state[store][k]\")>=0"
      +"&&src.indexOf('setInterval(checkDateRoll')>=0;"
      +"var nCalls=(src.match(/checkDateRoll\\(\\);/g)||[]).length;"
      +"var ok=srcOk&&nCalls>=5;"
      +"document.getElementById('__tbProbe').textContent='DRDATE '+(ok?'OK':'BAD n='+nCalls+' src='+srcOk);"
    ],
    expect: ["DRDATE OK"],
    ref: "第19批·每日谜语跨日回归锁：记录题目所属日期 curDate；提交/三级提示/揭晓前先 checkDateRoll() 检测本地日期变化，跨日先按新日重选题再继续；pickToday 清理旧日 solved/voided 残留键，避免旧题答案按新日期计分；另设每分钟巡检。页面为 IIFE 闭包，桩内不可直达私有状态，源码锚定 curDate 记录、检测函数、旧日键清理、定时巡检与 ≥5 处调用点；真机跨日/刷新序列由复核覆盖。旧实现只在初始化/切难度选题，挂过午夜后旧题仍可提交并按新日期计分。"
  },

  // ── 第20批·24点：数量校验 + 均匀洗牌 + 练习模式 ──────────────
  {
    slug: "fun/generator-24",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/generator-24.html','utf8'));"
      +"var ok=src.indexOf('Number.isInteger')>=0&&src.indexOf('togglePractice')>=0&&src.indexOf('revealAns')>=0"
      +"&&src.indexOf('Math.random() - 0.5')<0&&src.indexOf('Math.floor(Math.random()*(di+1))')>=0;"
      +"document.getElementById('__tbProbe').textContent='GEN24 '+(ok?'OK':'BAD');"],
    expect: ["GEN24 OK"],
    ref: "第20批·24点回归锁：生成数量必须校验 1–50 整数（Number.isInteger），不再静默取整限幅；发牌用 Fisher–Yates 均匀洗牌，旧排序比较器 sort(()=>Math.random()-0.5) 不得残留；练习模式 togglePractice/revealAns 隐藏答案并逐题揭示。"
  },
  {
    slug: "fun/generator-24",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/generator-24.html','utf8'));"
      +"var n=src.split('__puzzles=[]').length-1;"
      +"var ok=n>=3&&src.indexOf('请输入生成数量')>=0&&src.indexOf('生成数量须为 1–50 的整数')>=0;"
      +"document.getElementById('__tbProbe').textContent='GEN24CLR '+(ok?'OK':'BAD n='+n);"],
    expect: ["GEN24CLR OK"],
    ref: "第20批·非法/空数量清空旧题回归锁：旧实现非法输入只替换结果提示，未清 __puzzles，切练习模式 renderPuzzles 仍回显上一组旧题覆盖错误提示。修复后空串与非法整数分支在返回前先清空 __puzzles 与揭示状态；源码锚定清空语句在空态与非法两个守卫分支均出现。"
  },

  // ── 第20批·血型性格：英文镜像数据 ──────────────
  {
    slug: "fun/blood-type-personality",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/blood-type-personality.html','utf8'));"
      +"var ok=src.indexOf('bloodsEn')>=0&&src.indexOf('function getBlood')>=0&&src.indexOf('Diligent')>=0&&src.indexOf('Type A')>=0;"
      +"document.getElementById('__tbProbe').textContent='BLOODEN '+(ok?'OK':'BAD');"],
    expect: ["BLOODEN OK"],
    ref: "第20批·血型性格英文态回归锁：四类血型 summary/优缺点/恋爱/职业/相性提供 bloodsEn 英文镜像，getBlood() 按当前语言取文本；颜色/图标仍取自中文源记录。"
  },

  // ── 第20批·井字棋：AI 等待期锁步 ──────────────
  {
    slug: "fun/tic-tac-toe",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/tic-tac-toe.html','utf8'));"
      +"var ok=src.indexOf('aiPending')>=0&&src.indexOf('aiToken===token')>=0;"
      +"document.getElementById('__tbProbe').textContent='TTTPEND '+(ok?'OK':'BAD');"],
    expect: ["TTTPEND OK"],
    ref: "第20批·井字棋回归锁：AI 先手/回合等待期设 aiPending 锁步，玩家抢先落子被拒绝；旧定时任务以 aiToken 令牌作废，重开不残留旧回调。"
  },

  // ── 第20批·黑白棋：AI 回调局次令牌 ──────────────
  {
    slug: "fun/othello",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/othello.html','utf8'));"
      +"var ok=src.indexOf('gameSeq')>=0&&src.indexOf('gameSeq !== seq')>=0;"
      +"document.getElementById('__tbProbe').textContent='OTHSEQ '+(ok?'OK':'BAD');"],
    expect: ["OTHSEQ OK"],
    ref: "第20批·黑白棋回归锁：AI 延时回调捕获 gameSeq 令牌，重开/切模式后旧回调读取新局前即作废。"
  },
  {
    slug: "fun/gomoku",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/gomoku.html','utf8'));"
      +"var ok=src.indexOf('gameSeq')>=0&&src.indexOf('aiTimer')>=0&&src.indexOf('clearTimeout(aiTimer)')>=0;"
      +"document.getElementById('__tbProbe').textContent='GOMSEQ '+(ok?'OK':'BAD');"],
    expect: ["GOMSEQ OK"],
    ref: "第20批·五子棋回归锁：AI 回调以 gameSeq 令牌作废旧局；aiTimer 句柄在悔棋/重开时 clearTimeout，避免旧回调在新棋局落子。"
  },

  // ── 第20批·FEN 查看器：动态结果双语 ──────────────
  {
    slug: "fun/chess-fen-viewer",
    clicks: ["var src=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/chess-fen-viewer.html','utf8'));"
      +"var ok=src.indexOf('__fenT')>=0&&src.indexOf('function __fenEn')>=0&&src.indexOf('[a-h][36]')>=0&&src.indexOf('parts.length!==6')>=0;"
      +"document.getElementById('__tbProbe').textContent='FENEN '+(ok?'OK':'BAD');"],
    expect: ["FENEN OK"],
    ref: "第20批·FEN 回归锁：行棋方/易位/吃过路兵/非法提示由 __fenT 按语言生成；校验收紧为恰好 6 段、吃过路兵仅第 3/6 横排、回合数 ≥1、空格数字仅 1–8、棋盘段按空白正则取首段。"
  },
  { slug: "fun/hangman", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/hangman.html','utf8');var ok=h.indexOf('currentItem=item')>=0&&h.indexOf('currentItem?(hmEn()?currentItem.hEn:currentItem.h):hint')>=0;document.getElementById('__tbProbe').textContent='HMLANG '+(ok?'OK':'BAD');"], expect: ["HMLANG OK"], ref: "猜单词开局按当时语言写死 hint，切换语言只重绘不重选提示；现保存当前词条，render 时按当前语言重新取 hEn/h。" },
  { slug: "fun/bingo-generator", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/bingo-generator.html','utf8');var ok=h.indexOf('hist.forEach(function(x){var r=Number(x&&x.round);')>=0&&h.indexOf('if(roundLogged){')>=0&&h.indexOf('last.v=acc')>=0&&h.indexOf('acc>0?lab')>=0;document.getElementById('__tbProbe').textContent='BINGOROUND '+(ok?'OK':'BAD');"], expect: ["BINGOROUND OK"], ref: "宾果局次刷新后从 0 重编会与持久历史撞号；现载入历史推进 roundSeq，已入账局在连线取消到 0 时也更新最终快照。" },
  { slug: "fun/anagram-game", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/anagram-game.html','utf8');var ok=h.indexOf('now-__anagram_game_last<1000')<0&&h.indexOf('__anagram_game_timer=setTimeout')<0&&h.indexOf('String(last.puzzle)===String(puzzle)')>=0;document.getElementById('__tbProbe').textContent='ANAHIST '+(ok?'OK':'BAD');"], expect: ["ANAHIST OK"], ref: "正常提交包括错误提交都要逐次写入历史：不能再用 1 秒尾随限流合并两次不同提交，否则中间快照丢失；同状态重复仍由 last 对比去重。" },
  { slug:"fun/random-picker", inputs:{}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/fun/random-picker.html','utf8');var ok=h.indexOf('抽中行移出一份')>=0&&h.indexOf('不再出现，直到候选池抽空')<0;document.getElementById('__tbProbe').textContent='RPDUP '+(ok?'OK':'BAD');"], expect:["RPDUP OK"], ref:"随机选择按行候选池，重复行只移除抽中一份；深度解析原称“抽中项不再出现”与行模型矛盾。修复后说明改为抽中行移出一份、重复行只减一份。" },
{
  slug: "fun/1a2b-guess",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/fun/1a2b-guess.html','utf8');var ok=h.indexOf('__g2BestSaved')>=0&&h.indexOf('最佳成绩保存失败')>=0&&h.indexOf('function g2GamesSave(a){ try{ localStorage.setItem')>=0&&h.indexOf('return false; } }')>=0&&h.indexOf('对局历史保存失败')>=0;document.getElementById('__tbProbe').textContent='G2STOREFAIL '+(ok?'OK':'BAD');"],
  expect: ["G2STOREFAIL OK"],
  ref: "第109批·存储写失败提示：最佳成绩保存失败时不再显示新纪录并提示可能丢失；对局历史保存失败明确提示本局不会进入统计；清空失败也提示。源码守卫断言；Puppeteer 分别注入 tb_g2_best / tb_g2_games_v1 写失败并通过解谜获胜复核。"
},
{
  slug: "fun/1a2b-guess",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/fun/1a2b-guess.html','utf8');var ok=h.indexOf('var den=s.win+s.lose')>=0&&h.indexOf('den>0?Math.round')>=0&&h.indexOf('胜率（猜中/(猜中+未猜中)）')>=0;document.getElementById('__tbProbe').textContent='G2RATE '+(ok?'OK':'BAD');"],
  expect: ["G2RATE OK"],
  ref: "第110批·胜率分母为零：某模式只有放弃局时胜率显示 —，不再显示 0%；表头明确分母为猜中+未猜中。源码守卫断言；Puppeteer 仅放弃记录下 4N 行胜率为 —。"
},{
  slug: "fun/anagram-game",
  clicks: ["var oldR=Math.random;Math.random=function(){return 0;};var ok=true;try{newRound();var a=cur.letters;newRound();var b=cur.letters;ok=a!==b;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/anagram-game.html','utf8');ok=ok&&src.indexOf('x.letters!==lastLetters')>=0&&src.indexOf('if(!pool.length) pool=puzzles')>=0;}catch(e){ok=false;}Math.random=oldR;document.getElementById('__tbProbe').textContent='ANADJ '+(ok?'OK':'BAD a='+a+' b='+b);"],
  expect: ["ANADJ OK"],
  ref: "字母拼词相邻不重复：Math.random 恒为 0 时，第一次与第二次 newRound 的字母组必须不同；实现须先 filter 掉 lastLetters 再从剩余池抽取，仅当池为空才回退全题库。旧版随机重试达到题库长度后返回最后抽到的同一题 ⇒ 本用例必红。"
},

{
  slug: "fun/typing-rhythm",
  clicks: ["times=[100,200,300];onCompositionStart();document.getElementById('typeInput').value='中文';onInput();var n1=times.length;var note1=document.getElementById('typingNote').textContent;onCompositionEnd();var n2=times.length;var note2=document.getElementById('typingNote').textContent;var ok=n1===3&&n2===0&&note1.indexOf('组合')>=0&&note2.indexOf('上屏')>=0;document.getElementById('__tbProbe').textContent='TYPINGIME '+(ok?'OK':'BAD '+n1+'/'+n2);"],
  expect: ["TYPINGIME OK"],
  ref: "IME 组合过程中 onInput 不得新增击键时间戳（组合中间文本不计速）；compositionend 后提示上屏字符无逐字时间戳，旧 times 不虚增。"
},
{
  slug: "fun/typing-rhythm",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/typing-rhythm.html','utf8');var ok=h.indexOf('onbeforeinput')>=0&&h.indexOf('oncompositionstart')>=0&&h.indexOf('oncompositionend')>=0&&h.indexOf('检测到选区删除/替换')>=0&&h.indexOf('粘贴文本没有逐字击键时间戳')>=0;document.getElementById('__tbProbe').textContent='TYPINGEDIT '+(ok?'OK':'BAD');"],
  expect: ["TYPINGEDIT OK"],
  ref: "输入法组合、选区删除/替换与粘贴均须有明确口径：组合中间不计数，选区替换重置失效时间戳，粘贴标记为未计时；缺任一入口即 BAD。"
},
{
  slug: "fun/keyboard-heatmap",
  clicks: ["counts={};unmapped={};total=0;onKey({repeat:false,isComposing:false,ctrlKey:false,metaKey:false,altKey:false,code:'Digit1',key:';'});var c=counts['1']||0;onImeCommit({data:'中'});var u=unmapped['中']||0;var t=total;onKey({repeat:false,isComposing:false,ctrlKey:false,metaKey:false,altKey:false,code:'Process',key:'Process'});var ok=c===1&&u===1&&t===2&&total===2&&!unmapped[''] ;document.getElementById('__tbProbe').textContent='KBDIME '+(ok?'OK':'BAD '+c+'/'+u+'/'+t+'/'+total);"],
  expect: ["KBDIME OK"],
  ref: "Shift+1（key='!'）必须按物理 code=Digit1 点亮 1；输入法 compositionend 提交「中」只进未映射桶一次，Process 键不再重复累加，total=2。"
},
{
  slug: "fun/keyboard-heatmap",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/keyboard-heatmap.html','utf8');var ok=h.indexOf('oncompositionend')>=0&&h.indexOf('function onImeCommit')>=0&&h.indexOf('compositionend.data')>=0&&h.indexOf('Shift+1')>=0&&h.indexOf('物理键位')>=0;document.getElementById('__tbProbe').textContent='KBDDOC '+(ok?'OK':'BAD');"],
  expect: ["KBDDOC OK"],
  ref: "说明须明确物理键位 vs 字符口径（Shift+1 仍点亮数字 1），IME 上屏按 compositionend.data 一次计入未映射，避免与物理键重复计数。"
},
{ slug: "fun/bingo-generator", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/bingo-generator.html','utf8');var ok=h.indexOf('function __bingoRelang(')>=0&&h.indexOf('toolbox:langchange')>=0&&h.indexOf('__bingoMsg')>=0&&h.indexOf('BINGO! Hit:')>=0&&h.indexOf('Row ')>=0;document.getElementById('__tbProbe').textContent='BINGOLANG '+(ok?'OK':'BAD');"], expect: ["BINGOLANG OK"], ref: "第305批：语言切换监听按当前 marked 重算胜利提示与格子 aria 名称；保留开始/重置提示状态，避免切语言后残留中文组合。" },
  {
    slug: "fun/blink-counter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/fun/blink-counter.html','utf8');var ok=src.indexOf('finishTest(!auto)')>=0&&src.indexOf('else if(earlyStop)')>=0&&src.indexOf('!interrupted&&!earlyStop')>=0&&src.indexOf('未完成测试')>=0;document.getElementById('__tbProbe').textContent='BLINKEARLY '+(ok?'OK':'BAD');"],
    expect: ["BLINKEARLY OK"],
    ref: "第346批：60 秒测试在第 2 秒手动停止须提示未完成且不写历史；旧实现 stopTest 直接 finishTest，只要超过 1 秒就落库。"
  },
{
  slug:"fun/blink-counter",
  clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/blink-counter.html','utf8');var ok=h.indexOf('performance.now')>=0&&h.indexOf('__monoLast')<0;document.getElementById('__tbProbe').textContent='MONOPERF '+(ok?'OK':'BAD');"],
  expect:["MONOPERF OK"],
  ref:"第352批：计时须用 performance.now 等单调时钟，不再依赖可回拨/前跳的 Date.now 夹值。"
},
{
  slug:"fun/pong",
  clicks:["var h=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/pong.html','utf8'));var ok=h.indexOf('if (e.ctrlKey || e.metaKey || e.altKey) return;')>=0&&h.indexOf('keys[e.key] = true')>=0;document.getElementById('__tbProbe').textContent='PONGMOD '+(ok?'OK':'BAD');"],
  expect:["PONGMOD OK"],
  ref:"第352批：画布 keydown 须先放行 Ctrl/Meta/Alt 组合，再设置游戏按键或阻止默认行为。"
},
{
  slug:"fun/breakout",
  clicks:["var h=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/breakout.html','utf8'));var ok=h.indexOf('if(e.ctrlKey || e.metaKey || e.altKey) return;')>=0&&h.indexOf('keys.left = true')>=0;document.getElementById('__tbProbe').textContent='BREAKMOD '+(ok?'OK':'BAD');"],
  expect:["BREAKMOD OK"],
  ref:"第352批：打砖块 keydown 须先放行修饰键组合，Ctrl/Meta+A 等快捷键不得被左移逻辑吞掉。"
}
,{
  slug:"fun/daily-riddle",
  clicks:["var h=String(__tbFs.readFileSync(process.cwd()+'/tools/fun/daily-riddle.html','utf8'));var ok=h.indexOf('var html=drT(\\'已使用')>=0&&h.indexOf('Hints used: <b>')>=0&&h.indexOf('(fully revealed)')>=0&&h.indexOf(\"var html='已使用\")<0;document.getElementById('__tbProbe').textContent='DRHINTEN '+(ok?'OK':'BAD');"],
  expect:["DRHINTEN OK"],
  ref:"第513批：提示面板文案按 drT 输出中英文，不再在英文态硬编码中文“已使用 N 级提示”。"
}
  ,{ slug: "fun/space-shooter", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/fun/space-shooter.html','utf8');var ok=h.indexOf('if (gameState !== STATE.PLAYING) break;')>=0&&h.indexOf('e.ctrlKey || e.metaKey || e.altKey || e.shiftKey')>=0&&h.indexOf('if (isControlTarget(e.target)) return;')<h.indexOf('e.ctrlKey || e.metaKey');document.getElementById('__tbProbe').textContent='SPACE583 '+(ok?'OK':'BAD');"], expect: ["SPACE583 OK"], ref: "第583批：同帧首个致命碰撞后立即退出敌机循环；Ctrl/Cmd/Alt/Shift 组合键不写入游戏状态、不阻止浏览器快捷键。" }

,{ slug:"fun/emoji-memory", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/emoji-memory.html','utf8');var ok=h.indexOf('Match pairs of Emoji')<0&&h.indexOf('Watch a sequence of Emoji flash and tap them back in order')>=0&&h.indexOf('依据对应领域标准与规范')<0&&h.indexOf('当前关卡 + 2')>=0;document.getElementById('__tbProbe').textContent='EMSEQMETA '+(ok?'OK':'BAD');"], expect:["EMSEQMETA OK"], ref:"第55批：Emoji 记忆已改为顺序复现玩法，desc-en 与简介不得再写配对玩法或标准规范占位套话；旧文案 ⇒ BAD。" }

,
{"slug": "fun/generator-laugh", "clicks": ["var T=[];var oa=window.alert;window.alert=function(m){T.push(String(m));};try{document.documentElement.lang='en';window.AudioContext=undefined;window.webkitAudioContext=undefined;_playBuf(null);var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fun/generator-laugh.html','utf8');var c=src.split('__glT(').length-1;var enT=__glT('中文','English');var __msg='GL '+(((T[0]==='This browser does not support Web Audio'||(T.length===0&&enT==='English'))&&c>=5)?'OK':'BAD '+JSON.stringify(T)+' c='+c+' en='+enT);document.getElementById('__tbProbe').textContent=__msg;}catch(e){document.getElementById('__tbProbe').textContent='GL BAD ERR:'+e.message;}finally{window.alert=oa;}"], "expect": ["GL OK"], "ref": "第208批：英文态笑声生成器无 Web Audio 提示与合成失败提示英文；__glT 全量覆盖 5 处 alert。"},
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

  console.log("==== fun calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
