/* colorblind-simulator.js
 * 自动外置自 tools/tools/colorvision/colorblind-simulator.html —— 由 scripts/extract_inline_scripts.py 生成。
 * 请勿直接编辑本文件；修改请改源 HTML 后重跑脚本。
 */
(function () {
  'use strict';

  /* ============================================================
   * 1. 色彩科学基础
   * ========================================================== */

  // Machado, Oliveira & Fernandes (2009) 线性 RGB 变换矩阵（severity = 1.0）
  var M_PROTAN = [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]];
  var M_DEUTAN = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]];
  var M_TRITAN = [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]];

  // Hunt-Pointer-Estevez 锥体响应空间（蓝锥单色视近似用，取其 S 锥响应行）
  var RGB2LMS = [[0.31399022, 0.63951294, 0.04649755], [0.15537241, 0.75789446, 0.08670142], [0.01775239, 0.10944209, 0.87256922]];

  var TYPES = [
    { key: 'protanopia', zh: '红色盲', en: 'Protanopia', m: M_PROTAN, mode: 'machado', def: 1.0, note: 'L 锥（长波）缺失，红暗黄、绿偏黄', noteEn: 'Missing L-cones (long wave): reds darken to yellow, greens shift yellow' },
    { key: 'protanomaly', zh: '红色弱', en: 'Protanomaly', m: M_PROTAN, mode: 'machado', def: 0.6, note: 'L 锥功能减弱，红色辨识力下降', noteEn: 'Weakened L-cones: reduced ability to distinguish reds' },
    { key: 'deuteranopia', zh: '绿色盲', en: 'Deuteranopia', m: M_DEUTAN, mode: 'machado', def: 1.0, note: 'M 锥（中波）缺失，红绿难以区分', noteEn: 'Missing M-cones (medium wave): red and green become hard to separate' },
    { key: 'deuteranomaly', zh: '绿色弱', en: 'Deuteranomaly', m: M_DEUTAN, mode: 'machado', def: 0.6, note: 'M 锥功能减弱，最常见的一类色觉障碍', noteEn: 'Weakened M-cones — the most common form of color vision deficiency' },
    { key: 'tritanopia', zh: '蓝色盲', en: 'Tritanopia', m: M_TRITAN, mode: 'machado', def: 1.0, note: 'S 锥（短波）缺失，蓝黄混淆，极罕见', noteEn: 'Missing S-cones (short wave): blue and yellow confuse — extremely rare' },
    { key: 'tritanomaly', zh: '蓝色弱', en: 'Tritanomaly', m: M_TRITAN, mode: 'machado', def: 0.6, note: 'S 锥功能减弱，蓝绿与黄粉易混', noteEn: 'Weakened S-cones: blue-green and yellow-pink are easily confused' },
    { key: 'achromatopsia', zh: '全色盲', en: 'Achromatopsia', mode: 'gray', def: 1.0, note: '仅存视杆视觉，世界只剩明暗灰阶', noteEn: 'Rod vision only: the world collapses to light and dark grays' },
    { key: 'bluecone', zh: '蓝锥单色视', en: 'Blue-Cone Monochromacy', mode: 'bcm', def: 1.0, note: '仅 S 锥与视杆工作，视物偏蓝且畏光', noteEn: 'Only S-cones and rods function: everything looks bluish, with light sensitivity' }
  ];
  var TYPE_MAP = {};
  TYPES.forEach(function (t) { TYPE_MAP[t.key] = t; });

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  // ---- 界面语言：英文模式下动态生成的文案同步切英文 ----
  function isEn() { return !!(window.I18n && window.I18n.get && window.I18n.get() === 'en-US'); }
  function B(zh, en) { return isEn() ? en : zh; }
  function tn(t) { return isEn() ? t.en : t.zh; }
  function nt(t) { return isEn() ? t.noteEn : t.note; }

  function srgbToLin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function linToSrgb(c) {
    c = clamp(c, 0, 1);
    var v = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return Math.round(clamp(v, 0, 1) * 255);
  }

  function hexToRgb(hex) {
    var h = String(hex || '').trim().replace(/^#/, '');
    if (h.length === 3) { h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; }
    if (!/^[0-9a-fA-F]{6}$/.test(h)) { return null; }
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    function p(x) { var s = clamp(Math.round(x), 0, 255).toString(16); return s.length < 2 ? '0' + s : s; }
    return ('#' + p(r) + p(g) + p(b)).toUpperCase();
  }

  function relLuminance(rgb) {
    return 0.2126 * srgbToLin(rgb[0]) + 0.7152 * srgbToLin(rgb[1]) + 0.0722 * srgbToLin(rgb[2]);
  }
  function wcagContrast(a, b) {
    var l1 = relLuminance(a), l2 = relLuminance(b);
    var hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }

  // 蓝锥单色视近似模型：亮度走暗视觉光效函数 V'(λ)（视杆在红光端几乎无响应、
  // 绿光端最敏感），色调仅保留 S 锥相对同亮度灰阶的「蓝超出量」。
  var ROD = [0.06, 0.90, 0.35];          // scotopic 相对响应（R/G/B 三原色）
  var ROD_NORM = ROD[0] + ROD[1] + ROD[2]; // 保证白色 rod = 1
  function simulateBCM(r, g, b) {
    var rod = (ROD[0] * r + ROD[1] * g + ROD[2] * b) / ROD_NORM;
    var s = RGB2LMS[2][0] * r + RGB2LMS[2][1] * g + RGB2LMS[2][2] * b;
    var tint = s - rod * 0.55;
    if (tint < 0) { tint = 0; }
    return [
      rod - tint * 0.35,
      rod - tint * 0.20,
      rod + tint * 0.60
    ];
  }

  // 按 severity 插值出实际矩阵
  function effMatrix(type, sev) {
    if (type.mode !== 'machado') { return null; }
    var s = clamp(sev, 0, 1), out = [];
    for (var i = 0; i < 3; i++) {
      out.push([0, 0, 0]);
      for (var j = 0; j < 3; j++) {
        var ident = (i === j) ? 1 : 0;
        out[i][j] = ident + (type.m[i][j] - ident) * s;
      }
    }
    return out;
  }

  // 核心：把 [r,g,b]（0-255）按某色觉类型变换
  function simulate(rgb, typeKey, sev) {
    var t = TYPE_MAP[typeKey] || TYPES[0];
    if (sev === undefined || sev === null) { sev = t.def; }
    var r = srgbToLin(rgb[0]), g = srgbToLin(rgb[1]), b = srgbToLin(rgb[2]);
    var o;
    if (t.mode === 'gray') {
      var y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      o = [y, y, y];
    } else if (t.mode === 'bcm') {
      o = simulateBCM(r, g, b);
    } else {
      var m = effMatrix(t, sev);
      o = [
        m[0][0] * r + m[0][1] * g + m[0][2] * b,
        m[1][0] * r + m[1][1] * g + m[1][2] * b,
        m[2][0] * r + m[2][1] * g + m[2][2] * b
      ];
    }
    return [linToSrgb(o[0]), linToSrgb(o[1]), linToSrgb(o[2])];
  }

  function simulateAll(rgb, sevOverride) {
    var out = [];
    for (var i = 0; i < TYPES.length; i++) {
      var t = TYPES[i];
      out.push({ type: t, rgb: simulate(rgb, t.key, sevOverride === undefined ? t.def : sevOverride) });
    }
    return out;
  }

  /* ---- CIE Lab / 色差 ---- */
  var M_XYZ = [[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]];
  var WHITE = [0.95047, 1.0, 1.08883];

  function rgbToLab(rgb) {
    var r = srgbToLin(rgb[0]), g = srgbToLin(rgb[1]), b = srgbToLin(rgb[2]);
    var X = (M_XYZ[0][0] * r + M_XYZ[0][1] * g + M_XYZ[0][2] * b) / WHITE[0];
    var Y = (M_XYZ[1][0] * r + M_XYZ[1][1] * g + M_XYZ[1][2] * b) / WHITE[1];
    var Z = (M_XYZ[2][0] * r + M_XYZ[2][1] * g + M_XYZ[2][2] * b) / WHITE[2];
    function f(t) { return t > 0.008856 ? Math.pow(t, 1 / 3) : (7.787 * t + 16 / 116); }
    var fx = f(X), fy = f(Y), fz = f(Z);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }
  function deltaE76(a, b) {
    var dL = a[0] - b[0], da = a[1] - b[1], db = a[2] - b[2];
    return Math.sqrt(dL * dL + da * da + db * db);
  }
  function deltaE2000(lab1, lab2) {
    var L1 = lab1[0], a1 = lab1[1], b1 = lab1[2];
    var L2 = lab2[0], a2 = lab2[1], b2 = lab2[2];
    var C1 = Math.sqrt(a1 * a1 + b1 * b1), C2 = Math.sqrt(a2 * a2 + b2 * b2);
    var Cb = (C1 + C2) / 2;
    var G = 0.5 * (1 - Math.sqrt(Math.pow(Cb, 7) / (Math.pow(Cb, 7) + Math.pow(25, 7))));
    var a1p = a1 * (1 + G), a2p = a2 * (1 + G);
    var C1p = Math.sqrt(a1p * a1p + b1 * b1), C2p = Math.sqrt(a2p * a2p + b2 * b2);
    var h1p = Math.atan2(b1, a1p); if (h1p < 0) { h1p += 2 * Math.PI; }
    var h2p = Math.atan2(b2, a2p); if (h2p < 0) { h2p += 2 * Math.PI; }
    var dLp = L2 - L1, dCp = C2p - C1p;
    var dhp = 0;
    if (C1p * C2p !== 0) {
      dhp = h2p - h1p;
      if (dhp > Math.PI) { dhp -= 2 * Math.PI; }
      else if (dhp < -Math.PI) { dhp += 2 * Math.PI; }
    }
    var dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(dhp / 2);
    var Lbp = (L1 + L2) / 2, Cbp = (C1p + C2p) / 2;
    var hbp;
    if (C1p * C2p === 0) { hbp = h1p + h2p; }
    else if (Math.abs(h1p - h2p) <= Math.PI) { hbp = (h1p + h2p) / 2; }
    else if (h1p + h2p < 2 * Math.PI) { hbp = (h1p + h2p + 2 * Math.PI) / 2; }
    else { hbp = (h1p + h2p - 2 * Math.PI) / 2; }
    var T = 1 - 0.17 * Math.cos(hbp - Math.PI / 6) + 0.24 * Math.cos(2 * hbp) +
      0.32 * Math.cos(3 * hbp + Math.PI / 30) - 0.20 * Math.cos(4 * hbp - 63 * Math.PI / 180);
    var dTh = 30 * Math.PI / 180 * Math.exp(-Math.pow((hbp * 180 / Math.PI - 275) / 25, 2));
    var Rc = 2 * Math.sqrt(Math.pow(Cbp, 7) / (Math.pow(Cbp, 7) + Math.pow(25, 7)));
    var Sl = 1 + (0.015 * Math.pow(Lbp - 50, 2)) / Math.sqrt(20 + Math.pow(Lbp - 50, 2));
    var Sc = 1 + 0.045 * Cbp, Sh = 1 + 0.015 * Cbp * T;
    var Rt = -Math.sin(2 * dTh) * Rc;
    return Math.sqrt(Math.pow(dLp / Sl, 2) + Math.pow(dCp / Sc, 2) + Math.pow(dHp / Sh, 2) +
      Rt * (dCp / Sc) * (dHp / Sh));
  }

  /* ---- OKLCH 采样（安全配色用）---- */
  function oklchToRgb(L, C, hDeg) {
    var h = hDeg * Math.PI / 180;
    var a = C * Math.cos(h), b = C * Math.sin(h);
    var l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    var m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    var s_ = L - 0.0894841775 * a - 1.2914855480 * b;
    var l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
    var r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    var g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    var bb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
    return [linToSrgb(r), linToSrgb(g), linToSrgb(bb)];
  }
  function rgbToOklch(rgb) {
    var r = srgbToLin(rgb[0]), g = srgbToLin(rgb[1]), b = srgbToLin(rgb[2]);
    var l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
    var m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
    var s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
    var l_ = Math.cbrt(l), m_ = Math.cbrt(m), s_ = Math.cbrt(s);
    var L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
    var A = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
    var B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;
    var C = Math.sqrt(A * A + B * B);
    var h = Math.atan2(B, A) * 180 / Math.PI; if (h < 0) { h += 360; }
    return [L, C, h];
  }

  /* ============================================================
   * 2. 通用 DOM 助手
   * ========================================================== */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(function () { toast(B('已复制 ', 'Copied ') + t); }, function () { fallbackCopy(t); });
    } else { fallbackCopy(t); }
  }
  function fallbackCopy(t) {
    var ta = document.createElement('textarea');
    ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast(B('已复制 ', 'Copied ') + t); } catch (e) { toast(B('复制失败', 'Copy failed')); }
    document.body.removeChild(ta);
  }
  var _toastTimer = null;
  function toast(msg) {
    var el = $('cbsToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cbsToast';
      el.style.cssText = 'position:fixed;left:50%;bottom:32px;transform:translateX(-50%) translateY(20px);background:rgba(31,41,55,.94);color:#fff;padding:10px 18px;border-radius:999px;font-size:13px;z-index:9999;opacity:0;transition:.22s;pointer-events:none;box-shadow:0 6px 20px rgba(0,0,0,.2)';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = '1'; el.style.transform = 'translateX(-50%) translateY(0)';
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(function () {
      el.style.opacity = '0'; el.style.transform = 'translateX(-50%) translateY(20px)';
    }, 1600);
  }
  function deltaTag(d) {
    if (d < 5) { return { cls: 'bad', txt: B('几乎无差异', 'Nearly identical') }; }
    if (d < 10) { return { cls: 'warn', txt: B('可察觉', 'Noticeable') }; }
    return { cls: '', txt: B('明显不同', 'Clearly different') };
  }

  /* ============================================================
   * 3. Tab 切换
   * ========================================================== */
  var tabs = document.querySelectorAll('.cbs-tab');
  Array.prototype.forEach.call(tabs, function (btn) {
    btn.addEventListener('click', function () {
      Array.prototype.forEach.call(tabs, function (b) {
        b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
      });
      Array.prototype.forEach.call(document.querySelectorAll('.cbs-pane'), function (p) {
        p.classList.toggle('on', p.id === 'pane-' + btn.getAttribute('data-pane'));
      });
    });
  });

  /* ============================================================
   * 4. PANE 1 · 单色模拟
   * ========================================================== */
  var S1 = { rgb: [255, 107, 53], sel: 'deuteranopia', sev: null };

  function paintSwatch(el, rgb, label, sub) {
    el.style.background = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
    if (label) { el.setAttribute('title', label + (sub ? ' · ' + sub : '')); }
  }

  function renderSingle() {
    var hex = rgbToHex(S1.rgb[0], S1.rgb[1], S1.rgb[2]);
    $('c1Orig').style.background = hex;
    $('c1OrigHex').textContent = hex;

    var baseLab = rgbToLab(S1.rgb);
    var html = '';
    for (var i = 0; i < TYPES.length; i++) {
      var t = TYPES[i];
      var sev = S1.sev === null ? t.def : S1.sev;
      var out = simulate(S1.rgb, t.key, sev);
      var h = rgbToHex(out[0], out[1], out[2]);
      var d = deltaE2000(baseLab, rgbToLab(out));
      var tg = deltaTag(d);
      html += '<div class="cbs-swatch' + (S1.sel === t.key ? ' sel' : '') + '" data-key="' + t.key + '">' +
        '<div class="cbs-chip" style="background:' + h + '"></div>' +
        '<div class="cbs-meta">' +
        '<div class="n">' + esc(tn(t)) + '</div>' +
        '<div class="h" data-copy="' + h + '" style="cursor:pointer">' + h + '</div>' +
        '<div class="d">ΔE ' + d.toFixed(1) + ' · <span class="' + tg.cls + '">' + tg.txt + '</span></div>' +
        '</div></div>';
    }
    $('c1Grid').innerHTML = html;

    var st = TYPE_MAP[S1.sel];
    var sevSel = S1.sev === null ? st.def : S1.sev;
    var so = simulate(S1.rgb, S1.sel, sevSel);
    var shex = rgbToHex(so[0], so[1], so[2]);
    $('c1Sim').style.background = shex;
    $('c1SimHex').textContent = shex;
    $('c1SimName').textContent = tn(st) + '（' + Math.round(sevSel * 100) + '%）';
  }

  function c1SetStatus(msg){
    var el = $('c1HexStatus');
    el.textContent = msg || '';
    el.style.display = msg ? 'block' : 'none';
    var sim = $('c1Sim');
    if (sim) { sim.style.opacity = msg ? '.45' : ''; sim.setAttribute('aria-disabled', msg ? 'true' : 'false'); }
  }
  function setColorFromRgb(rgb, skipColorPicker, skipHexInput) {
    S1.rgb = rgb;
    var hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
    if (!skipColorPicker) { $('c1Color').value = hex.toLowerCase(); }
    if (!skipHexInput) { $('c1Hex').value = hex; $('c1Hex').style.borderColor = ''; }
    c1SetStatus('');
    $('c1R').value = rgb[0]; $('c1G').value = rgb[1]; $('c1B').value = rgb[2];
    $('c1Rv').textContent = rgb[0]; $('c1Gv').textContent = rgb[1]; $('c1Bv').textContent = rgb[2];
    renderSingle();
  }

  $('c1Color').addEventListener('input', function () {
    var c = hexToRgb(this.value); if (c) { setColorFromRgb(c, true, false); }
  });
  $('c1Hex').addEventListener('input', function () {
    var c = hexToRgb(this.value);
    // 输入阶段保留草稿，不把 #123 立刻改写成 6 位；有效时先更新预览，失焦再规范化。
    if (c) { this.style.borderColor = ''; setColorFromRgb(c, false, true); }
    else { this.style.borderColor = 'var(--danger)'; c1SetStatus(B('HEX 未完成或无效，下方结果仍是上一次有效颜色。', 'HEX is incomplete or invalid; the result below is still the last valid color.')); }
  });
  $('c1Hex').addEventListener('blur', function () {
    var c = hexToRgb(this.value);
    if (c) { setColorFromRgb(c, false, false); }
  });
  function syncRgbInputs(c) {
    $('c1R').value = c[0]; $('c1G').value = c[1]; $('c1B').value = c[2];
    $('c1Rv').textContent = c[0]; $('c1Gv').textContent = c[1]; $('c1Bv').textContent = c[2];
  }
  ['c1R', 'c1G', 'c1B'].forEach(function (id, i) {
    $(id).addEventListener('input', function () {
      var c = S1.rgb.slice(); c[i] = parseInt(this.value, 10) || 0;
      $('c1Rv').textContent = c[0]; $('c1Gv').textContent = c[1]; $('c1Bv').textContent = c[2];
      S1.rgb = c;
      var hex = rgbToHex(c[0], c[1], c[2]);
      $('c1Color').value = hex.toLowerCase(); $('c1Hex').value = hex;
      c1SetStatus('');
      renderSingle();
    });
  });
  $('c1Sev').addEventListener('input', function () {
    S1.sev = parseInt(this.value, 10) / 100;
    $('c1Sevv').textContent = this.value + '%';
    renderSingle();
  });
  $('c1Grid').addEventListener('click', function (e) {
    var h = e.target.closest ? e.target.closest('[data-copy]') : null;
    if (h) { copyText(h.getAttribute('data-copy')); return; }
    var sw = e.target.closest ? e.target.closest('.cbs-swatch') : null;
    if (!sw) { return; }
    S1.sel = sw.getAttribute('data-key');
    var t = TYPE_MAP[S1.sel];
    var def = Math.round(t.def * 100);
    S1.sev = t.def; $('c1Sev').value = def; $('c1Sevv').textContent = def + '%';
    renderSingle();
  });

  /* ============================================================
   * 5. PANE 2 · 调色板
   * ========================================================== */
  var S2 = { colors: [], type: 'deuteranopia', report: null, stale: false };

  (function initTypeSelect() {
    var sel = $('c2Type'), h = '';
    TYPES.forEach(function (t) {
      h += '<option value="' + t.key + '"' + (t.key === S2.type ? ' selected' : '') + '>' + esc(tn(t)) + '</option>';
    });
    sel.innerHTML = h;
  })();

  function parsePaletteReport(txt) {
    var parts = String(txt).split(/[\s,;，、\n\r\t]+/).filter(function (s) { return s.length > 0; });
    var out = [], invalid = [], overflow = [];
    for (var i = 0; i < parts.length; i++) {
      var c = hexToRgb(parts[i]);
      if (!c) { invalid.push(parts[i]); }
      else if (out.length >= 12) { overflow.push(parts[i]); }
      else { out.push(c); }
    }
    return { colors: out, invalid: invalid, overflow: overflow, total: parts.length };
  }
  function parsePaletteText(txt) {
    return parsePaletteReport(txt).colors;
  }
  function renderPaletteNotice() {
    var box = $('c2Parse');
    if (!box) { return; }
    var rep = S2.report;
    if (!rep && !S2.stale) { box.innerHTML = ''; return; }
    var html = '';
    if (S2.stale) {
      html += '<div class="cbs-warn">' + B('输入已变化，下方结果仍是上一次分析，请点击「解析并分析」更新。', 'The input has changed. The results below are from the previous analysis — press “Parse and analyze” to update.') + '</div>';
    }
    if (rep) {
      var notes = [];
      if (rep.invalid.length) {
        notes.push(B('已忽略 ', 'Ignored ') + '<b>' + rep.invalid.length + '</b>' + B(' 个无效项：', ' invalid item(s): ') +
          '<span class="cbs-mono">' + esc(rep.invalid.join(', ')) + '</span>');
      }
      if (rep.overflow.length) {
        notes.push(B('超过 12 色上限，未参与分析：', 'Over the 12-color limit, not analyzed: ') +
          '<span class="cbs-mono">' + esc(rep.overflow.join(', ')) + '</span>');
      }
      notes.push(B('本次实际分析 ', 'Actually analyzed ') + '<b>' + rep.colors.length + '</b>' + B(' 个颜色。', ' color(s).'));
      html += '<div class="cbs-note">' + notes.join('<br>') + '</div>';
    }
    box.innerHTML = html;
  }

  function renderPalette() {
    var list = S2.colors;
    if (!list.length) {
      $('c2Chips').innerHTML = '<span class="cbs-hint">' + B('暂无有效颜色', 'No valid colors yet') + '</span>';
      $('c2Bars').innerHTML = '';
      $('c2Matrix').innerHTML = '';
      $('c2Warn').innerHTML = '';
      $('c2GrayTip').textContent = '';
      return;
    }
    // chips
    var ch = '';
    list.forEach(function (c, i) {
      var hex = rgbToHex(c[0], c[1], c[2]);
      ch += '<span class="cbs-palitem"><b style="background:' + hex + '"></b>' + hex +
        '<button class="cbs-del" data-idx="' + i + '" title="' + (isEn() ? 'Remove' : '移除') + '">×</button></span>';
    });
    $('c2Chips').innerHTML = ch;

    // 明度阶梯提示
    var labs = list.map(rgbToLab);
    var ls = labs.map(function (l) { return l[0]; }).slice().sort(function (a, b) { return a - b; });
    var gaps = [];
    for (var i = 1; i < ls.length; i++) { gaps.push(ls[i] - ls[i - 1]); }
    var grayTipHtml;
    if (gaps.length === 0) {
      grayTipHtml = B('灰度可分辨性：请至少输入 2 个颜色以评估相邻明度间隔（单色无需灰度分辨）。', 'Grayscale separability: enter at least 2 colors to evaluate the neighboring lightness gap (a single color needs no grayscale separation).');
    } else {
      var minGap = Math.min.apply(null, gaps);
      var grayOk = minGap >= 10;
      grayTipHtml = B('灰度可分辨性：相邻明度（L*）最小间隔 ', 'Grayscale separability — smallest lightness (L*) gap between neighbors: ') +
        '<b class="' + (grayOk ? 'cbs-pass' : 'cbs-fail') + '">' + minGap.toFixed(1) + '</b>' +
        B('（阈值 10）→ ', ' (threshold 10) → ') +
        (grayOk ? '<span class="cbs-pass">✓</span>' + B(' 转灰度/黑白打印后仍可区分', ' still separable in grayscale or B&W print')
          : '<span class="cbs-fail">✗</span>' + B(' 转灰度后会糊成一片，建议拉开明度或改用明暗交替', ' merges into one tone in grayscale — widen the lightness gap or alternate light and dark'));
    }
    $('c2GrayTip').innerHTML = grayTipHtml;

    // 各型并排条
    var bh = '';
    TYPES.forEach(function (t) {
      var strip = '';
      list.forEach(function (c) {
        var o = simulate(c, t.key, t.def);
        strip += '<i style="background:' + rgbToHex(o[0], o[1], o[2]) + '"></i>';
      });
      bh += '<div class="cbs-bar"><span class="lbl">' + esc(tn(t)) + '</span><span class="strip">' + strip + '</span></div>';
    });
    var gstrip = '';
    list.forEach(function (c) {
      var o = simulate(c, 'achromatopsia', 1);
      gstrip += '<i style="background:' + rgbToHex(o[0], o[1], o[2]) + '"></i>';
    });
    bh += '<div class="cbs-bar"><span class="lbl">' + B('灰度 / 黑白打印', 'Grayscale / B&W') + '</span><span class="strip">' + gstrip + '</span></div>';
    $('c2Bars').innerHTML = bh;

    renderMatrix();
  }

  function renderMatrix() {
    var list = S2.colors;
    if (!list.length) { return; }
    var tk = S2.type;
    var labs = list.map(function (c) { return rgbToLab(simulate(c, tk, TYPE_MAP[tk].def)); });
    var n = list.length;
    var h = '<thead><tr><th style="min-width:96px">' + B('ΔE 矩阵', 'ΔE matrix') + '</th>';
    for (var j = 0; j < n; j++) {
      h += '<th title="' + rgbToHex(list[j][0], list[j][1], list[j][2]) + '">' +
        '<span style="display:inline-block;width:11px;height:11px;border-radius:3px;background:' + rgbToHex(list[j][0], list[j][1], list[j][2]) + ';vertical-align:-1px;margin-right:3px"></span>' +
        (j + 1) + '</th>';
    }
    h += '</tr></thead><tbody>';
    var warnLines = [];
    for (var i = 0; i < n; i++) {
      h += '<tr><td class="k" title="' + rgbToHex(list[i][0], list[i][1], list[i][2]) + '">' +
        '<span style="display:inline-block;width:11px;height:11px;border-radius:3px;background:' + rgbToHex(list[i][0], list[i][1], list[i][2]) + ';vertical-align:-1px;margin-right:4px"></span>' +
        rgbToHex(list[i][0], list[i][1], list[i][2]) + '</td>';
      for (var j2 = 0; j2 < n; j2++) {
        if (i === j2) { h += '<td style="color:var(--text-muted)">—</td>'; continue; }
        var d = deltaE2000(labs[i], labs[j2]);
        var cls = d < 5 ? 'bad' : (d < 10 ? 'warn' : 'good');
        h += '<td class="' + cls + '">' + d.toFixed(1) + '</td>';
        if (i < j2 && d < 10) {
          warnLines.push({
            a: rgbToHex(list[i][0], list[i][1], list[i][2]),
            b: rgbToHex(list[j2][0], list[j2][1], list[j2][2]),
            d: d
          });
        }
      }
      h += '</tr>';
    }
    h += '</tbody>';
    $('c2Matrix').innerHTML = h;

    if (n < 2) {
      $('c2Warn').innerHTML = '<div class="cbs-hint">' + B('请至少输入 2 个颜色以评估两两混淆风险。', 'Enter at least 2 colors to assess pairwise confusion risk.') + '</div>';
      return;
    }
    if (!warnLines.length) {
      $('c2Warn').innerHTML = '<div class="cbs-ok">' + B('✓ 在 ', '✓ Under ') + '<b>' + esc(tn(TYPE_MAP[tk])) + '</b>' +
        B(' 下，所有颜色两两 ΔE 均 ≥ 10，可辨识度良好。', ', every pair of colors has ΔE ≥ 10 — distinguishability is good.') + '</div>';
    } else {
      warnLines.sort(function (a, b) { return a.d - b.d; });
      var wh = '<div class="cbs-warn"><b>⚠ ' + B('发现 ', '') + warnLines.length + B(' 组混淆风险', ' confusion risk(s) found') +
        '</b>（' + B('', 'under ') + esc(tn(TYPE_MAP[tk])) + B(' 下 ΔE &lt; 10）：', ' with ΔE &lt; 10):') + '<br>';
      warnLines.slice(0, 8).forEach(function (w) {
        wh += '· <span class="cbs-mono">' + w.a + '</span> ↔ <span class="cbs-mono">' + w.b + '</span>：ΔE = <b>' + w.d.toFixed(1) + '</b>' +
          B('　建议拉开明度差（或改用形状/文字标签辅助区分）', '　widen the lightness gap, or add shape / text labels') + '<br>';
      });
      if (warnLines.length > 8) { wh += '… ' + B('另有 ', 'and ') + (warnLines.length - 8) + B(' 组', ' more'); }
      wh += '</div>';
      $('c2Warn').innerHTML = wh;
    }
  }

  $('c2Input').addEventListener('input', function () {
    S2.stale = true;
    renderPaletteNotice();
  });
  $('c2Apply').addEventListener('click', function () {
    var rep = parsePaletteReport($('c2Input').value);
    S2.report = rep; S2.stale = false;
    if (!rep.colors.length) {
      S2.colors = [];
      renderPalette(); renderPaletteNotice();
      toast(B('未解析到有效 HEX 颜色', 'No valid HEX colors found'));
      return;
    }
    S2.colors = rep.colors;
    renderPalette(); renderPaletteNotice();
    if (rep.invalid.length || rep.overflow.length) {
      toast(B('已分析 ' + rep.colors.length + ' 色，忽略 ' + (rep.invalid.length + rep.overflow.length) + ' 个未参与项',
        'Analyzed ' + rep.colors.length + ' colors; skipped ' + (rep.invalid.length + rep.overflow.length) + ' item(s)'), 'warning');
    }
  });
  $('c2Demo').addEventListener('click', function () {
    var demo = ['#E41A1C', '#377EB8', '#4DAF4A', '#984EA3', '#FF7F00'];
    $('c2Input').value = demo.join('\n');
    S2.colors = demo.map(hexToRgb);
    S2.report = { colors: S2.colors.slice(), invalid: [], overflow: [], total: demo.length };
    S2.stale = false;
    renderPalette(); renderPaletteNotice();
  });
  $('c2SortL').addEventListener('click', function () {
    if (!S2.colors.length) { return; }
    S2.colors.sort(function (a, b) { return rgbToLab(a)[0] - rgbToLab(b)[0]; });
    $('c2Input').value = S2.colors.map(function (c) { return rgbToHex(c[0], c[1], c[2]); }).join('\n');
    S2.report = { colors: S2.colors.slice(), invalid: [], overflow: [], total: S2.colors.length };
    S2.stale = false;
    renderPalette(); renderPaletteNotice();
  });
  $('c2Type').addEventListener('change', function () { S2.type = this.value; renderMatrix(); });
  $('c2Chips').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.cbs-del') : null;
    if (!b) { return; }
    S2.colors.splice(parseInt(b.getAttribute('data-idx'), 10), 1);
    $('c2Input').value = S2.colors.map(function (c) { return rgbToHex(c[0], c[1], c[2]); }).join('\n');
    S2.report = { colors: S2.colors.slice(), invalid: [], overflow: [], total: S2.colors.length };
    S2.stale = false;
    renderPalette(); renderPaletteNotice();
  });
  $('c2Export').addEventListener('click', function () {
    if (!S2.colors.length) { toast(B('请先解析调色板', 'Please parse a palette first')); return; }
    var rep = { generatedAt: new Date().toISOString(), palette: [], analysis: {} };
    S2.colors.forEach(function (c) {
      var hex = rgbToHex(c[0], c[1], c[2]);
      var o = { hex: hex, simulated: {}, wcagOnWhite: +wcagContrast(c, [255, 255, 255]).toFixed(2) };
      TYPES.forEach(function (t) {
        var s = simulate(c, t.key, t.def);
        o.simulated[t.key] = { hex: rgbToHex(s[0], s[1], s[2]), deltaE2000: +deltaE2000(rgbToLab(c), rgbToLab(s)).toFixed(2) };
      });
      rep.palette.push(o);
    });
    TYPES.forEach(function (t) {
      var labs = S2.colors.map(function (c) { return rgbToLab(simulate(c, t.key, t.def)); });
      var min = Infinity, pairs = [];
      for (var i = 0; i < labs.length; i++) {
        for (var j = i + 1; j < labs.length; j++) {
          var d = deltaE2000(labs[i], labs[j]);
          if (d < min) { min = d; }
          if (d < 10) { pairs.push([i, j, +d.toFixed(2)]); }
        }
      }
      rep.analysis[t.key] = { minDeltaE: isFinite(min) ? +min.toFixed(2) : null, confusingPairs: pairs };
    });
    downloadBlob(JSON.stringify(rep, null, 2), 'cvd-palette-report.json', 'application/json');
  });

  /* ============================================================
   * 6. PANE 3 · 图片模拟
   * ========================================================== */
  var S3 = { img: null, w: 0, h: 0, srcCanvas: null, rendered: {}, label: true, name: '', origW: 0, origH: 0, origUrl: '', limited: false };
  var c3LoadSeq = 0;

  function applyMatrixToImageData(src, mt) {
    var d = src.data, out = new Uint8ClampedArray(d.length);
    var m0 = mt[0], m1 = mt[1], m2 = mt[2];
    var lut = new Float32Array(256);
    for (var k = 0; k < 256; k++) { lut[k] = srgbToLin(k); }
    for (var i = 0; i < d.length; i += 4) {
      var r = lut[d[i]], g = lut[d[i + 1]], b = lut[d[i + 2]];
      var lr = m0[0] * r + m0[1] * g + m0[2] * b;
      var lg = m1[0] * r + m1[1] * g + m1[2] * b;
      var lb = m2[0] * r + m2[1] * g + m2[2] * b;
      out[i] = linToSrgb(lr); out[i + 1] = linToSrgb(lg); out[i + 2] = linToSrgb(lb);
      out[i + 3] = d[i + 3];
    }
    var imgd = new ImageData(out, src.width, src.height);
    return imgd;
  }
  function applyGrayToImageData(src) {
    var d = src.data, out = new Uint8ClampedArray(d.length);
    // 线性光 → sRGB 输出查表（4096 级足够，避免逐像素 pow）
    var lutO = new Uint8Array(4096);
    for (var q = 0; q < 4096; q++) { lutO[q] = linToSrgb(q / 4095); }
    for (var i = 0; i < d.length; i += 4) {
      var yy = 0.2126 * srgbToLin(d[i]) + 0.7152 * srgbToLin(d[i + 1]) + 0.0722 * srgbToLin(d[i + 2]);
      var v = lutO[Math.round(clamp(yy, 0, 1) * 4095)];
      out[i] = v; out[i + 1] = v; out[i + 2] = v; out[i + 3] = d[i + 3];
    }
    return new ImageData(out, src.width, src.height);
  }
  function applyBcmToImageData(src) {
    var d = src.data, out = new Uint8ClampedArray(d.length);
    for (var i = 0; i < d.length; i += 4) {
      var o = simulateBCM(srgbToLin(d[i]), srgbToLin(d[i + 1]), srgbToLin(d[i + 2]));
      out[i] = linToSrgb(o[0]); out[i + 1] = linToSrgb(o[1]); out[i + 2] = linToSrgb(o[2]);
      out[i + 3] = d[i + 3];
    }
    return new ImageData(out, src.width, src.height);
  }

  function simulateImageData(src, type) {
    if (type.mode === 'gray') { return applyGrayToImageData(src); }
    if (type.mode === 'bcm') { return applyBcmToImageData(src); }
    return applyMatrixToImageData(src, effMatrix(type, type.def));
  }

  function renderImagePane() {
    if (!S3.srcCanvas) { return; }
    var stage = $('c3Stage');
    var w = S3.w, h = S3.h, failed = false;
    var thumbs = [];
    TYPES.forEach(function (t) {
      thumbs.push({ key: t.key, zh: t.zh, en: t.en, note: t.note });
    });

    var htm = '<div class="cbs-big" style="grid-template-columns:1fr 1fr;margin-top:0">' +
      '<div class="cbs-bigbox"><div class="cvs-stage"><img id="c3OrigImg" alt="' + B('原图', 'Original') + '"></div>' +
      '<div class="cbs-biglabel">' + B('原图', 'Original') + '</div></div>' +
      '<div class="cbs-bigbox"><div class="cvs-stage"><img id="c3SimImg" alt="' + B('模拟图', 'Simulated') + '"></div>' +
      '<div class="cbs-biglabel"><select id="c3Pick" style="padding:4px 8px;border:1px solid var(--border);border-radius:6px;background:var(--bg-card);color:var(--text-primary);font-size:13px">' +
      thumbs.map(function (t) { return '<option value="' + t.key + '">' + esc(tn(t)) + '</option>'; }).join('') +
      '</select></div></div></div>';

    htm += '<div style="margin:14px 0 6px"><strong style="font-size:14px">' + B('原图 / 模拟图 左右拖动对比', 'Drag the handle to compare original vs simulated') + '</strong></div>' +
      '<div class="cbs-cmp" id="c3Cmp"><canvas id="c3CmpCanvas"></canvas>' +
      '<span class="cbs-tag l">' + B('原图', 'Original') + '</span><span class="cbs-tag r" id="c3CmpRight">' + tn(TYPES[1]) + '</span>' +
      '<div class="cbs-slider" id="c3Slider" style="left:50%"></div></div>';

    htm += '<div style="margin:18px 0 6px"><strong style="font-size:14px">' + B('8 型并列预览', 'All 8 types side by side') + '</strong></div>' +
      '<div class="cbs-grid" id="c3Grid" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr))"></div>';

    stage.innerHTML = htm;
    $('c3Export').disabled = false;
    var info = $('c3SizeInfo');
    if (info) {
      var ow = S3.origW || S3.w, oh = S3.origH || S3.h;
      var pw = S3.w || ow, ph = S3.h || oh;
      var labelH = S3.label ? 46 : 0;
      // 默认导出「当前处理尺寸」；大图被压到 1280 时不能拿原始宽高算并列画布，否则提示与导出不符。
      var sheetW = (S3.limited ? pw : ow) * 3, sheetH = ((S3.limited ? ph : oh) + labelH) * 3;
      var origSheetW = ow * 3, origSheetH = (oh + labelH) * 3;
      var sheetNote = S3.limited ? ('；8 型并列导出（当前处理尺寸）画布约 ' + sheetW + '×' + sheetH + '，原始尺寸导出约 ' + origSheetW + '×' + origSheetH) : ('；8 型并列导出画布约 ' + sheetW + '×' + sheetH);
      var sheetNoteEn = S3.limited ? ('; 8-panel sheet at the processed size is about ' + sheetW + '×' + sheetH + ', at the original size about ' + origSheetW + '×' + origSheetH) : ('; 8-panel sheet canvas about ' + sheetW + '×' + sheetH);
      if (S3.limited) {
        info.textContent = B('原始尺寸 ' + ow + '×' + oh + ' → 预览/处理尺寸 ' + S3.w + '×' + S3.h + '（为控制耗时已缩放；可在导出时选择原始尺寸）' + sheetNote,
          'Original ' + ow + '×' + oh + ' → preview/processing ' + S3.w + '×' + S3.h + ' (scaled for speed; choose original size on export)' + sheetNoteEn);
      } else {
        info.textContent = B('原始尺寸 ' + ow + '×' + oh + '，预览与导出均按此尺寸处理' + sheetNote,
          'Original ' + ow + '×' + oh + ' — preview and export use this size' + sheetNoteEn);
      }
    }

    var srcUrl;
    try { srcUrl = S3.srcCanvas.toDataURL('image/png'); }
    catch (e) { toast(B('导出失败：' + ((e && (e.name || e.message)) || '未知错误'), 'Export failed: ' + ((e && (e.name || e.message)) || 'unknown error'))); return false; }
    $('c3OrigImg').src = srcUrl;

    function drawSim(key) {
      var t = TYPE_MAP[key];
      var ctx = S3.srcCanvas.getContext('2d');
      var sd = ctx.getImageData(0, 0, w, h);
      var out = simulateImageData(sd, t);
      if (!S3.rendered[key]) {
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').putImageData(out, 0, 0);
        S3.rendered[key] = c;
      }
      return S3.rendered[key];
    }

    function updateSim() {
      var k = $('c3Pick').value;
      var c = drawSim(k), url;
      try { url = c.toDataURL('image/png'); }
      catch (e) { toast(B('导出失败：' + ((e && (e.name || e.message)) || '未知错误'), 'Export failed: ' + ((e && (e.name || e.message)) || 'unknown error'))); failed = true; return; }
      $('c3SimImg').src = url;
      $('c3CmpRight').textContent = tn(TYPE_MAP[k]);
      buildCompare(k);
    }
    $('c3Pick').addEventListener('change', updateSim);
    updateSim();

    // 并列网格
    var gh = '';
    TYPES.forEach(function (t) {
      var c = drawSim(t.key), src;
      try { src = c.toDataURL('image/png'); }
      catch (e) { toast(B('导出失败：' + ((e && (e.name || e.message)) || '未知错误'), 'Export failed: ' + ((e && (e.name || e.message)) || 'unknown error'))); src = ''; failed = true; }
      gh += '<div class="cbs-swatch"><div style="position:relative">' +
        '<img src="' + src + '" alt="' + esc(tn(t)) + '" style="display:block;width:100%;height:auto">' +
        (S3.label ? '<span class="cbs-tag l">' + esc(tn(t)) + '</span>' : '') +
        '</div><div class="cbs-meta"><div class="n">' + esc(tn(t)) + '</div>' +
        '<div class="d">' + esc(nt(t)) + '</div></div></div>';
    });
    $('c3Grid').innerHTML = gh;
    return !failed;
  }

  function buildCompare(key) {
    var cmp = $('c3Cmp'), cv = $('c3CmpCanvas');
    if (!cv) { return; }
    var w = S3.w, h = S3.h;
    cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.drawImage(S3.rendered[key], 0, 0);
    // 左半叠原图
    var pct = parseFloat($('c3Slider').style.left) / 100 || 0.5;
    var cutW = Math.round(w * pct);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, cutW, h); ctx.clip();
    ctx.drawImage(S3.srcCanvas, 0, 0);
    ctx.restore();

    var dragging = false;
    function move(clientX) {
      var rect = cv.getBoundingClientRect();
      var x = (clientX - rect.left) / rect.width;
      x = clamp(x, 0, 1);
      $('c3Slider').style.left = (x * 100) + '%';
      var cw = Math.round(w * x);
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(S3.rendered[key], 0, 0);
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, cw, h); ctx.clip();
      ctx.drawImage(S3.srcCanvas, 0, 0);
      ctx.restore();
    }
    function onDown(e) { dragging = true; move(e.touches ? e.touches[0].clientX : e.clientX); e.preventDefault(); }
    function onMove(e) { if (dragging) { move(e.touches ? e.touches[0].clientX : e.clientX); e.preventDefault(); } }
    function onUp() { dragging = false; }
    cmp.onmousedown = onDown; cmp.onmousemove = onMove;
    cmp.ontouchstart = onDown; cmp.ontouchmove = onMove;
    // 全局 up 只在首次绑一次，之后仅替换引用：避免每次重渲染累积 window 监听
    window.__c3OnUp = onUp;
    if (!window.__c3UpBound) {
      window.__c3UpBound = true;
      var __c3Up = function () { if (typeof window.__c3OnUp === 'function') { window.__c3OnUp(); } };
      window.addEventListener('mouseup', __c3Up);
      window.addEventListener('touchend', __c3Up);
    }
  }
  $('c3Label').addEventListener('change', function () {
    S3.label = this.checked;
    if (S3.srcCanvas) { renderImagePane(); }
  });

  function loadImageFromFile(file) {
    if (!file) { return; }
    var __t = String(file.type || '').toLowerCase(), __n = String(file.name || '').toLowerCase();
    if (__t.indexOf('image/svg') === 0 || /\.svg$/i.test(__n)) {
      ++c3LoadSeq;
      toast(B('仅支持位图（PNG/JPG/WebP），不支持 SVG', 'Only bitmap images (PNG/JPG/WebP) are supported — SVG is not allowed'));
      return;
    }
    var myLoad = ++c3LoadSeq;
    var reader = new FileReader();
    reader.onload = function (ev) {
      var im = new Image();
      im.onload = function () {
        if (myLoad !== c3LoadSeq) { return; }
        var maxSide = 1280;
        var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
        var scale = Math.min(1, maxSide / Math.max(w, h));
        w = Math.max(1, Math.round(w * scale)); h = Math.max(1, Math.round(h * scale));
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(im, 0, 0, w, h);
        S3.srcCanvas = c; S3.w = w; S3.h = h; S3.rendered = {}; S3.name = file.name || 'image';
        S3.origW = im.naturalWidth || im.width; S3.origH = im.naturalHeight || im.height;
        S3.origUrl = ev.target.result; S3.limited = scale < 1;
        $('c3Empty') && ($('c3Empty').style.display = 'none');
        renderImagePane();
      };
      im.onerror = function () { if (myLoad === c3LoadSeq) toast(B('图片解析失败，请换一张试试', 'Could not read that image — try another file')); };
      im.src = ev.target.result;
    };
    reader.onerror = function () {
      if (myLoad !== c3LoadSeq) { return; }
      toast(B('文件读取失败，请换一张试试', 'Could not read that file — try another file'));
    };
    reader.readAsDataURL(file);
  }
  $('c3File').addEventListener('change', function () {
    if (this.files && this.files[0]) { loadImageFromFile(this.files[0]); }
  });

  function buildDemoImage() {
    // 程序化生成一张含丰富色相的测试图：色环 + 渐变条 + 红绿文本场景
    var w = 900, h = 560;
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);

    // 色环
    var cx = 180, cy = 170, r0 = 40, r1 = 130;
    for (var a = 0; a < 360; a++) {
      x.strokeStyle = 'hsl(' + a + ',80%,52%)';
      x.lineWidth = 6;
      var rad = a * Math.PI / 180;
      x.beginPath();
      x.moveTo(cx + Math.cos(rad) * r0, cy + Math.sin(rad) * r0);
      x.lineTo(cx + Math.cos(rad) * r1, cy + Math.sin(rad) * r1);
      x.stroke();
    }
    x.fillStyle = '#e5e7eb'; x.beginPath(); x.arc(cx, cy, r0 - 6, 0, Math.PI * 2); x.fill();

    // 渐变条（红→绿，deutan 下会糊）
    var g1 = x.createLinearGradient(20, 330, 420, 330);
    g1.addColorStop(0, '#d7191c'); g1.addColorStop(0.5, '#ffffbf'); g1.addColorStop(1, '#2c7bb6');
    x.fillStyle = g1; x.fillRect(20, 310, 400, 44);
    x.fillStyle = '#111827'; x.font = '13px sans-serif'; x.fillText(B('红—黄—蓝发散渐变（色盲下中段易混）', 'Red-yellow-blue diverging ramp (the middle band blurs under CVD)'), 20, 300);

    // 柱状图场景
    var bars = [['#d7191c', 120], ['#fdae61', 90], ['#a6d96a', 150], ['#1a9641', 70], ['#7b3294', 110]];
    var bx = 470;
    x.fillStyle = '#111827'; x.font = '13px sans-serif'; x.fillText(B('分类柱状图（先看颜色能否区分）', 'Grouped bar chart (can you tell the colors apart?)'), bx, 300);
    bars.forEach(function (b, i) {
      x.fillStyle = b[0];
      x.fillRect(bx + i * 62, 354 - b[1], 46, b[1]);
      x.fillStyle = '#6b7280'; x.font = '11px sans-serif';
      x.fillText('C' + (i + 1), bx + i * 62 + 14, 366);
    });

    // 折线图
    x.strokeStyle = '#374151'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(20, 400); x.lineTo(880, 400); x.stroke();
    var series = [['#e41a1c', [30, 60, 45, 90, 70, 110, 95]], ['#377eb8', [70, 40, 80, 55, 100, 60, 120]], ['#4daf4a', [50, 75, 30, 100, 45, 85, 65]]];
    series.forEach(function (s, si) {
      x.strokeStyle = s[0]; x.lineWidth = 3; x.beginPath();
      s[1].forEach(function (v, i) {
        var px = 30 + i * 138, py = 520 - v * 1.1;
        if (i === 0) { x.moveTo(px, py); } else { x.lineTo(px, py); }
      });
      x.stroke();
      s[1].forEach(function (v, i) {
        x.fillStyle = s[0];
        x.beginPath(); x.arc(30 + i * 138, 520 - v * 1.1, 4, 0, Math.PI * 2); x.fill();
      });
    });
    x.fillStyle = '#111827'; x.font = '13px sans-serif';
    x.fillText(B('三条折线（红色盲下红/绿两线会接近）', 'Three line series (red and green converge under protanopia)'), 20, 545);

    return c;
  }
  $('c3Demo').addEventListener('click', function () {
    ++c3LoadSeq;
    var c = buildDemoImage();
    S3.srcCanvas = c; S3.w = c.width; S3.h = c.height; S3.rendered = {}; S3.name = 'demo';
    S3.origW = c.width; S3.origH = c.height; S3.origUrl = ''; S3.limited = false;
    if (renderImagePane() === false) { return; }
    toast(B('已载入内置示例图', 'Built-in sample image loaded'));
  });

  $('c3Export').addEventListener('click', function () {
    if (!S3.srcCanvas) { return; }
    var modeEl = $('c3ExportSize');
    var mode = modeEl ? modeEl.value : 'processed';

    function runExport(src, tw, th, isOriginal) {
      var cols = 3, rows = 3;
      var labelH = S3.label ? 46 : 0;
      var outW = cols * tw, outH = rows * (th + labelH);
      // 8 型并列会把画布放大 3×3；原始尺寸很容易突破浏览器单画布上限，先做资源守卫再分配。
      if (tw > 8192 || th > 8192 || outW > 8192 || outH > 8192 || outW * outH > 48e6) {
        toast(B('无法按原始尺寸导出：原图 ' + tw + '×' + th + '，8 型并列需要 ' + outW + '×' + outH + '（约 ' + Math.round(outW * outH / 1e6) + ' MP），超出浏览器画布资源上限。请改用「当前处理尺寸」或先缩小原图。',
          'Cannot export at original size: ' + tw + '×' + th + ' would need ' + outW + '×' + outH + ' (about ' + Math.round(outW * outH / 1e6) + ' MP) for the 3×3 sheet, beyond browser canvas limits. Use the processed size or downscale the source.'));
        return;
      }
      var out = document.createElement('canvas');
      out.width = outW; out.height = outH;
      var x = out.getContext('2d');
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, out.width, out.height);
      x.drawImage(src, 0, 0, tw, th);
      if (labelH) {
        x.fillStyle = '#ffffff'; x.fillRect(0, th, tw, labelH);
        x.fillStyle = '#111827'; x.font = 'bold 24px sans-serif'; x.textAlign = 'center';
        x.fillText(B('原图', 'Original'), tw / 2, th + 32);
      }
      TYPES.forEach(function (t, i) {
        var idx = i + 1;
        var col = idx % cols, row = Math.floor(idx / cols);
        var px = col * tw, py = row * (th + labelH);
        var sd = src.getContext('2d').getImageData(0, 0, tw, th);
        var cc = document.createElement('canvas'); cc.width = tw; cc.height = th;
        cc.getContext('2d').putImageData(simulateImageData(sd, t), 0, 0);
        x.drawImage(cc, px, py);
        if (labelH) {
          x.fillStyle = '#ffffff'; x.fillRect(px, py + th, tw, labelH);
          x.fillStyle = '#111827'; x.font = 'bold 22px sans-serif'; x.textAlign = 'center';
          x.fillText(tn(t), px + tw / 2, py + th + 30);
        }
      });
      try {
        out.toBlob(function (blob) {
          if (!blob) { toast(B('导出失败：浏览器未能生成 PNG（画布可能被污染或尺寸过大）', 'Export failed: the browser could not create the PNG (canvas may be tainted or too large)')); return; }
          downloadBlob(blob, 'cvd-8types-' + String(S3.name || 'image').replace(/\.[^.]+$/, '') + (isOriginal ? '-full' : '') + '.png', 'image/png');
        }, 'image/png');
      } catch (e) { toast(B('导出失败：' + ((e && (e.name || e.message)) || '未知错误'), 'Export failed: ' + ((e && (e.name || e.message)) || 'unknown error'))); }
    }

    if (mode === 'original' && S3.origW && (S3.origW !== S3.w || S3.origH !== S3.h)) {
      if (!S3.origUrl) { toast(B('当前图片没有可用的原图数据，无法按原始尺寸导出', 'No original image data is available for this picture')); return; }
      var im = new Image();
      im.onload = function () {
        var full = document.createElement('canvas');
        full.width = S3.origW; full.height = S3.origH;
        full.getContext('2d').drawImage(im, 0, 0, S3.origW, S3.origH);
        runExport(full, S3.origW, S3.origH, true);
      };
      im.onerror = function () { toast(B('原图重新载入失败，请改用当前处理尺寸导出', 'Could not reload the original image — use the processed size instead')); };
      im.src = S3.origUrl;
      return;
    }
    runExport(S3.srcCanvas, S3.w, S3.h, false);
  });

  function downloadBlob(data, filename, mime) {
    var blob = (data instanceof Blob) ? data : new Blob([data], { type: mime || 'application/octet-stream' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 400);
  }

  /* ============================================================
   * 7. PANE 4 · WCAG 对比度
   * ========================================================== */
  var S4 = { fg: [31, 41, 55], bg: [255, 255, 255], size: 'normal', fgInvalid: false, bgInvalid: false };

  function wcagThresholds(size) {
    if (size === 'large') { return { aa: 3.0, aaa: 4.5 }; }
    // WCAG 2.2 1.4.11 非文本对比度只有 AA 3:1，不存在 AAA 档 ⇒ aaa 置 null（表格显示「—」）
    if (size === 'ui') { return { aa: 3.0, aaa: null }; }
    return { aa: 4.5, aaa: 7.0 };
  }

  function c4SetStatus(msg) {
    var el = $('c4HexStatus');
    if (!el) return;
    el.textContent = msg || '';
    el.style.display = msg ? 'block' : 'none';
    var strip = $('c4Strip');
    if (strip) strip.style.opacity = msg ? '.45' : '';
  }
  // 两侧草稿有效性共同决定过期提示：任一侧 HEX 未完成/无效都保留警告，
  // 避免一侧输入合法就清空共用提示，而另一侧仍是无效草稿、计算沿用旧色。
  function __c4RefreshStatus() {
    var bad = [];
    if (S4.fgInvalid) bad.push(B('前景', 'foreground'));
    if (S4.bgInvalid) bad.push(B('背景', 'background'));
    if (bad.length) {
      c4SetStatus(B('HEX 未完成或无效：' + bad.join('、') + '；对比度结果仍是上一次有效颜色。',
        'HEX incomplete or invalid: ' + bad.join(', ') + '; the contrast result still reflects the last valid color.'));
    } else {
      c4SetStatus('');
    }
  }
  function renderWcag(skipHexWrite) {
    var fg = S4.fg, bg = S4.bg;
    if (!S4.fgInvalid) $('c4Fg').value = rgbToHex(fg[0], fg[1], fg[2]).toLowerCase();
    if (!S4.bgInvalid) $('c4Bg').value = rgbToHex(bg[0], bg[1], bg[2]).toLowerCase();
    if (!skipHexWrite) {
      if (!S4.fgInvalid) $('c4FgHex').value = rgbToHex(fg[0], fg[1], fg[2]);
      if (!S4.bgInvalid) $('c4BgHex').value = rgbToHex(bg[0], bg[1], bg[2]);
    }

    var strip = '';
    TYPES.forEach(function (t) {
      var f = simulate(fg, t.key, t.def), b = simulate(bg, t.key, t.def);
      strip += '<div title="' + esc(tn(t)) + B(' 对比度 ', ' contrast ') + wcagContrast(f, b).toFixed(2) + ':1" ' +
        'style="background:' + rgbToHex(b[0], b[1], b[2]) + ';display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:' + rgbToHex(f[0], f[1], f[2]) + '">' +
        esc(tn(t)) + '</div>';
    });
    $('c4Strip').innerHTML = strip;

    var th = wcagThresholds(S4.size);
    var h = B('<thead><tr><th>色觉类型</th><th>模拟后前景</th><th>模拟后背景</th><th>对比度</th><th>AA</th><th>AAA</th></tr></thead><tbody>',
      '<thead><tr><th>Color vision type</th><th>Simulated foreground</th><th>Simulated background</th><th>Contrast</th><th>AA</th><th>AAA</th></tr></thead><tbody>');
    var fails = [];
    var base = wcagContrast(fg, bg);
    h += '<tr><td class="k">' + B('原始设计（正常色觉）', 'Original design (normal vision)') + '</td><td class="cbs-mono">' + rgbToHex(fg[0], fg[1], fg[2]) +
      '</td><td class="cbs-mono">' + rgbToHex(bg[0], bg[1], bg[2]) + '</td><td><b>' + base.toFixed(2) + ':1</b></td>' +
      '<td class="' + (base >= th.aa ? 'good' : 'bad') + '">' + (base >= th.aa ? B('✓ 通过', '✓ Pass') : B('✗ 未过', '✗ Fail')) + '</td>' +
      (th.aaa === null ? '<td>—</td>' : '<td class="' + (base >= th.aaa ? 'good' : 'bad') + '">' + (base >= th.aaa ? B('✓ 通过', '✓ Pass') : B('✗ 未过', '✗ Fail')) + '</td>') + '</tr>';

    TYPES.forEach(function (t) {
      var f = simulate(fg, t.key, t.def), b = simulate(bg, t.key, t.def);
      var c = wcagContrast(f, b);
      var paa = c >= th.aa, paaa = (th.aaa !== null && c >= th.aaa);
      if (!paa) { fails.push(tn(t) + '（' + c.toFixed(2) + ':1）'); }
      h += '<tr><td class="k">' + esc(tn(t)) + '</td><td class="cbs-mono">' + rgbToHex(f[0], f[1], f[2]) +
        '</td><td class="cbs-mono">' + rgbToHex(b[0], b[1], b[2]) + '</td><td>' + c.toFixed(2) + ':1</td>' +
        '<td class="' + (paa ? 'good' : 'bad') + '">' + (paa ? B('✓ 通过', '✓ Pass') : B('✗ 未过', '✗ Fail')) + '</td>' +
        (th.aaa === null ? '<td>—</td>' : '<td class="' + (paaa ? 'good' : 'bad') + '">' + (paaa ? B('✓ 通过', '✓ Pass') : B('✗ 未过', '✗ Fail')) + '</td>') + '</tr>';
    });
    h += '</tbody>';
    $('c4Table').innerHTML = h;

    var sizeTxt = S4.size === 'large' ? B('大号文字（AA 3:1 / AAA 4.5:1）', 'large text (AA 3:1 / AAA 4.5:1)')
      : (S4.size === 'ui' ? B('非文字元素（AA 3:1）', 'non-text elements (AA 3:1)')
        : B('常规正文（AA 4.5:1 / AAA 7:1）', 'body text (AA 4.5:1 / AAA 7:1)'));
    var v = '';
    if (!fails.length) {
      v = '<div class="cbs-ok">' + B('✓ 在<b>全部 8 种色觉类型</b>下，这组前景/背景的对比度均达到 ', '✓ This foreground/background pair meets AA for ') +
        esc(sizeTxt) + B(' 的 AA 要求。', ' under all 8 types of color vision.') +
        (th.aaa !== null && base >= th.aaa ? B('且原始设计已达 AAA。', ' The original design also reaches AAA.') : '') + '</div>';
    } else {
      v = '<div class="cbs-warn"><b>⚠ ' + B('', 'AA fails for ') + fails.length + B(' 种色觉类型下未达 AA：', ' of the 8 types: ') +
        esc(fails.join('、')) + '</b><br>' +
        B('处理思路：① 拉开前景与背景的<b>明度差</b>（这是最有效的手段，色觉模拟主要压缩的是色相差异，明度差基本保留）；' +
          '② 若必须保留现有色相，可在文字外加描边或底色块；③ 不要仅靠颜色传达信息，配合图标或文字标签。',
          'How to fix: (1) widen the <b>lightness gap</b> between foreground and background — the most effective lever, ' +
          'since CVD simulation compresses hue differences while preserving most of the lightness difference; ' +
          '(2) if the hues must stay, add an outline or a solid backing plate behind the text; ' +
          '(3) never rely on color alone — pair it with an icon or a text label.') + '</div>';
    }
    $('c4Verdict').innerHTML = v;
  }

  $('c4Fg').addEventListener('input', function () { var c = hexToRgb(this.value); if (c) { S4.fg = c; S4.fgInvalid = false; __c4RefreshStatus(); renderWcag(); } });
  $('c4Bg').addEventListener('input', function () { var c = hexToRgb(this.value); if (c) { S4.bg = c; S4.bgInvalid = false; __c4RefreshStatus(); renderWcag(); } });
  $('c4FgHex').addEventListener('input', function () {
    var c = hexToRgb(this.value);
    if (c) { this.style.borderColor = ''; S4.fg = c; S4.fgInvalid = false; __c4RefreshStatus(); renderWcag(true); }
    else { this.style.borderColor = 'var(--danger)'; S4.fgInvalid = true; __c4RefreshStatus(); }
  });
  $('c4FgHex').addEventListener('blur', function () {
    var c = hexToRgb(this.value);
    if (c) { this.style.borderColor = ''; S4.fg = c; S4.fgInvalid = false; __c4RefreshStatus(); renderWcag(false); }
    else { this.style.borderColor = 'var(--danger)'; S4.fgInvalid = true; __c4RefreshStatus(); }
  });
  $('c4BgHex').addEventListener('input', function () {
    var c = hexToRgb(this.value);
    if (c) { this.style.borderColor = ''; S4.bg = c; S4.bgInvalid = false; __c4RefreshStatus(); renderWcag(true); }
    else { this.style.borderColor = 'var(--danger)'; S4.bgInvalid = true; __c4RefreshStatus(); }
  });
  $('c4BgHex').addEventListener('blur', function () {
    var c = hexToRgb(this.value);
    if (c) { this.style.borderColor = ''; S4.bg = c; S4.bgInvalid = false; __c4RefreshStatus(); renderWcag(false); }
    else { this.style.borderColor = 'var(--danger)'; S4.bgInvalid = true; __c4RefreshStatus(); }
  });
  // 尺寸变更只重算阈值，不回写 HEX 草稿（避免覆盖未完成输入），也不清除另一侧的过期提示。
  $('c4Size').addEventListener('change', function () { S4.size = this.value; renderWcag(true); });
  $('c4Swap').addEventListener('click', function () { var t = S4.fg; S4.fg = S4.bg; S4.bg = t; renderWcag(); });

  /* ============================================================
   * 8. PANE 5 · 安全配色生成
   * ========================================================== */
  var S5 = { base: [255, 107, 53], count: 5, mode: 'maxmin', result: null, baseHexValid: true };

  function buildCandidates() {
    var out = [];
    for (var h = 0; h < 360; h += 6) {
      for (var L = 0.32; L <= 0.88; L += 0.07) {
        for (var C = 0.06; C <= 0.20; C += 0.045) {
          var rgb = oklchToRgb(L, C, h);
          out.push(rgb);
        }
      }
    }
    return out;
  }
  var CANDIDATES = null;

  function precomputeLabs(rgbList) {
    // 返回 [{rgb, labs:[8 个 Lab]}]
    return rgbList.map(function (rgb) {
      var labs = TYPES.map(function (t) { return rgbToLab(simulate(rgb, t.key, t.def)); });
      return { rgb: rgb, labs: labs, L: rgbToLab(rgb)[0] };
    });
  }

  function minDeltaAcrossTypes(a, b) {
    var mn = Infinity;
    for (var i = 0; i < 8; i++) {
      var d = deltaE76(a.labs[i], b.labs[i]);
      if (d < mn) { mn = d; }
    }
    return mn;
  }

  function generateSafePalette() {
    if (!CANDIDATES) { CANDIDATES = precomputeLabs(buildCandidates()); }
    var baseItem = precomputeLabs([S5.base])[0];
    var n = S5.count;
    var chosen = [baseItem];

    for (var step = 1; step < n; step++) {
      var best = null, bestScore = -Infinity;
      for (var i = 0; i < CANDIDATES.length; i++) {
        var cand = CANDIDATES[i];
        var minD = Infinity;
        for (var j = 0; j < chosen.length; j++) {
          var d = minDeltaAcrossTypes(cand, chosen[j]);
          if (d < minD) { minD = d; }
        }
        var score;
        if (S5.mode === 'lightness') {
          // 明暗阶梯：优先保证与原集合的明度差 ≥ 18，其次看最小色差
          var minL = Infinity;
          for (var k = 0; k < chosen.length; k++) {
            var dl = Math.abs(cand.L - chosen[k].L);
            if (dl < minL) { minL = dl; }
          }
          score = Math.min(minL, 30) * 2 + minD;
        } else if (S5.mode === 'hue') {
          var spread = minD;
          var avgL = chosen.reduce(function (s, c) { return s + c.L; }, 0) / chosen.length;
          // 复核失败重做（367）：策略名「明暗分散」要求色差相同时偏向亮度远离已选均值，
          // 旧实现用减号反而偏向亮度接近，与文案方向相反。改加号使明暗真正分散。
          score = spread + Math.abs(cand.L - avgL) * 0.35;
        } else {
          score = minD;
        }
        if (score > bestScore) { bestScore = score; best = cand; }
      }
      if (best) { chosen.push(best); }
    }
    return chosen;
  }

  function renderSafe() {
    var out = $('c5Out');
    if (!S5.baseHexValid) {
      out.style.opacity = '.45';
      $('c5BaseStatus').textContent = B('基准 HEX 无效，生成已暂停；请先修正为 3 或 6 位 HEX。', 'Base HEX is invalid; generation is paused. Fix it to a 3- or 6-digit HEX first.');
      $('c5BaseStatus').style.display = 'block';
      toast(B('基准 HEX 无效，已暂停生成', 'Invalid base HEX — generation paused'));
      return;
    }
    out.style.opacity = '';
    $('c5BaseStatus').style.display = 'none';
    out.innerHTML = '<div class="cbs-loading">' + B('正在搜索最优配色…', 'Searching for the optimal palette…') + '</div>';
    setTimeout(function () {
      // 排队回调执行前基色可能已被清空：再次复核有效性，无效则中止，不用旧 S5.base 生成配色。
      if (!S5.baseHexValid) { return; }
      var chosen = generateSafePalette();
      S5.result = chosen;
      var hexes = chosen.map(function (c) { return rgbToHex(c.rgb[0], c.rgb[1], c.rgb[2]); });

      // 整体最小 ΔE
      var globalMin = Infinity, worstPair = null;
      for (var i = 0; i < chosen.length; i++) {
        for (var j = i + 1; j < chosen.length; j++) {
          var d = minDeltaAcrossTypes(chosen[i], chosen[j]);
          if (d < globalMin) { globalMin = d; worstPair = [hexes[i], hexes[j]]; }
        }
      }

      var h = '<div class="cbs-palrow">';
      hexes.forEach(function (hx, idx) {
        h += '<span class="cbs-palitem" style="padding-right:8px"><b style="background:' + hx + '"></b>' + hx +
          (idx === 0 ? ' <span style="color:var(--text-muted);font-size:10px">' + B('基准', 'base') + '</span>' : '') + '</span>';
      });
      h += '</div>';

      h += '<div class="cbs-bar"><span class="lbl">' + B('正常色觉', 'Normal vision') + '</span><span class="strip">' +
        hexes.map(function (x) { return '<i style="background:' + x + '"></i>'; }).join('') + '</span></div>';
      TYPES.forEach(function (t) {
        h += '<div class="cbs-bar"><span class="lbl">' + esc(tn(t)) + '</span><span class="strip">' +
          chosen.map(function (c) {
            var o = simulate(c.rgb, t.key, t.def);
            return '<i style="background:' + rgbToHex(o[0], o[1], o[2]) + '"></i>';
          }).join('') + '</span></div>';
      });
      h += '<div class="cbs-bar"><span class="lbl">' + B('灰度 / 打印', 'Grayscale / print') + '</span><span class="strip">' +
        chosen.map(function (c) {
          var o = simulate(c.rgb, 'achromatopsia', 1);
          return '<i style="background:' + rgbToHex(o[0], o[1], o[2]) + '"></i>';
        }).join('') + '</span></div>';

      var ok = globalMin >= 12;
      h += (ok ? '<div class="cbs-ok">' + B('✓ 该组配色在全部 8 种色觉类型下的<b>两两最小 ΔE = ', '✓ Across all 8 types, the <b>smallest pairwise ΔE = ') +
        globalMin.toFixed(1) + '</b>' + B('（阈值 12），最难分的一对是 ', ' (threshold 12); the hardest pair to separate is ') +
        '<span class="cbs-mono">' + worstPair[0] + '</span> ↔ <span class="cbs-mono">' + worstPair[1] + '</span>' + B('。', '.') + '</div>'
        : '<div class="cbs-warn">⚠ ' + B('当前约束下搜索到的最小 ΔE = <b>', 'Best search result under these constraints: smallest ΔE = <b>') +
        globalMin.toFixed(1) + '</b>' + B('（目标 12）。最难分的一对是 ', ' (target 12). The hardest pair is ') +
        '<span class="cbs-mono">' + worstPair[0] + '</span> ↔ <span class="cbs-mono">' + worstPair[1] +
        '</span>' + B('。可减少颜色数量、改用「明暗阶梯优先」策略，或换一个明度差更大的基准色。',
          '. Try fewer colors, switch to the lightness-ladder strategy, or start from a base color with a wider lightness range.') + '</div>');

      // 明度阶梯
      var ls = chosen.map(function (c) { return c.L; }).slice().sort(function (a, b) { return a - b; });
      var gaps = [];
      for (var q = 1; q < ls.length; q++) { gaps.push(ls[q] - ls[q - 1]); }
      var minGap = gaps.length ? Math.min.apply(null, gaps) : 0;
      h += '<div class="cbs-note">' + B('明度阶梯（L*）：', 'Lightness ladder (L*): ') + ls.map(function (v) { return v.toFixed(0); }).join(' → ') +
        B('　相邻最小间隔 ', '　smallest adjacent gap ') + '<b class="' + (minGap >= 10 ? 'cbs-pass' : 'cbs-fail') + '">' + minGap.toFixed(1) + '</b>' +
        (minGap >= 10 ? B('　✓ 转灰度后仍可区分', '　✓ still separable in grayscale')
          : B('　✗ 转灰度后会混淆，建议改用「明暗阶梯优先」策略', '　✗ will blur in grayscale — switch to the lightness-ladder strategy')) + '</div>';

      h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' +
        '<button class="btn btn-primary" id="c5Copy">' + B('复制 HEX', 'Copy HEX') + '</button>' +
        '<button class="btn" id="c5CopyCss">' + B('复制 CSS 变量', 'Copy CSS variables') + '</button>' +
        '<button class="btn" id="c5CopyJson">' + B('复制 JSON', 'Copy JSON') + '</button>' +
        '<button class="btn" id="c5Use">' + B('送入调色板分析', 'Send to palette analysis') + '</button>' +
        '</div>';

      out.innerHTML = h;

      $('c5Copy').addEventListener('click', function () { copyText(hexes.join(', ')); });
      $('c5CopyCss').addEventListener('click', function () {
        copyText(hexes.map(function (x, i) { return '  --cvd-color-' + (i + 1) + ': ' + x + ';'; }).join('\n'));
      });
      $('c5CopyJson').addEventListener('click', function () {
        copyText(JSON.stringify({ palette: hexes, minDeltaE8Types: +globalMin.toFixed(2) }, null, 2));
      });
      $('c5Use').addEventListener('click', function () {
        S2.colors = chosen.map(function (c) { return c.rgb; });
        $('c2Input').value = hexes.join('\n');
        renderPalette();
        Array.prototype.forEach.call(tabs, function (b, i) {
          b.setAttribute('aria-selected', i === 1 ? 'true' : 'false');
        });
        Array.prototype.forEach.call(document.querySelectorAll('.cbs-pane'), function (p) {
          p.classList.toggle('on', p.id === 'pane-palette');
        });
        toast(B('已送入调色板标签页', 'Sent to the Palette tab'));
      });
    }, 30);
  }

  function setC5Base(rgb, writeHex){
    S5.base = rgb;
    var hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
    $('c5Base').value = hex.toLowerCase();
    if (writeHex) { $('c5BaseHex').value = hex; $('c5BaseHex').style.borderColor = ''; }
    S5.baseHexValid = true;
    // 基色恢复合法后立即按新基色重算：清掉“生成已暂停”的过期外观，
    // 避免旧配色继续显示成当前结果。
    renderSafe();
  }
  $('c5Base').addEventListener('input', function () { var c = hexToRgb(this.value); if (c) { setC5Base(c, true); } });
  $('c5BaseHex').addEventListener('input', function () {
    var c = hexToRgb(this.value);
    if (c) { setC5Base(c, false); }
    else {
      S5.baseHexValid = false;
      this.style.borderColor = 'var(--danger)';
      $('c5BaseStatus').textContent = B('基准 HEX 未完成或无效，生成已暂停；下方结果仍是上一次配色。', 'Base HEX is incomplete or invalid; generation is paused and the result below is from the previous palette.');
      $('c5BaseStatus').style.display = 'block';
      $('c5Out').style.opacity = '.45';
    }
  });
  $('c5BaseHex').addEventListener('blur', function () {
    var c = hexToRgb(this.value);
    if (c) { setC5Base(c, true); }
  });
  $('c5Count').addEventListener('input', function () { S5.count = parseInt(this.value, 10); $('c5Countv').textContent = this.value; });
  $('c5Mode').addEventListener('change', function () { S5.mode = this.value; });
  $('c5Gen').addEventListener('click', renderSafe);

  /* ============================================================
   * 9. 初始化
   * ========================================================== */
  renderSingle();
  (function initP2() {
    S2.colors = parsePaletteText($('c2Input').value);
    renderPalette();
  })();
  renderWcag();
  renderSafe();

  // 语言切换后重渲染：tool-i18n 的短语翻译只处理 DOM，动态生成的内容需重建后再命中
  var _reTimer = null;
  document.addEventListener('toolbox:langchange', function () {
    clearTimeout(_reTimer);
    _reTimer = setTimeout(function () {
      renderSingle();
      renderPalette();
      renderWcag();
      renderSafe();
      if (S3.srcCanvas) { renderImagePane(); }
    }, 320);
  });
})();
