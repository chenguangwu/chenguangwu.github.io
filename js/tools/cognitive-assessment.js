/* cognitive-assessment.js
 * 自动外置自 tools/tools/cognition/cognitive-assessment.html —— 由 scripts/extract_inline_scripts.py 生成。
 * 请勿直接编辑本文件；修改请改源 HTML 后重跑脚本。
 */
(function () {
  'use strict';

  /* ============================================================
   * 0 · 基础设施：语言、DOM、随机数、精确计时、声音
   * ========================================================== */
  function $(id) { return document.getElementById(id); }
  function isEn() { return !!(window.I18n && window.I18n.get && window.I18n.get() === 'en-US'); }
  function B(zh, en) { return isEn() ? en : zh; }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function nf(v, d) { var x = Number(v); return isFinite(x) ? x.toFixed(d == null ? 0 : d) : '—'; }
  // 焦点落在按钮/输入框等可交互控件上时，测试快捷键不得拦截其 Space/Enter 与输入行为
  function isControlTarget(t) {
    if (!t || !t.tagName) { return false; }
    var tag = t.tagName.toUpperCase();
    return tag === 'BUTTON' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'A' || tag === 'OPTION';
  }

  function rndInt(n) {
    if (window.crypto && window.crypto.getRandomValues) {
      var a = new Uint32Array(1);
      window.crypto.getRandomValues(a);
      return a[0] % n;
    }
    return Math.floor(Math.random() * n);
  }
  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = rndInt(i + 1), t = arr[i];
      arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // requestAnimationFrame 计时器：所有刺激呈现与 ISI 都走它，避免 setTimeout 的节流与漂移
  var Clock = (function () {
    var jobs = [], running = false;
    function tick(ts) {
      var now = performance.now();
      for (var i = jobs.length - 1; i >= 0; i--) {
        if (now >= jobs[i].at) {
          var j = jobs.splice(i, 1)[0];
          try { j.fn(now); } catch (e) { /* 单个回调异常不影响时钟 */ }
        }
      }
      if (jobs.length) { requestAnimationFrame(tick); } else { running = false; }
    }
    return {
      after: function (ms, fn) {
        var j = { at: performance.now() + ms, fn: fn };
        jobs.push(j);
        if (!running) { running = true; requestAnimationFrame(tick); }
        return j;
      },
      cancel: function (j) { var i = jobs.indexOf(j); if (i >= 0) { jobs.splice(i, 1); } },
      clear: function () { jobs.length = 0; }
    };
  })();

  var SOUND = true, AC = null;
  function audio() {
    if (AC === null) {
      try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = false; }
    }
    return AC || null;
  }
  function beep(freq, ms, type) {
    if (!SOUND) { return; }
    var c = audio();
    if (!c) { return; }
    try {
      if (c.state === 'suspended') { c.resume(); }
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq;
      o.connect(g); g.connect(c.destination);
      var t = c.currentTime;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.14, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
      o.start(t); o.stop(t + ms / 1000 + 0.03);
    } catch (e) { /* 无音频设备时静默 */ }
  }

  /* ============================================================
   * 1 · 常模表与统计
   * ========================================================== */
  // norm[ageBand] = [mean, sd]；dir=-1 表示原始分越小越好
  var MEASURES = [
    { k: 'srt', test: 'srt', zh: '简单反应时', en: 'Simple reaction time', unit: 'ms', dir: -1, dom: 'attn',
      norm: { a: [272, 34], b: [286, 38], c: [312, 46], d: [348, 58] } },
    { k: 'crt', test: 'crt', zh: '选择反应时', en: 'Choice reaction time', unit: 'ms', dir: -1, dom: 'attn',
      norm: { a: [402, 52], b: [421, 56], c: [462, 66], d: [514, 82] } },
    { k: 'dsf', test: 'dsf', zh: '数字广度正背', en: 'Digit span forward', unit: '位', unitEn: 'digits', dir: 1, dom: 'wm',
      norm: { a: [6.9, 1.2], b: [6.7, 1.2], c: [6.3, 1.3], d: [5.9, 1.3] } },
    { k: 'dsb', test: 'dsb', zh: '数字广度倒背', en: 'Digit span backward', unit: '位', unitEn: 'digits', dir: 1, dom: 'wm',
      norm: { a: [5.2, 1.3], b: [5.0, 1.3], c: [4.6, 1.3], d: [4.1, 1.4] } },
    { k: 'nback', test: 'nback', zh: '2-back 正确率', en: '2-back accuracy', unit: '%', dir: 1, dom: 'wm',
      norm: { a: [88, 8], b: [86, 9], c: [81, 10], d: [75, 12] } },
    { k: 'sdmt', test: 'sdmt', zh: '符号数字正确数', en: 'Symbol-digit correct', unit: '个', unitEn: 'items', dir: 1, dom: 'ps',
      norm: { a: [54, 9], b: [51, 9], c: [45, 9], d: [37, 10] } },
    { k: 'tmta', test: 'tmt', zh: '连线 TMT-A 耗时', en: 'Trail Making A time', unit: '秒', unitEn: 's', dir: -1, dom: 'ps',
      norm: { a: [24, 7], b: [27, 8], c: [33, 10], d: [43, 14] } },
    { k: 'stroop', test: 'stroop', zh: 'Stroop 干扰量', en: 'Stroop interference', unit: 'ms', dir: -1, dom: 'ef',
      norm: { a: [96, 44], b: [106, 48], c: [131, 56], d: [166, 66] } },
    { k: 'tmtb', test: 'tmt', zh: '连线 TMT-B 耗时', en: 'Trail Making B time', unit: '秒', unitEn: 's', dir: -1, dom: 'ef',
      norm: { a: [53, 15], b: [59, 17], c: [72, 21], d: [96, 30] } }
  ];
  var MEAS_MAP = {};
  MEASURES.forEach(function (m) { MEAS_MAP[m.k] = m; });

  var DOMAINS = [
    { k: 'attn', zh: '注意力', en: 'Attention' },
    { k: 'wm', zh: '工作记忆', en: 'Working memory' },
    { k: 'ps', zh: '加工速度', en: 'Processing speed' },
    { k: 'ef', zh: '执行功能', en: 'Executive function' }
  ];

  function erf(x) {
    var s = x < 0 ? -1 : 1;
    x = Math.abs(x);
    var t = 1 / (1 + 0.3275911 * x);
    var y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return s * y;
  }
  function phi(z) { return 0.5 * (1 + erf(z / Math.SQRT2)); }

  function scoreOne(key, raw, band) {
    var m = MEAS_MAP[key];
    if (!m || raw == null || !isFinite(raw)) { return null; }
    var nm = m.norm[band] || m.norm.b;
    var z = (raw - nm[0]) / nm[1] * m.dir;
    var ss = Math.max(40, Math.min(160, 100 + 15 * z));
    return { key: key, raw: raw, z: z, ss: ss, pr: Math.max(0.1, Math.min(99.9, phi(z) * 100)) };
  }
  function bandLabel(ss) {
    if (ss >= 130) { return { t: B('极高', 'Very high'), c: 'sca-b-hi' }; }
    if (ss >= 115) { return { t: B('优秀', 'High'), c: 'sca-b-hi' }; }
    if (ss >= 105) { return { t: B('中上', 'Above average'), c: 'sca-b-mid' }; }
    if (ss >= 95) { return { t: B('平均', 'Average'), c: 'sca-b-mid' }; }
    if (ss >= 85) { return { t: B('中下', 'Below average'), c: 'sca-b-mid' }; }
    if (ss >= 70) { return { t: B('偏低', 'Low'), c: 'sca-b-lo' }; }
    return { t: B('显著偏低', 'Very low'), c: 'sca-b-vlo' };
  }
  function mLabel(m) { return isEn() ? m.en : m.zh; }
  function mUnit(m) { return isEn() ? (m.unitEn || m.unit) : m.unit; }

  /* ============================================================
   * 2 · 分测验注册表与流程控制
   * ========================================================== */
  var TESTS = [
    { id: 'srt', zh: '简单反应时', en: 'Simple Reaction Time', run: runSRT, practice: 2, trials: 5, qtrials: 4,
      instrZh: '屏幕中央的方块由灰变绿时，立刻按空格键或点击方块。变绿前按下算抢跑，该试次会重来。',
      instrEn: 'The moment the block turns green, press SPACE or tap it. Responding before it turns green counts as a false start and the trial restarts.' },
    { id: 'crt', zh: '选择反应时', en: 'Choice Reaction Time', run: runCRT, practice: 3, trials: 12, qtrials: 8,
      instrZh: '中央出现箭头后，按对应方向键（← ↑ ↓ →）或点击对应按钮。要求又快又准，按错也会记录。',
      instrEn: 'When an arrow appears, press the matching arrow key or tap the matching button. Be fast and accurate — errors are recorded.' },
    { id: 'dsf', zh: '数字广度正背', en: 'Digit Span Forward', run: runDSF, practice: 1, trials: 0,
      instrZh: '数字会逐个呈现，结束后按<b>原顺序</b>输入。答对就加长一位，同一长度两次都错则结束。',
      instrEn: 'Digits appear one at a time. Type them back in the <b>same order</b>. Each success adds one digit; two failures at the same length end the subtest.' },
    { id: 'dsb', zh: '数字广度倒背', en: 'Digit Span Backward', run: runDSB, practice: 1, trials: 0,
      instrZh: '同样逐个呈现数字，但要按<b>倒序</b>输入。例如看到 3-8-1，应输入 1-8-3。',
      instrEn: 'Digits appear one at a time, but you must type them in <b>reverse order</b>. If you see 3-8-1, type 1-8-3.' },
    { id: 'sdmt', zh: '符号数字模态', en: 'Symbol Digit Modalities', run: runSDMT, practice: 6, trials: 45, qtrials: 30,
      instrZh: '顶部是符号—数字对照表。屏幕中央出现一个符号，尽快点击它对应的数字，限时内做对越多越好。',
      instrEn: 'The key at the top pairs each symbol with a digit. A symbol appears in the middle — tap its digit as fast as you can. Score as many correct as possible before time runs out.' },
    { id: 'stroop', zh: 'Stroop 干扰', en: 'Stroop Interference', run: runStroop, practice: 4, trials: 32, qtrials: 20,
      instrZh: '判断<b>字的颜色</b>，不是字的意思。例如蓝色写的「红」字，正确答案是蓝色。',
      instrEn: 'Report the <b>ink color</b>, not the word. If the word RED is printed in blue, the answer is blue.' },
    { id: 'nback', zh: '2-back 工作记忆', en: '2-back Working Memory', run: runNBack, practice: 8, trials: 24, qtrials: 18,
      instrZh: '字母逐个出现。若当前字母与<b>往前数第 2 个</b>相同，按空格或点「匹配」，不同则不要按。',
      instrEn: 'Letters appear one by one. If the current letter matches the one <b>two steps back</b>, press SPACE or tap MATCH; otherwise do nothing.' },
    { id: 'tmt', zh: '连线测试 TMT-A/B', en: 'Trail Making A/B', run: runTMT, practice: 1, trials: 0,
      instrZh: 'A 部分：按 1→2→3…顺序依次点击数字圆点。B 部分：数字与字母交替，1→A→2→B→3→C…点错会闪红。',
      instrEn: 'Part A: tap the numbered circles in order 1→2→3… Part B: alternate numbers and letters, 1→A→2→B→3→C… Wrong taps flash red.' }
  ];
  var TEST_MAP = {};
  TESTS.forEach(function (t) { TEST_MAP[t.id] = t; });

  var FLOW = { list: [], i: 0, raw: {}, running: false, quick: false, band: 'b', phase: 'idle', cleanup: null };

  function stage(html) { $('scaStage').innerHTML = html; }
  function setCleanup(fn) { FLOW.cleanup = fn; }
  function doCleanup() {
    Clock.clear();
    if (FLOW.cleanup) { try { FLOW.cleanup(); } catch (e) { /* ignore */ } FLOW.cleanup = null; }
  }
  function hdr(name, phase) {
    return '<div class="sca-head"><span class="nm">' + esc(name) + '</span>' +
      '<span class="ph">' + esc(phase) + '</span></div>' +
      '<div class="sca-track"><i id="scaBar"></i></div>';
  }
  function prog(cur, total) {
    var b = $('scaBar');
    if (b) { b.style.width = Math.max(0, Math.min(100, total ? cur / total * 100 : 0)) + '%'; }
  }
  function phaseName(mode) { return mode === 'practice' ? B('练习', 'Practice') : B('正式测试', 'Test'); }
  function trialCount(t) { return FLOW.quick && t.qtrials ? t.qtrials : t.trials; }

  function startFlow() {
    var pick = $('scaPick').value;
    FLOW.list = pick === 'all' ? TESTS.map(function (t) { return t.id; }) : [pick];
    FLOW.i = 0; FLOW.raw = {}; FLOW.running = true;
    FLOW.quick = $('scaLen').value === 'quick';
    FLOW.band = $('scaAge').value;
    SOUND = $('scaSound').value === '1';
    $('scaResult').innerHTML = '';
    $('scaStart').disabled = true;
    $('scaAbort').disabled = false;
    $('scaSkip').disabled = false;
    beep(660, 90);
    showInstruction();
  }
  function abortFlow() {
    doCleanup();
    FLOW.running = false;
    $('scaStart').disabled = false;
    $('scaAbort').disabled = true;
    $('scaSkip').disabled = true;
    stage('<div class="sca-idle"><b>' + B('已中止', 'Aborted') + '</b>' +
      B('本次成绩未保存。你可以调整设置后重新开始。', 'Nothing was saved. Adjust the settings and start again whenever you like.') + '</div>');
  }
  function nextTest() {
    FLOW.i++;
    if (FLOW.i >= FLOW.list.length) { finishFlow(); } else { showInstruction(); }
  }
  function showInstruction() {
    doCleanup();
    var t = TEST_MAP[FLOW.list[FLOW.i]];
    var n = trialCount(t);
    stage(hdr((isEn() ? t.en : t.zh), B('指导语', 'Instructions') + ' · ' + (FLOW.i + 1) + '/' + FLOW.list.length) +
      '<div class="sca-instr"><p>' + (isEn() ? t.instrEn : t.instrZh) + '</p><ul>' +
      '<li>' + B('练习试次：', 'Practice trials: ') + t.practice + B(' 次（不计分）', ' (not scored)') + '</li>' +
      '<li>' + (n ? B('正式试次：', 'Scored trials: ') + n : B('正式部分：按阶梯规则自动结束', 'Scored part: ends automatically by the staircase rule')) + '</li>' +
      '</ul></div>' +
      '<div class="sca-actions" style="margin-top:14px"><button class="btn primary" id="scaGo">' +
      B('开始练习', 'Start practice') + '</button><button class="btn" id="scaGoTest">' +
      B('跳过练习直接测试', 'Skip practice, go to test') + '</button></div>');
    prog(FLOW.i, FLOW.list.length);
    $('scaGo').addEventListener('click', function () { runStep(t, 'practice'); });
    $('scaGoTest').addEventListener('click', function () { runStep(t, 'test'); });
  }
  function runStep(t, mode) {
    doCleanup();
    if (mode === 'practice') {
      t.run('practice', t.practice, function () { practiceDone(t); });
    } else {
      t.run('test', trialCount(t), function (vals) {
        for (var k in vals) {
          if (Object.prototype.hasOwnProperty.call(vals, k)) { FLOW.raw[k] = vals[k]; }
        }
        doCleanup();
        nextTest();
      });
    }
  }
  function practiceDone(t) {
    doCleanup();
    stage(hdr((isEn() ? t.en : t.zh), B('练习结束', 'Practice done')) +
      '<div class="sca-instr"><p>' + B('练习结束，成绩不计入结果。准备好后进入正式测试。',
        'Practice finished and is not scored. Start the real test when you are ready.') + '</p></div>' +
      '<div class="sca-actions" style="margin-top:14px"><button class="btn primary" id="scaGo2">' +
      B('进入正式测试', 'Start the test') + '</button><button class="btn" id="scaGo3">' +
      B('再练一次', 'Practice again') + '</button></div>');
    $('scaGo2').addEventListener('click', function () { runStep(t, 'test'); });
    $('scaGo3').addEventListener('click', function () { runStep(t, 'practice'); });
  }

  /* ============================================================
   * 3 · 分测验实现
   * ========================================================== */

  // ---- 3.1 简单反应时 ----
  function runSRT(mode, n, done) {
    var res = [], i = 0, armed = false, t0 = 0, fs = 0, job = null, retryJob = null, live = true, phase = 'waiting';
    stage(hdr(B('简单反应时', 'Simple Reaction Time'), phaseName(mode)) +
      '<div class="sca-target" id="scaBox"><span id="scaTxt">' + B('准备…', 'Get ready…') + '</span></div>' +
      '<div class="sca-fb" id="scaFb"></div>' +
      '<p class="sca-hint">' + B('变绿立刻按空格 / 点击方块。', 'Press SPACE or tap the block the instant it turns green.') + '</p>');
    var box = $('scaBox');
    function onKey(e) {
      if (e.repeat) { return; }
      if (isControlTarget(e.target)) { return; }
      if (e.code === 'Space' || e.key === ' ') { e.preventDefault(); hit(); }
    }
    box.addEventListener('pointerdown', function (e) { e.preventDefault(); hit(); });
    document.addEventListener('keydown', onKey);
    setCleanup(function () { live = false; document.removeEventListener('keydown', onKey); if (retryJob) { Clock.cancel(retryJob); retryJob = null; } });
    arm();

    function arm() {
      if (!live) { return; }
      if (retryJob) { Clock.cancel(retryJob); retryJob = null; }
      phase = 'waiting';
      armed = false;
      box.className = 'sca-target';
      $('scaTxt').textContent = B('准备…', 'Get ready…');
      job = Clock.after(1100 + rndInt(2300), function (now) {
        if (!live) { return; }
        phase = 'go';
        armed = true; t0 = now;
        box.className = 'sca-target go';
        $('scaTxt').textContent = B('按！', 'GO!');
        beep(920, 55);
      });
    }
    function hit() {
      if (!live || phase === 'feedback') { return; }
      if (phase === 'waiting') {
        fs++;
        Clock.cancel(job);
        phase = 'feedback';
        box.className = 'sca-target bad';
        $('scaTxt').textContent = B('抢跑，重来', 'Too early — retry');
        beep(180, 140, 'square');
        retryJob = Clock.after(900, arm);
        return;
      }
      var rt = performance.now() - t0;
      phase = 'feedback';
      armed = false;
      res.push(rt);
      i++;
      prog(i, n);
      $('scaFb').className = 'sca-fb ok';
      $('scaFb').textContent = nf(rt, 0) + ' ms';
      if (i >= n) { finish(); return; }
      box.className = 'sca-target';
      $('scaTxt').textContent = nf(rt, 0) + ' ms';
      retryJob = Clock.after(700, arm);
    }
    function finish() {
      var v = res.slice().sort(function (x, y) { return x - y; });
      if (v.length >= 5) { v.pop(); }
      var mean = v.reduce(function (s, x) { return s + x; }, 0) / v.length;
      if (mode === 'practice') { done({}); } else { done({ srt: mean }); }
    }
  }

  // ---- 3.2 选择反应时 ----
  function runCRT(mode, n, done) {
    var ARROWS = ['←', '↑', '↓', '→'];
    var KEYMAP = { ArrowLeft: 0, ArrowUp: 1, ArrowDown: 2, ArrowRight: 3 };
    var i = 0, cur = -1, t0 = 0, rts = [], errs = 0, live = true, waiting = false;
    stage(hdr(B('选择反应时', 'Choice Reaction Time'), phaseName(mode)) +
      '<div class="sca-stim" id="scaStim">·</div>' +
      '<div class="sca-fb" id="scaFb"></div>' +
      '<div class="sca-keys">' + ARROWS.map(function (a, k) {
        return '<button class="sca-key" data-k="' + k + '">' + a + '</button>';
      }).join('') + '</div>' +
      '<p class="sca-hint">' + B('用方向键最快，手机点按钮。', 'Arrow keys are fastest; tap the buttons on a phone.') + '</p>');
    function onKey(e) {
      if (e.repeat) { return; }
      if (isControlTarget(e.target)) { return; }
      if (KEYMAP[e.code] !== undefined) { e.preventDefault(); answer(KEYMAP[e.code]); }
    }
    document.addEventListener('keydown', onKey);
    Array.prototype.forEach.call(document.querySelectorAll('.sca-key'), function (b) {
      b.addEventListener('click', function () { answer(parseInt(b.getAttribute('data-k'), 10)); });
    });
    setCleanup(function () { live = false; document.removeEventListener('keydown', onKey); });
    Clock.after(600, nextTrial);

    function nextTrial() {
      if (!live) { return; }
      cur = rndInt(4);
      $('scaStim').textContent = ARROWS[cur];
      t0 = performance.now();
      waiting = true;
    }
    function answer(k) {
      if (!live || !waiting) { return; }
      waiting = false;
      var rt = performance.now() - t0, ok = (k === cur);
      if (ok) { rts.push(rt); beep(760, 45); } else { errs++; beep(200, 110, 'square'); }
      $('scaFb').className = 'sca-fb ' + (ok ? 'ok' : 'no');
      $('scaFb').textContent = ok ? nf(rt, 0) + ' ms' : B('按错了', 'Wrong key');
      i++; prog(i, n);
      $('scaStim').textContent = '·';
      if (i >= n) {
        if (mode === 'practice') { done({}); return; }
        var v = rts.slice().sort(function (x, y) { return x - y; });
        if (v.length >= 6) { v.pop(); }
        var mean = v.length ? v.reduce(function (s, x) { return s + x; }, 0) / v.length : null;
        done(mean == null ? {} : { crt: mean });
        return;
      }
      Clock.after(500 + rndInt(600), nextTrial);
    }
  }

  // ---- 3.3 数字广度（正背 / 倒背共享阶梯引擎）----
  function spanEngine(mode, reverse, key, done) {
    var len = 3, seq = [], attempt = 0, wrongAtLen = 0, best = 0, live = true, phase = 'show';
    var maxLen = 9, showMs = 700, gapMs = 300;
    render();
    function render() {
      stage(hdr(reverse ? B('数字广度倒背', 'Digit Span Backward') : B('数字广度正背', 'Digit Span Forward'), phaseName(mode)) +
        '<div class="sca-stim" id="scaStim">·</div>' +
        '<input class="sca-in" id="scaIn" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" disabled>' +
        '<div class="sca-keys" style="margin-top:10px">' +
        '123456789 0'.replace(/\s/g, '').split('').map(function (d) {
          return '<button class="sca-key" data-d="' + d + '">' + d + '</button>';
        }).join('') +
        '<button class="sca-key wide" id="scaDel">' + B('删除', 'Delete') + '</button>' +
        '<button class="sca-key wide" id="scaOk">' + B('提交', 'Submit') + '</button>' +
        '</div>' +
        '<div class="sca-fb" id="scaFb"></div>' +
        '<p class="sca-hint" id="scaTip">' + B('记住数字，呈现结束后输入。', 'Memorise the digits, then type them after the sequence ends.') + '</p>');
      Array.prototype.forEach.call(document.querySelectorAll('[data-d]'), function (b) {
        b.addEventListener('click', function () {
          if (phase !== 'answer') { return; }
          var inp = $('scaIn');
          if (inp.value.length < 12) { inp.value += b.getAttribute('data-d'); }
        });
      });
      $('scaDel').addEventListener('click', function () {
        if (phase !== 'answer') { return; }
        $('scaIn').value = $('scaIn').value.slice(0, -1);
      });
      $('scaOk').addEventListener('click', check);
      function onKey(e) {
        if (phase !== 'answer') { return; }
        if (e.key === 'Enter') { e.preventDefault(); check(); }
      }
      document.addEventListener('keydown', onKey);
      setCleanup(function () { live = false; document.removeEventListener('keydown', onKey); });
      Clock.after(500, present);
    }
    function present() {
      if (!live) { return; }
      phase = 'show';
      $('scaIn').value = '';
      $('scaIn').disabled = true;
      $('scaFb').textContent = '';
      $('scaTip').textContent = B('注意看…', 'Watch closely…');
      seq = [];
      for (var i = 0; i < len; i++) {
        var d = rndInt(10);
        while (i > 0 && d === seq[i - 1]) { d = rndInt(10); }
        seq.push(d);
      }
      var idx = 0;
      function step() {
        if (!live) { return; }
        if (idx >= seq.length) {
          $('scaStim').textContent = '?';
          phase = 'answer';
          $('scaIn').disabled = false;
          try { $('scaIn').focus(); } catch (e) { /* ignore */ }
          $('scaTip').textContent = reverse
            ? B('按倒序输入后提交。', 'Type the digits in reverse order, then submit.')
            : B('按原顺序输入后提交。', 'Type the digits in the same order, then submit.');
          return;
        }
        $('scaStim').textContent = String(seq[idx]);
        beep(520, 45);
        Clock.after(showMs, function () {
          $('scaStim').textContent = '';
          idx++;
          Clock.after(gapMs, step);
        });
      }
      step();
    }
    function check() {
      if (!live || phase !== 'answer') { return; }
      var want = reverse ? seq.slice().reverse().join('') : seq.join('');
      var got = String($('scaIn').value).replace(/\D/g, '');
      var ok = (got === want);
      phase = 'wait';
      $('scaIn').disabled = true;
      $('scaFb').className = 'sca-fb ' + (ok ? 'ok' : 'no');
      $('scaFb').textContent = ok
        ? B('正确 · ', 'Correct · ') + want
        : B('答案是 ', 'Answer was ') + want;
      beep(ok ? 780 : 200, ok ? 70 : 130, ok ? 'sine' : 'square');
      if (mode === 'practice') { Clock.after(1100, function () { done({}); }); return; }
      attempt++;
      if (ok) {
        best = Math.max(best, len);
        wrongAtLen = 0;
        len++;
        if (len > maxLen) { return finishSpan(); }
        prog(best, maxLen);
        Clock.after(1200, present);
      } else {
        wrongAtLen++;
        if (wrongAtLen >= 2) { return finishSpan(); }
        Clock.after(1200, present);
      }
    }
    function finishSpan() {
      var o = {};
      o[key] = best;
      Clock.after(700, function () { done(o); });
    }
  }
  function runDSF(mode, n, done) { spanEngine(mode, false, 'dsf', done); }
  function runDSB(mode, n, done) { spanEngine(mode, true, 'dsb', done); }

  // ---- 3.4 符号数字模态（SDMT）----
  function runSDMT(mode, n, done) {
    var SYMS = ['◐', '◈', '▲', '✚', '■', '◆', '★', '✦', '●'];
    var order = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    var pairs = SYMS.map(function (s, i) { return { s: s, d: order[i] }; });
    var limit = mode === 'practice' ? 0 : (FLOW.quick ? 30 : 45);
    var target = mode === 'practice' ? n : 999;
    var correct = 0, wrong = 0, cur = null, live = true, t0 = 0, doneCount = 0, timerJob = null;
    stage(hdr(B('符号数字模态', 'Symbol Digit Modalities'), phaseName(mode)) +
      '<div class="sca-symtbl">' + pairs.map(function (p) {
        return '<div class="sca-symcell"><div class="s">' + p.s + '</div><div class="d">' + p.d + '</div></div>';
      }).join('') + '</div>' +
      '<div class="sca-stim" id="scaStim"><span class="sca-sym" id="scaSym" style="font-size:64px">·</span></div>' +
      '<div class="sca-keys">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (d) {
        return '<button class="sca-key" data-d="' + d + '">' + d + '</button>';
      }).join('') + '</div>' +
      '<div class="sca-fb" id="scaFb"></div>' +
      '<p class="sca-hint" id="scaTip">' + (limit ? B('限时 ', 'Time limit ') + limit + B(' 秒', 's') : B('练习模式不限时', 'No time limit in practice mode')) + '</p>');
    Array.prototype.forEach.call(document.querySelectorAll('[data-d]'), function (b) {
      b.addEventListener('click', function () { answer(parseInt(b.getAttribute('data-d'), 10)); });
    });
    function onKey(e) {
      if (e.repeat) { return; }
      if (isControlTarget(e.target)) { return; }
      var d = parseInt(e.key, 10);
      if (d >= 1 && d <= 9) { answer(d); }
    }
    document.addEventListener('keydown', onKey);
    setCleanup(function () { live = false; document.removeEventListener('keydown', onKey); });
    t0 = performance.now();
    nextSym();
    if (limit) { tickTimer(); }

    function tickTimer() {
      if (!live) { return; }
      var left = limit - (performance.now() - t0) / 1000;
      if (left <= 0) { return finish(); }
      $('scaTip').textContent = B('剩余 ', 'Time left ') + nf(left, 1) + B(' 秒 · 已答对 ', 's · correct ') + correct;
      prog(limit - left, limit);
      timerJob = Clock.after(100, tickTimer);
    }
    function nextSym() {
      if (!live) { return; }
      cur = pairs[rndInt(pairs.length)];
      $('scaSym').textContent = cur.s;
    }
    function answer(d) {
      if (!live || !cur) { return; }
      if (d === cur.d) {
        correct++;
        beep(820, 35);
        $('scaFb').className = 'sca-fb ok';
        $('scaFb').textContent = '✓';
      } else {
        wrong++;
        beep(200, 90, 'square');
        $('scaFb').className = 'sca-fb no';
        $('scaFb').textContent = '✗';
      }
      doneCount++;
      if (mode === 'practice') {
        prog(doneCount, target);
        if (doneCount >= target) { return finish(); }
      }
      nextSym();
    }
    function finish() {
      live = false;
      if (timerJob) { Clock.cancel(timerJob); }
      if (mode === 'practice') { done({}); return; }
      // 快速版按 45 秒等效换算，保证与常模同尺度
      var scaled = limit === 45 ? correct : correct * 45 / limit;
      done({ sdmt: scaled });
    }
  }

  // ---- 3.5 Stroop 干扰 ----
  function runStroop(mode, n, done) {
    var COLORS = [
      { zh: '红', en: 'RED', hex: '#EF4444' },
      { zh: '绿', en: 'GREEN', hex: '#10B981' },
      { zh: '蓝', en: 'BLUE', hex: '#3B82F6' },
      { zh: '黄', en: 'YELLOW', hex: '#F59E0B' }
    ];
    var trials = [], i = 0, t0 = 0, live = true, waiting = false;
    var half = Math.max(2, Math.floor(n / 2));
    for (var q = 0; q < half; q++) {
      var c = rndInt(4);
      trials.push({ word: c, ink: c, cong: true });
    }
    for (var q2 = 0; q2 < n - half; q2++) {
      var w = rndInt(4), ink = rndInt(4);
      while (ink === w) { ink = rndInt(4); }
      trials.push({ word: w, ink: ink, cong: false });
    }
    shuffle(trials);
    stage(hdr(B('Stroop 干扰', 'Stroop Interference'), phaseName(mode)) +
      '<div class="sca-stim" id="scaStim">·</div>' +
      '<div class="sca-fb" id="scaFb"></div>' +
      '<div class="sca-keys">' + COLORS.map(function (c, k) {
        return '<button class="sca-key" data-k="' + k + '" style="color:' + c.hex + '">' + (isEn() ? c.en : c.zh) + '</button>';
      }).join('') + '</div>' +
      '<p class="sca-hint">' + B('判断字的颜色，按 1/2/3/4 键也可作答。', 'Report the ink color. Keys 1/2/3/4 also work.') + '</p>');
    Array.prototype.forEach.call(document.querySelectorAll('[data-k]'), function (b) {
      b.addEventListener('click', function () { answer(parseInt(b.getAttribute('data-k'), 10)); });
    });
    function onKey(e) {
      if (e.repeat) { return; }
      if (isControlTarget(e.target)) { return; }
      var d = parseInt(e.key, 10);
      if (d >= 1 && d <= 4) { answer(d - 1); }
    }
    document.addEventListener('keydown', onKey);
    setCleanup(function () { live = false; document.removeEventListener('keydown', onKey); });
    Clock.after(600, show);

    function show() {
      if (!live) { return; }
      var t = trials[i];
      var el = $('scaStim');
      el.style.color = COLORS[t.ink].hex;
      el.textContent = isEn() ? COLORS[t.word].en : COLORS[t.word].zh;
      t0 = performance.now();
      waiting = true;
    }
    function answer(k) {
      if (!live || !waiting) { return; }
      waiting = false;
      var t = trials[i], rt = performance.now() - t0, ok = (k === t.ink);
      t.rt = rt; t.ok = ok;
      $('scaFb').className = 'sca-fb ' + (ok ? 'ok' : 'no');
      $('scaFb').textContent = ok ? nf(rt, 0) + ' ms' : B('错了', 'Wrong');
      beep(ok ? 760 : 200, ok ? 40 : 100, ok ? 'sine' : 'square');
      i++; prog(i, n);
      $('scaStim').textContent = '·';
      $('scaStim').style.color = '';
      if (i >= trials.length) { return finish(); }
      Clock.after(420, show);
    }
    function finish() {
      live = false;
      if (mode === 'practice') { done({}); return; }
      function meanOf(list) {
        var v = list.filter(function (t) { return t.ok && t.rt; }).map(function (t) { return t.rt; });
        return v.length ? v.reduce(function (s, x) { return s + x; }, 0) / v.length : null;
      }
      var mc = meanOf(trials.filter(function (t) { return t.cong; }));
      var mi = meanOf(trials.filter(function (t) { return !t.cong; }));
      if (mc == null || mi == null) { done({}); return; }
      done({ stroop: mi - mc });
    }
  }

  // ---- 3.6 2-back ----
  function runNBack(mode, n, done) {
    var POOL = ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T'];
    var N = 2, seq = [], i = -1, live = true, responded = false, hits = 0, fa = 0, miss = 0, cr = 0;
    var total = n + N;
    for (var k = 0; k < total; k++) {
      if (k >= N && rndInt(100) < 32) { seq.push(seq[k - N]); } else { seq.push(POOL[rndInt(POOL.length)]); }
    }
    stage(hdr(B('2-back 工作记忆', '2-back Working Memory'), phaseName(mode)) +
      '<div class="sca-stim" id="scaStim">·</div>' +
      '<div class="sca-fb" id="scaFb"></div>' +
      '<div class="sca-keys" style="grid-template-columns:1fr"><button class="sca-key wide" id="scaMatch" style="grid-column:span 1">' +
      B('匹配（空格）', 'MATCH (space)') + '</button></div>' +
      '<p class="sca-hint">' + B('与前 2 个相同才按。', 'Press only when the letter matches the one two steps back.') + '</p>');
    $('scaMatch').addEventListener('click', press);
    function onKey(e) {
      if (e.repeat) { return; }
      if (isControlTarget(e.target)) { return; }
      if (e.code === 'Space' || e.key === ' ') { e.preventDefault(); press(); }
    }
    document.addEventListener('keydown', onKey);
    setCleanup(function () { live = false; document.removeEventListener('keydown', onKey); });
    Clock.after(700, step);

    function isTarget(idx) { return idx >= N && seq[idx] === seq[idx - N]; }
    function press() {
      if (!live || i < 0 || i < N || responded) { return; }
      responded = true;
      if (isTarget(i)) {
        hits++;
        $('scaFb').className = 'sca-fb ok';
        $('scaFb').textContent = B('命中', 'Hit');
        beep(800, 50);
      } else {
        fa++;
        $('scaFb').className = 'sca-fb no';
        $('scaFb').textContent = B('误报', 'False alarm');
        beep(200, 90, 'square');
      }
    }
    function step() {
      if (!live) { return; }
      if (i >= N && !responded) {
        if (isTarget(i)) {
          miss++;
          if (mode === 'practice') { $('scaFb').className = 'sca-fb no'; $('scaFb').textContent = B('漏报', 'Miss'); }
        } else { cr++; }
      }
      i++;
      if (i >= seq.length) { return finish(); }
      responded = false;
      $('scaStim').textContent = seq[i];
      prog(i + 1, seq.length);
      Clock.after(600, function () {
        if (!live) { return; }
        $('scaStim').textContent = '';
        Clock.after(mode === 'practice' ? 1600 : 1300, step);
      });
    }
    function finish() {
      live = false;
      if (mode === 'practice') { done({}); return; }
      var scored = hits + miss + fa + cr;
      var acc = scored ? (hits + cr) / scored * 100 : null;
      done(acc == null ? {} : { nback: acc });
    }
  }

  // ---- 3.7 连线测试 TMT-A/B ----
  function runTMT(mode, n, done) {
    var results = {};
    var live = true;
    startPart(mode === 'practice' ? 'P' : 'A');

    function labelsFor(part) {
      if (part === 'P') { return ['1', '2', '3', '4', '5', '6']; }
      if (part === 'A') {
        var out = [];
        for (var i = 1; i <= 15; i++) { out.push(String(i)); }
        return out;
      }
      var L = 'ABCDEFG'.split(''), o = [];
      for (var k = 0; k < 8; k++) {
        o.push(String(k + 1));
        if (L[k]) { o.push(L[k]); }
      }
      return o; // 1 A 2 B ... 8
    }
    function layout(count, seed) {
      var rng = mulberry32(seed), pts = [], guard = 0;
      while (pts.length < count && guard < 8000) {
        guard++;
        var x = 8 + rng() * 84, y = 10 + rng() * 80, ok = true;
        for (var i = 0; i < pts.length; i++) {
          var dx = pts[i][0] - x, dy = (pts[i][1] - y) * 0.62;
          if (dx * dx + dy * dy < 190) { ok = false; break; }
        }
        if (ok) { pts.push([x, y]); }
      }
      while (pts.length < count) { pts.push([10 + (pts.length * 11) % 80, 12 + (pts.length * 17) % 76]); }
      return pts;
    }
    function startPart(part) {
      if (!live) { return; }
      var labels = labelsFor(part);
      var pts = layout(labels.length, part === 'A' ? 20240117 : (part === 'B' ? 776601 : 4242));
      var seq = labels.slice();
      var idx = 0, errs = 0, t0 = 0, started = false;
      var partName = part === 'B' ? B('B 部分（数字字母交替）', 'Part B (numbers and letters)')
        : (part === 'A' ? B('A 部分（纯数字）', 'Part A (numbers only)') : B('练习（6 个点）', 'Practice (6 dots)'));
      stage(hdr(B('连线测试 TMT', 'Trail Making Test') + ' · ' + partName, phaseName(mode)) +
        '<div class="sca-tmt" id="scaTmt"></div>' +
        '<div class="sca-fb" id="scaFb">' + B('点击 1 开始计时', 'Tap 1 to start the clock') + '</div>' +
        '<p class="sca-hint" id="scaTip">' + (part === 'B'
          ? B('顺序：1 → A → 2 → B → 3 → C …', 'Order: 1 → A → 2 → B → 3 → C …')
          : B('顺序：1 → 2 → 3 …', 'Order: 1 → 2 → 3 …')) + '</p>');
      var box = $('scaTmt');
      var nodes = [];
      seq.forEach(function (lab, i2) {
        var b = document.createElement('button');
        b.className = 'sca-node';
        b.textContent = lab;
        b.style.left = pts[i2][0] + '%';
        b.style.top = pts[i2][1] + '%';
        b.addEventListener('click', function () { tap(i2, b); });
        box.appendChild(b);
        nodes.push(b);
      });
      setCleanup(function () { live = false; });

      function tap(i2, btn) {
        if (!live) { return; }
        if (i2 !== idx) {
          errs++;
          btn.classList.add('err');
          beep(190, 100, 'square');
          Clock.after(280, function () { btn.classList.remove('err'); });
          $('scaFb').className = 'sca-fb no';
          $('scaFb').textContent = B('顺序错，下一个是 ', 'Wrong order — next is ') + seq[idx];
          return;
        }
        if (!started) { started = true; t0 = performance.now(); }
        btn.classList.add('done');
        btn.disabled = true;
        beep(660 + idx * 18, 40);
        idx++;
        prog(idx, seq.length);
        $('scaFb').className = 'sca-fb ok';
        $('scaFb').textContent = idx >= seq.length
          ? B('完成', 'Done')
          : B('下一个：', 'Next: ') + seq[idx];
        if (idx >= seq.length) {
          var sec = (performance.now() - t0) / 1000;
          if (mode === 'practice') { Clock.after(600, function () { done({}); }); return; }
          if (part === 'A') {
            results.tmta = sec;
            Clock.after(900, function () { startPart('B'); });
          } else {
            results.tmtb = sec;
            Clock.after(600, function () { done(results); });
          }
        }
      }
    }
  }

  /* ============================================================
   * 4 · 结果计算与呈现
   * ========================================================== */
  function computeResult(raw, band) {
    var scored = [], byDom = {};
    DOMAINS.forEach(function (d) { byDom[d.k] = []; });
    MEASURES.forEach(function (m) {
      if (raw[m.k] == null) { return; }
      var s = scoreOne(m.k, raw[m.k], band);
      if (!s) { return; }
      scored.push(s);
      byDom[m.dom].push(s.ss);
    });
    var dom = {};
    DOMAINS.forEach(function (d) {
      var a = byDom[d.k];
      dom[d.k] = a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : null;
    });
    var comp = scored.length ? scored.reduce(function (s, x) { return s + x.ss; }, 0) / scored.length : null;
    return { scored: scored, dom: dom, comp: comp, band: band, raw: raw };
  }

  function finishFlow() {
    doCleanup();
    FLOW.running = false;
    $('scaStart').disabled = false;
    $('scaAbort').disabled = true;
    $('scaSkip').disabled = true;
    var R = computeResult(FLOW.raw, FLOW.band);
    if (!R.scored.length) {
      stage('<div class="sca-idle"><b>' + B('没有有效成绩', 'No valid scores') + '</b>' +
        B('所有分测验都被跳过了。', 'Every subtest was skipped.') + '</div>');
      return;
    }
    saveHistory(R);
    stage('<div class="sca-idle"><b>' + B('测评完成', 'Assessment complete') + '</b>' +
      B('结果已生成，见下方报告；成绩已存入本地历史。', 'Your report is below and the run has been saved to local history.') + '</div>');
    renderReport(R);
    renderHistory();
    beep(880, 120);
    try { $('scaResult').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { /* ignore */ }
  }

  var LAST = null;
  function renderReport(R) {
    LAST = R;
    // RL-K23 + 复合分布复核：只有 1 项时可使用该指标自身的常模百分位；
    // 多项均值没有经验证的组合常模，只作为「非标准化汇总」展示，不换算综合百分位或等级。
    var isSingle = R.scored.length === 1;
    var compPr = isSingle ? phi((R.comp - 100) / 15) * 100 : null;
    var compBand = isSingle ? bandLabel(R.comp) : null;
    var coveredDims = DOMAINS.filter(function (d) { return R.dom[d.k] != null; }).length;
    var h = '<div class="sca-sec"><h3>🧾 评估报告</h3>' +
      '<div class="sca-grid2" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr))">' +
      (isSingle
        ? '<div class="sca-metric"><div class="v">' + nf(R.comp, 0) + '</div><div class="l">' + B('单项标准分', 'Single-test score') + '</div></div>' +
          '<div class="sca-metric"><div class="v">' + nf(compPr, 0) + '%</div><div class="l">' + B('单项百分位', 'Single-test percentile') + '</div></div>' +
          '<div class="sca-metric"><div class="v">' + esc(compBand.t) + '</div><div class="l">' + B('单项水平', 'Single-test level') + '</div></div>'
        : '<div class="sca-metric"><div class="v">' + nf(R.comp, 0) + '</div><div class="l">' + B('非标准化汇总', 'Unstandardized mean') + '</div></div>' +
          '<div class="sca-metric"><div class="v">' + R.scored.length + ' / ' + MEASURES.length + '</div><div class="l">' + B('覆盖指标数', 'Measures covered') + '</div></div>' +
          '<div class="sca-metric"><div class="v">' + coveredDims + ' / ' + DOMAINS.length + '</div><div class="l">' + B('覆盖维度数', 'Domains covered') + '</div></div>') +
      '<div class="sca-metric"><div class="v">' + R.scored.length + '</div><div class="l">' + B('有效指标数', 'Valid measures') + '</div></div>' +
      '</div>' +
      (isSingle ? '' : '<p class="sca-note" style="margin-top:10px">' + B('汇总分仅为已测指标标准分的算术平均，不是经组合常模校准的复合分数，因此不显示综合百分位或等级；不同指标组合之间不可直接比较。', 'The summary is only the arithmetic mean of available standard scores, not a composite calibrated against a combined norm, so no composite percentile or level is shown. Runs with different measure sets are not directly comparable.') + '</p>');

    h += '<div class="sca-grid2" style="margin-top:14px">' +
      '<div><canvas class="sca-cvs" id="scaRadar" width="520" height="420"></canvas></div>' +
      '<div><canvas class="sca-cvs" id="scaBars" width="520" height="420"></canvas></div>' +
      '</div>';

    h += '<div class="sca-scroll"><table class="sca-tbl"><thead><tr>' +
      '<th>' + B('分测验指标', 'Measure') + '</th><th>' + B('原始分', 'Raw') + '</th>' +
      '<th>' + B('标准分', 'Std score') + '</th><th>' + B('百分位', 'Percentile') + '</th>' +
      '<th>' + B('水平', 'Level') + '</th><th>' + B('维度', 'Domain') + '</th></tr></thead><tbody>';
    R.scored.forEach(function (s) {
      var m = MEAS_MAP[s.key], bl = bandLabel(s.ss);
      var dm = DOMAINS.filter(function (d) { return d.k === m.dom; })[0];
      h += '<tr><td class="k">' + esc(mLabel(m)) + '</td>' +
        '<td>' + nf(s.raw, m.unit === 'ms' || m.unit === '%' ? 0 : 1) + ' ' + esc(mUnit(m)) + '</td>' +
        '<td class="' + bl.c + '">' + nf(s.ss, 0) + '</td>' +
        '<td>' + nf(s.pr, 1) + '%</td>' +
        '<td class="' + bl.c + '">' + esc(bl.t) + '</td>' +
        '<td>' + esc(isEn() ? dm.en : dm.zh) + '</td></tr>';
    });
    h += '</tbody></table></div>';

    // 强弱项解读（RL-K23：指标数 <3 不展示，避免同一项被同时列为强弱项）
    var sorted = R.scored.slice().sort(function (a, b) { return b.ss - a.ss; });
    var swNote = '';
    if (R.scored.length >= 3) {
      var strong = sorted.slice(0, 2);
      var strongKeys = {}; strong.forEach(function (s) { strongKeys[s.key] = 1; });
      var weak = sorted.slice().reverse().filter(function (s) { return !strongKeys[s.key]; }).slice(0, 2);
      swNote = '<b>' + B('强项：', 'Strengths: ') + '</b>' +
        strong.map(function (s) {
          return esc(mLabel(MEAS_MAP[s.key])) + '（' + B('标准分 ', 'SS ') + nf(s.ss, 0) + B('，超过 ', ', ahead of ') + nf(s.pr, 0) + B('% 同龄人）', '% of peers)');
        }).join('　') + (weak.length ? '<br><b>' + B('相对弱项：', 'Relative weaknesses: ') + '</b>' +
        weak.map(function (s) {
          return esc(mLabel(MEAS_MAP[s.key])) + '（' + B('标准分 ', 'SS ') + nf(s.ss, 0) + '）';
        }).join('　') : '') + '<br>';
    }
    h += '<div class="sca-note">' + swNote + interpretation(R) + '</div>';

    h += '<div class="sca-actions" style="margin-top:12px">' +
      '<button class="btn primary" id="scaCard">' + B('导出结果卡片 PNG', 'Export result card PNG') + '</button>' +
      '<button class="btn" id="scaJson">' + B('导出本次 JSON', 'Export this run as JSON') + '</button>' +
      '</div></div>';

    $('scaResult').innerHTML = h;
    drawRadar($('scaRadar'), R);
    drawBars($('scaBars'), R);
    $('scaCard').addEventListener('click', function () { exportCard(R); });
    $('scaJson').addEventListener('click', function () {
      download(JSON.stringify({ at: new Date().toISOString(), ageBand: R.band, raw: R.raw, summaryMeanOfAvailableStandardScores: +nf(R.comp, 1), summaryType: 'non-standardized arithmetic mean; not a normative composite', measures: R.scored.map(function (s) { return s.key; }), domains: R.dom }, null, 2),
        'scope-cognitive-run.json', 'application/json');
    });
  }

  function interpretation(R) {
    var d = R.dom, parts = [];
    var covered = DOMAINS.filter(function (x) { return d[x.k] != null; });
    var missing = DOMAINS.filter(function (x) { return d[x.k] == null; });
    function nm(k) { var x = DOMAINS.filter(function (y) { return y.k === k; })[0]; return isEn() ? x.en : x.zh; }
    if (missing.length) {
      parts.push(B('本次仅覆盖 ' + covered.length + '/4 个维度（' + missing.map(function (x) { return nm(x.k); }).join('、') + '未测），不能比较未测维度，也不能判断整体是否均衡。',
        'Only ' + covered.length + '/4 domains were measured this run (' + missing.map(function (x) { return nm(x.k); }).join(', ') + ' not tested), so untested domains cannot be compared and overall balance cannot be judged.'));
    }
    function gap(a, b) { return d[a] != null && d[b] != null ? Math.round(d[a] - d[b]) : null; }
    var psWm = gap('ps', 'wm');
    if (psWm != null && Math.abs(psWm) > 12) {
      parts.push(B('本次加工速度标准分比工作记忆' + (psWm > 0 ? '高 ' : '低 ') + Math.abs(psWm) + ' 分；这只是本次两项测量结果的差异，不推断能力类型、成因或训练效果。',
        'The processing-speed standard score is ' + Math.abs(psWm) + ' points ' + (psWm > 0 ? 'higher' : 'lower') + ' than working memory in this run; this is only a difference between two measurements, not an ability type, cause or training effect.'));
    }
    var attnEf = gap('attn', 'ef');
    if (attnEf != null && attnEf > 15) {
      parts.push(B('本次基础反应指标比执行功能高 ' + attnEf + ' 分；两者任务要求不同，分数差不能说明「冲动」或抢答成因，也不能据此预测错误来源。',
        'The basic reaction measure is ' + attnEf + ' points above executive function in this run; the tasks differ, so this gap does not establish an impulsive style, a cause of errors or a prediction.'));
    }
    if (d.ef != null) {
      parts.push(B('执行功能标准分为 ' + Math.round(d.ef) + '；该值由本次分测验原始分按年龄参考分布换算，受设备、输入方式、疲劳与练习影响。',
        'The executive-function standard score is ' + Math.round(d.ef) + '; it comes from this run\'s raw score and age reference distribution and is affected by device, input method, fatigue and practice.'));
    }
    if (!parts.length) {
      if (covered.length === DOMAINS.length) {
        parts.push(B('本次四个维度标准分接近，只描述这次测量结果，不作能力等级或个体类型判断。固定设备与时段重复测量，才适合观察个人前后变化。',
          'The four domain scores are close in this run. This describes only this measurement, not an ability level or person type. Repeat on the same device and time of day to observe personal change.'));
      } else {
        parts.push(B('本次仅覆盖 ' + covered.length + '/4 个维度，未测维度不能参与比较，也不判断整体均衡；请在相同设置下补测后再作纵向对比。',
          'Only ' + covered.length + '/4 domains were measured. Untested domains cannot be compared and overall balance is not judged; retest under the same settings before longitudinal comparison.'));
      }
    }
    return parts.join(' ');
  }

  /* ---- canvas：四维雷达图 ---- */
  function cssVar(name, fb) {
    try {
      var v = getComputedStyle(document.documentElement).getPropertyValue(name);
      return (v && v.trim()) || fb;
    } catch (e) { return fb; }
  }
  function drawRadar(cv, R) {
    if (!cv) { return; }
    var ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
    var cx = W / 2, cy = H / 2 + 6, rMax = Math.min(W, H) * 0.34;
    var line = cssVar('--border', '#E5E7EB'), txt = cssVar('--text-secondary', '#6B7280');
    var prim = cssVar('--primary', '#FF6B35'), sec = cssVar('--secondary', '#7C3AED');
    ctx.clearRect(0, 0, W, H);
    ctx.font = '600 13px -apple-system,system-ui,sans-serif';
    ctx.fillStyle = cssVar('--text-primary', '#1F2937');
    ctx.textAlign = 'center';
    ctx.fillText(B('四维能力雷达（标准分 55–145）', 'Domain radar (standard score 55-145)'), cx, 20);

    var n = DOMAINS.length;
    function pt(i, val) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      var r = rMax * Math.max(0, Math.min(1, (val - 55) / 90));
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    }
    // 网格
    [55, 70, 85, 100, 115, 130, 145].forEach(function (v) {
      ctx.beginPath();
      for (var i = 0; i < n; i++) {
        var p = pt(i, v);
        if (i === 0) { ctx.moveTo(p[0], p[1]); } else { ctx.lineTo(p[0], p[1]); }
      }
      ctx.closePath();
      ctx.strokeStyle = v === 100 ? txt : line;
      ctx.lineWidth = v === 100 ? 1.4 : 1;
      ctx.setLineDash(v === 100 ? [4, 3] : []);
      ctx.stroke();
      ctx.setLineDash([]);
    });
    ctx.strokeStyle = line;
    for (var i = 0; i < n; i++) {
      var p = pt(i, 145);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p[0], p[1]); ctx.stroke();
    }
    // 数据面：缺失轴不补默认分值；整圈齐全才闭合填充，否则只连相邻已测点
    var pts = DOMAINS.map(function (d, i2) { return R.dom[d.k] == null ? null : pt(i2, R.dom[d.k]); });
    var allSeen = pts.every(function (p) { return !!p; });
    if (allSeen) {
      ctx.beginPath();
      pts.forEach(function (p, i3) { if (i3 === 0) { ctx.moveTo(p[0], p[1]); } else { ctx.lineTo(p[0], p[1]); } });
      ctx.closePath();
      ctx.fillStyle = 'rgba(124,58,237,.20)';
      ctx.fill();
      ctx.strokeStyle = sec; ctx.lineWidth = 2; ctx.stroke();
    } else {
      ctx.strokeStyle = sec; ctx.lineWidth = 2;
      for (var i6 = 0; i6 < n; i6++) {
        var a1 = pts[i6], a2 = pts[(i6 + 1) % n];
        if (a1 && a2) { ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.stroke(); }
      }
    }
    DOMAINS.forEach(function (d, i4) {
      if (!pts[i4]) { return; }
      ctx.beginPath();
      ctx.arc(pts[i4][0], pts[i4][1], 4, 0, Math.PI * 2);
      ctx.fillStyle = prim; ctx.fill();
    });
    // 轴标签
    ctx.font = '600 12px -apple-system,system-ui,sans-serif';
    ctx.fillStyle = txt;
    DOMAINS.forEach(function (d, i5) {
      var a = -Math.PI / 2 + i5 * 2 * Math.PI / n;
      var lx = cx + Math.cos(a) * (rMax + 30), ly = cy + Math.sin(a) * (rMax + 26);
      ctx.textAlign = Math.abs(Math.cos(a)) < 0.3 ? 'center' : (Math.cos(a) > 0 ? 'left' : 'right');
      ctx.fillText((isEn() ? d.en : d.zh), lx, ly);
      ctx.fillStyle = prim;
      ctx.fillText(R.dom[d.k] == null ? '—' : nf(R.dom[d.k], 0), lx, ly + 15);
      ctx.fillStyle = txt;
    });
  }

  /* ---- canvas：分测验标准分柱状 ---- */
  function drawBars(cv, R) {
    if (!cv) { return; }
    var ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
    var line = cssVar('--border', '#E5E7EB'), txt = cssVar('--text-secondary', '#6B7280');
    var prim = cssVar('--primary', '#FF6B35');
    ctx.clearRect(0, 0, W, H);
    ctx.font = '600 13px -apple-system,system-ui,sans-serif';
    ctx.fillStyle = cssVar('--text-primary', '#1F2937');
    ctx.textAlign = 'center';
    ctx.fillText(B('各分测验标准分（100 为同龄平均）', 'Standard score by measure (100 = peer mean)'), W / 2, 20);
    var padL = 108, padR = 24, padT = 36, padB = 26;
    var rows = R.scored.length;
    var bh = (H - padT - padB) / Math.max(1, rows);
    function x(ss) { return padL + (W - padL - padR) * Math.max(0, Math.min(1, (ss - 55) / 90)); }
    // 参考线
    [70, 85, 100, 115, 130].forEach(function (v) {
      ctx.beginPath();
      ctx.moveTo(x(v), padT - 6); ctx.lineTo(x(v), H - padB);
      ctx.strokeStyle = v === 100 ? txt : line;
      ctx.setLineDash(v === 100 ? [] : [3, 3]);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = txt;
      ctx.font = '10px -apple-system,system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(v), x(v), H - padB + 14);
    });
    R.scored.forEach(function (s, i) {
      var m = MEAS_MAP[s.key];
      var y = padT + i * bh + bh * 0.18, hh = bh * 0.62;
      var x0 = x(100), x1 = x(s.ss);
      ctx.fillStyle = s.ss >= 100 ? 'rgba(16,185,129,.65)' : 'rgba(239,68,68,.55)';
      ctx.fillRect(Math.min(x0, x1), y, Math.max(2, Math.abs(x1 - x0)), hh);
      ctx.fillStyle = txt;
      ctx.font = '11px -apple-system,system-ui,sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(mLabel(m).slice(0, 12), padL - 8, y + hh * 0.75);
      ctx.fillStyle = prim;
      ctx.textAlign = 'left';
      ctx.fillText(nf(s.ss, 0), Math.max(x0, x1) + 5, y + hh * 0.75);
    });
  }

  /* ---- 结果卡片 PNG ---- */
  function exportCard(R) {
    var W = 960, H = 620;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#FF6B35'); g.addColorStop(1, '#7C3AED');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.fillRect(28, 28, W - 56, H - 56);
    ctx.fillStyle = '#1F2937';
    ctx.font = 'bold 30px -apple-system,system-ui,sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(B('SCOPE 综合认知评估结果', 'SCOPE Cognitive Assessment'), 56, 86);
    ctx.font = '15px -apple-system,system-ui,sans-serif';
    ctx.fillStyle = '#6B7280';
    ctx.fillText(new Date().toLocaleString() + '　' + B('年龄段 ', 'Age band ') + bandText(R.band), 56, 116);

    var single = R.scored.length === 1;
    var coveredDims = DOMAINS.filter(function (d) { return R.dom[d.k] != null; }).length;
    ctx.font = 'bold 92px -apple-system,system-ui,sans-serif';
    ctx.fillStyle = '#FF6B35';
    ctx.fillText(single ? nf(R.comp, 0) : R.scored.length + '/' + MEASURES.length, 56, 224);
    ctx.font = 'bold 20px -apple-system,system-ui,sans-serif';
    ctx.fillStyle = '#1F2937';
    ctx.fillText(single ? B('单项标准分', 'Single-test score') : B('已测指标（非标准化汇总）', 'Measures covered (unstandardized mean)'), 56, 258);
    ctx.font = '16px -apple-system,system-ui,sans-serif';
    ctx.fillStyle = '#6B7280';
    ctx.fillText(single
      ? B('超过 ', 'Ahead of ') + nf(phi((R.comp - 100) / 15) * 100, 0) + B('% 的同龄人', '% of peers')
      : B('覆盖 ' + coveredDims + '/4 个维度；不显示综合百分位或等级', coveredDims + '/4 domains; no composite percentile or level'), 56, 286);

    var y = 330;
    DOMAINS.forEach(function (d) {
      var v = R.dom[d.k];
      ctx.fillStyle = '#1F2937';
      ctx.font = 'bold 16px -apple-system,system-ui,sans-serif';
      ctx.fillText((isEn() ? d.en : d.zh), 56, y + 14);
      ctx.fillStyle = '#E5E7EB';
      ctx.fillRect(240, y, 600, 18);
      if (v != null) {
        var w = 600 * Math.max(0, Math.min(1, (v - 55) / 90));
        ctx.fillStyle = v >= 100 ? '#10B981' : '#F59E0B';
        ctx.fillRect(240, y, w, 18);
        ctx.fillStyle = '#1F2937';
        ctx.font = 'bold 14px -apple-system,system-ui,sans-serif';
        ctx.fillText(nf(v, 0), 240 + Math.min(560, w) + 8, y + 14);
      }
      y += 46;
    });
    ctx.fillStyle = '#9CA3AF';
    ctx.font = '13px -apple-system,system-ui,sans-serif';
    ctx.fillText(B('娱乐与自测参考，非临床诊断 · chenguangwu.github.io/tools/cognition/',
      'For self-tracking and entertainment, not a clinical diagnosis - chenguangwu.github.io/tools/cognition/'), 56, H - 56);
    try {
      cv.toBlob(function (blob) {
        if (blob) { download(blob, 'scope-cognitive-result.png', 'image/png'); }
        else { __scaExportFail(B('导出失败：浏览器未能生成 PNG（画布可能为空或被污染）', 'Export failed: the browser could not produce a PNG (the canvas may be empty or tainted).')); }
      }, 'image/png');
    } catch (e) {
      __scaExportFail(B('导出失败：', 'Export failed: ') + ((e && (e.name || e.message)) || B('未知错误', 'unknown error')));
    }
  }

  function __scaExportFail(msg) {
    var box = $('scaResult');
    if (box) {
      var p = document.createElement('p');
      p.className = 'export-error';
      p.style.color = '#dc2626';
      p.textContent = '⚠ ' + msg;
      box.appendChild(p);
    }
    if (window.ToolBox && ToolBox.showToast) ToolBox.showToast(msg, 'error');
  }

  function bandText(b) {
    return { a: B('18–29 岁', '18-29'), b: B('30–49 岁', '30-49'), c: B('50–69 岁', '50-69'), d: B('70 岁及以上', '70+') }[b] || b;
  }
  function download(data, name, mime) {
    var blob = (data instanceof Blob) ? data : new Blob([data], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 400);
  }

  /* ============================================================
   * 5 · 本地历史与趋势
   * ========================================================== */
  var LS_KEY = 'toolbox_scope_cognitive_v1';
  function loadHistory() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      var a = raw ? JSON.parse(raw) : [];
      return Object.prototype.toString.call(a) === '[object Array]' ? a : [];
    } catch (e) { return []; }
  }
  function saveHistory(R) {
    try {
      var list = loadHistory();
      list.push({
        t: Date.now(), band: R.band, comp: +nf(R.comp, 1), keys: R.scored.map(function (s) { return s.key; }).join('|'), n: R.scored.length,
        dims: DOMAINS.filter(function (d) { return R.dom[d.k] != null; }).length,
        dom: {
          attn: R.dom.attn == null ? null : +nf(R.dom.attn, 1),
          wm: R.dom.wm == null ? null : +nf(R.dom.wm, 1),
          ps: R.dom.ps == null ? null : +nf(R.dom.ps, 1),
          ef: R.dom.ef == null ? null : +nf(R.dom.ef, 1)
        },
        raw: R.raw
      });
      while (list.length > 20) { list.shift(); }
      localStorage.setItem(LS_KEY, JSON.stringify(list));
    } catch (e) { /* 隐私模式下写入失败，忽略 */ }
  }
  function renderHistory() {
    var list = loadHistory();
    var box = $('scaHist');
    if (!list.length) {
      box.innerHTML = '<div class="sca-note">' + B('还没有历史记录。完成一次完整评估后，这里会出现趋势图与明细。',
        'No history yet. Finish a full assessment and the trend chart and table will appear here.') + '</div>';
      return;
    }
    var lastKeys = (list[list.length - 1] || {}).keys;
    var h = '<p class="sca-note">' + B('汇总列是已测指标标准分的算术平均，不是经组合常模校准的复合分；只有指标组合相同的记录才画入趋势图。', 'The summary column is an unstandardized arithmetic mean, not a normed composite. Only runs with the same measure set are plotted in the trend.') + '</p>';
    h += '<canvas class="sca-cvs" id="scaTrend" width="900" height="300"></canvas>';
    h += '<div class="sca-scroll"><table class="sca-tbl"><thead><tr><th>#</th><th>' + B('时间', 'Time') + '</th>' +
      '<th>' + B('年龄段', 'Age band') + '</th><th>' + B('汇总（非标准化）', 'Mean (unstandardized)') + '</th><th>' + B('指标/维度', 'Measures/Domains') + '</th>' +
      DOMAINS.map(function (d) { return '<th>' + esc(isEn() ? d.en : d.zh) + '</th>'; }).join('') +
      '</tr></thead><tbody>';
    list.slice().reverse().forEach(function (r, i) {
      h += '<tr><td>' + (list.length - i) + '</td><td>' + new Date(r.t).toLocaleString() + '</td>' +
        '<td>' + esc(bandText(r.band)) + '</td><td>' + nf(r.comp, 0) + '</td><td>' + (r.n || '—') + ' / ' + (r.dims || '—') + '</td>' +
        DOMAINS.map(function (d) { return '<td>' + (r.dom && r.dom[d.k] != null ? nf(r.dom[d.k], 0) : '—') + '</td>'; }).join('') +
        '</tr>';
    });
    h += '</tbody></table></div>';
    box.innerHTML = h;
    drawTrend($('scaTrend'), list);
  }
  function drawTrend(cv, list) {
    if (!cv) { return; }
    var refKeys = (list[list.length - 1] || {}).keys;
    if (refKeys) { list = list.filter(function (r) { return r.keys === refKeys; }); }
    if (!list.length) { return; }
    var ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
    var line = cssVar('--border', '#E5E7EB'), txt = cssVar('--text-secondary', '#6B7280');
    ctx.clearRect(0, 0, W, H);
    var padL = 44, padR = 16, padT = 30, padB = 30;
    ctx.font = '600 13px -apple-system,system-ui,sans-serif';
    ctx.fillStyle = cssVar('--text-primary', '#1F2937');
    ctx.textAlign = 'left';
    ctx.fillText(B('非标准化汇总与四维趋势（仅同一指标组合）', 'Unstandardized mean and domain trend (same measure set only)'), padL, 18);
    function X(i) { return padL + (W - padL - padR) * (list.length <= 1 ? 0.5 : i / (list.length - 1)); }
    function Y(v) { return H - padB - (H - padT - padB) * Math.max(0, Math.min(1, (v - 55) / 90)); }
    [70, 85, 100, 115, 130].forEach(function (v) {
      ctx.beginPath(); ctx.moveTo(padL, Y(v)); ctx.lineTo(W - padR, Y(v));
      ctx.strokeStyle = v === 100 ? txt : line;
      ctx.setLineDash(v === 100 ? [] : [3, 3]);
      ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = txt; ctx.font = '10px -apple-system,system-ui,sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(String(v), padL - 6, Y(v) + 3);
    });
    var COLS = { attn: '#3B82F6', wm: '#7C3AED', ps: '#00C9A7', ef: '#F59E0B' };
    DOMAINS.forEach(function (d) {
      ctx.beginPath();
      var started = false;
      list.forEach(function (r, i) {
        var v = r.dom ? r.dom[d.k] : null;
        if (v == null) { return; }
        if (!started) { ctx.moveTo(X(i), Y(v)); started = true; } else { ctx.lineTo(X(i), Y(v)); }
      });
      ctx.strokeStyle = COLS[d.k]; ctx.lineWidth = 1.6; ctx.stroke();
    });
    ctx.beginPath();
    list.forEach(function (r, i) {
      if (i === 0) { ctx.moveTo(X(i), Y(r.comp)); } else { ctx.lineTo(X(i), Y(r.comp)); }
    });
    ctx.strokeStyle = cssVar('--primary', '#FF6B35'); ctx.lineWidth = 3; ctx.stroke();
    list.forEach(function (r, i) {
      ctx.beginPath(); ctx.arc(X(i), Y(r.comp), 4, 0, Math.PI * 2);
      ctx.fillStyle = cssVar('--primary', '#FF6B35'); ctx.fill();
    });
    // 图例
    var lx = padL, ly = H - 8;
    ctx.font = '10px -apple-system,system-ui,sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = cssVar('--primary', '#FF6B35');
    ctx.fillText('■ ' + B('汇总', 'Mean'), lx, ly);
    lx += 62;
    DOMAINS.forEach(function (d) {
      ctx.fillStyle = COLS[d.k];
      var t = '■ ' + (isEn() ? d.en : d.zh);
      ctx.fillText(t, lx, ly);
      lx += ctx.measureText(t).width + 12;
    });
  }
  function exportCsv() {
    var list = loadHistory();
    if (!list.length) { return; }
    var cols = ['time', 'age_band', 'mean_unstandardized', 'measures', 'domains_covered'].concat(DOMAINS.map(function (d) { return d.k; }))
      .concat(MEASURES.map(function (m) { return 'raw_' + m.k; }));
    var rows = [cols.join(',')];
    list.forEach(function (r) {
      var line = [new Date(r.t).toISOString(), r.band, r.comp, r.n || '', r.dims || ''];
      DOMAINS.forEach(function (d) { line.push(r.dom && r.dom[d.k] != null ? r.dom[d.k] : ''); });
      MEASURES.forEach(function (m) { line.push(r.raw && r.raw[m.k] != null ? +Number(r.raw[m.k]).toFixed(2) : ''); });
      rows.push(line.join(','));
    });
    download('\ufeff' + rows.join('\n'), 'scope-cognitive-history.csv', 'text/csv;charset=utf-8');
  }

  /* ============================================================
   * 6 · 事件绑定与初始化
   * ========================================================== */
  $('scaStart').addEventListener('click', startFlow);
  $('scaAbort').addEventListener('click', abortFlow);
  $('scaSkip').addEventListener('click', function () {
    if (!FLOW.running) { return; }
    doCleanup();
    nextTest();
  });
  $('scaHistBtn').addEventListener('click', renderHistory);
  $('scaCsv').addEventListener('click', exportCsv);
  $('scaClear').addEventListener('click', function () {
    try { localStorage.removeItem(LS_KEY); } catch (e) { /* ignore */ }
    renderHistory();
  });
  $('scaSound').addEventListener('change', function () { SOUND = this.value === '1'; });

  renderHistory();

  document.addEventListener('toolbox:langchange', function () {
    setTimeout(function () {
      renderHistory();
      if (LAST && !FLOW.running) { renderReport(LAST); }
      if (!FLOW.running) {
        stage('<div class="sca-idle"><b>' + B('准备好了就点「开始评估」', 'Press Start when you are ready') + '</b>' +
          B('全程约 12 分钟，建议在安静环境完成。', 'It takes about 12 minutes; a quiet room helps.') + '</div>');
      }
    }, 320);
  });
  // 只读诊断钩子：按给定原始分生成报告，供回归用例核对单项/多项口径与缺失维度
  window.__scaProbe = function (raw, band) {
    var R = computeResult(raw || {}, band || 'b');
    if (!R.scored.length) { return { empty: true }; }
    renderReport(R);
    return { n: R.scored.length, comp: R.comp, dom: R.dom, text: $('scaResult').textContent };
  };
})();
