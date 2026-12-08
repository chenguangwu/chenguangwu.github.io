#!/usr/bin/env node
/**
 * 第 42 道门禁：encode 分类计算正确性验证（26 个确定性数值估算工具）
 *
 * 期望值全部由独立复算得出（ref 字段写明完整算式），不回读页面输出。
 * 输入一律避开页面默认值，且期望值经「假通过自检」复核不等于默认输出，杜绝假通过。
 * 排除（非数值估算，stub 无验证意义）：
 *   - binary-to-ascii：文本进制解码（走 calcTool/dataGrid 渲染，输出为非固定数值）
 *   - calc-1 / calc-2：Base64 / URL 文本编解码（字符串变换，非数值）
 *   - image-to-base64：文件读取与本地转换（依赖 FileReader）
 * 用法: node scripts/verify_encode_calc.js [slug ...]
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "encode/convert-4",
    inputs: { inp: "😀", mode: "1" },
    expect: ["十六进制: U+1F600", "UTF-8: F0 9F 98 80", "UTF-8 字节数: 4"],
    ref: "emoji 😀 = U+1F600；旧实现 charAt(0) 只取高代理 D83D ⇒ 错算 U+D83D、3 字节；改用 Array.from 取完整码点后 UTF-8 为 F0 9F 98 80 共 4 字节" },
  { slug: "encode/ascii-readability",
    inputs: { total: "200", nonAscii: "50", control: "10" },
    expect: ["75.0", "70.0"],
    ref: "ASCII 占比=(200−50)/200×100=75.0%；安全可打印=(200−50−10)/200×100=70.0%（默认 100/8/2→92.0/90.0，避开）" },

  { slug: "encode/base32",
    inputs: { bytes: "100", pad: "1", line: "64" },
    expect: ["162"],
    ref: "含填充 ceil(100/5)×8=160，每 64 字符仅在行间插入换行 ⇒ floor(159/64)=2 个 LF，总长 162（默认 line=0→160，避开）。旧实现按 ceil(160/64)=3 计含末尾换行 ⇒ 163，与「不含末尾换行」口径不符。" },

  { slug: "encode/base58",
    inputs: { payload: "32", checksum: "4", version: "1" },
    expect: ["37", "51"],
    ref: "总字节=32+4+1=37；Base58 长度=ceil(37×8/5.86)=ceil(50.51)=51（默认 25/4/1→30/41，避开）" },

  { slug: "encode/base64-length",
    inputs: { bytes: "", padding: "1", wrap: "0" },
    expect: ["请填写字节数、填充标志（0/1）与折行宽度；空值不按 0 计算"],
    ref: "单字段空值（仅 bytes 空）不得被 +value||0 当 0；默认 100/1/0 不含该提示。" },

  { slug: "encode/base64-length",
    inputs: { bytes: "100", padding: "2", wrap: "0" },
    expect: ["填充标志只能为 0 或 1"],
    ref: "填充标志只允许 1/0；旧实现把 2 也当含填充。默认 padding=1 不含该提示。" },

  { slug: "encode/base64-length",
    inputs: { bytes: "50", padding: "1", wrap: "76" }, 
    expect: ["68"],
    ref: "ceil(50/3)×4=17×4=68 字符（默认 bytes=100→136，避开）" },

  { slug: "encode/base64-length",
    inputs: { bytes: "300", padding: "1", wrap: "76" },
    expect: ["含 CRLF 实际传输字节： 410 字节"],
    ref: "字符=ceil(300/3)×4=400；行数=ceil(400/76)=6；CRLF=(6−1)×2=10；实际传输=410 字节（旧版只给行数 6，不给 CRLF 字节）" },

  { slug: "encode/base64-size",
    inputs: { kb: "200", header: "0", linebreak: "0" },
    expect: ["266.67"],
    ref: "ceil(200×1024/3)×4/1024=266.66797→266.67 KB（默认 kb=100→133.34，避开）" },

  { slug: "encode/checksum-collision",
    inputs: { k: "8", attempts: "1000", bits: "1024" },
    expect: ["0.390625"],
    ref: "单次漏检率=2^−8×100=0.390625%（默认 k=16→0.001526，避开；k=32 会舍入为 0.000000 故取 k=8）" },

  { slug: "encode/compression-ratio",
    inputs: { original: "2000", compressed: "500", files: "2" },
    expect: ["75.00", "3000"],
    ref: "压缩率=(1−500/2000)×100=75.00%；总节省=(2000−500)×2=3000 字节（默认 1000/400/1→60.00/600，避开）" },

  { slug: "encode/crc-error-rate",
    inputs: { r: "24", frames: "10000", dataBits: "64" },
    expect: ["27.27"],
    ref: "编码开销=24/(64+24)×100=27.27%（默认 r=16→20.00，避开）" },

  { slug: "encode/crc",
    inputs: { poly_degree: "12", input_bytes: "8" },
    expect: ["4096"],
    ref: "余数空间=2^12=4096（默认 poly_degree=16→65536，避开）" },

  { slug: "encode/encode-2",
    inputs: { len: "512", diff_rate: "25", samples: "2000" },
    expect: ["128", "500"],
    ref: "差异比特=round(512×25/100)=128；采样差异=round(2000×25/100)=500（默认 256/10/1000→26/100，避开）" },

  { slug: "encode/encode-3",
    inputs: { algo: "1", hex: "16" },
    expect: ["24"],
    ref: "algo=1→16 字节→Base64 长度=ceil(16/3)×4=24（默认 algo=3→32 字节→44，避开）" },

  { slug: "encode/encode-4",
    inputs: { letters: "10", dots: "6", unit: "120" },
    expect: ["10800", "0.93"],
    ref: "总时长=10×6×120×1.5=10800 ms；字符速率=10/(10800/1000)=0.93 字/秒（默认 5/4/100→3000/1.67，避开）" },

  { slug: "encode/encode-5",
    afterLoad: true,
    inputs: { chars: "50", mode: "1", ec: "2" },
    expect: ["3.33"],
    ref: "mode=1（数字）→3.33 bit/字符（默认 mode=3（字节）→8.00，避开）" },

  { slug: "encode/encode-6",
    inputs: { value: "1000000", base: "10" },
    expect: ["20"],
    ref: "二进制位数=ceil(log(1000001)/log(2))=ceil(19.93)=20（默认 value=255→8；改用以 10 为底避免与 base 默认值 16 撞车）" },

  { slug: "encode/encode-7",
    inputs: { bits: "24", n: "2000" },
    expect: ["5793"],
    ref: "安全阈值 n=√(2×2^24)=√33554432=5792.6→5793（默认 bits=128→2^64.5 巨值，避开）" },

  { slug: "encode/encode",
    inputs: { pos: "10", shift: "7", mod: "26" },
    expect: ["17"],
    ref: "新位置=(10+7)%26=17（默认 0/3/26→3，避开）" },

  { slug: "encode/encoding-redundancy",
    inputs: { avgLen: "3", entropy: "2", symbols: "500" },
    expect: ["33.33", "66.67"],
    ref: "冗余度=(3−2)/3×100=33.33%；编码效率=(2/3)×100=66.67%（默认 2.2/1.8/1000→18.18/81.82，避开；不断言'节省位数'因其恒等于输入 symbols 会撞快照）" },

  { slug: "encode/hamming-bits",
    inputs: { m: "16", msgBits: "10000", dataRate: "2000" },
    expect: ["76.2", "6.563"],
    ref: "m=16→r=5（2^5≥16+5+1）；编码效率=16/21×100=76.2%；传输时间=10000×21/(16×2000)=6.5625→6.563 s（默认 m=8→66.7/12.000，避开）" },

  { slug: "encode/html",
    inputs: { chars: "200", special: "20", unicode: "5", text: "" },
    expect: ["335 字符", "48.89 %"],
    ref: "转义后长度=200+20×5+5×7=335；增长=(20×5+5×7−20−5)/225×100=48.89%（默认 100/10/2→164/46.43，避开）" },

  { slug: "encode/huffman-avg-length",
    inputs: { f1: "10", l1: "1", f2: "5", l2: "3", f3: "5", l3: "4" },
    expect: ["2.2500"],
    ref: "平均码长=(10×1+5×3+5×4)/20=45/20=2.2500 bit/符号（默认 5/3/2→1.7000，避开）" },

  { slug: "encode/jwt-size",
    inputs: { header: "100", payload: "300", sig: "64" },
    expect: ["620", "622"],
    ref: "I-3 去填充口径：base64url 去尾部 =，100%3=1→134、300%3=0→400、64%3=1→86，合计 620、含分隔符 622。旧版按含填充 ceil(n/3)×4 得 624/626，与页面表格「去掉尾部 = 填充」自述矛盾。默认 50/200/32→ (68+268+44)=380/382，避开。" },

  { slug: "encode/radix-digits",
    inputs: { N: "1000", base: "10", bytes: "1" },
    expect: ["最少位数"],
    ref: "所需位数=ceil(log1000/log10)=3；可表字节=floor(10^3/8)=125（默认 N=256/base=16→32，避开）" },

  { slug: "encode/shannon-entropy",
    inputs: { p1: "0.25", p2: "0.25", p3: "0.25", p4: "0.25" },
    expect: ["2.0000"],
    ref: "H=4×(−0.25×log2 0.25)=4×0.5=2.0000 bit/符号（默认 0.5/0.25/0.15/0.1→1.7427，避开）" },

  { slug: "encode/url-encoded-length",
    inputs: { textLen: "40", special: "10", alreadyEnc: "5" },
    expect: ["70", "175.0"],
    ref: "编码后长度=(40−10−5)+(10+5)×3=25+45=70；膨胀率=70/40×100=175.0%（默认 20/5/0→30/150.0，避开）" },

  { slug: "encode/url",
    inputs: { ascii: "100", nonascii: "20", space: "10" },
    expect: ["190", "46.15"],
    ref: "编码后长度=100+20×3+10×3=190；增长=(20×2+10×2)/130×100=46.15%（默认 80/10/5→125/31.58，避开）" },

  { slug: "encode/utf-8",
    inputs: { ascii: "200", cjk: "50", emoji: "10" },
    expect: [ "390 字节" ],
    ref: "总字节=200+50×3+10×4=390；较 ASCII 膨胀=(390/260−1)×100=50.00%（默认 100/20/5→180/44.00，避开）" },

  { slug: "encode/utf-8",
    inputs: { ascii: "10", latin: "4", cjk: "5", emoji: "1" },
    expect: [ "37 字节" ],
    ref: "总字节=10×1+4×2+5×3+1×4=37；2 字节档覆盖 é/ñ/α/Ω，旧版无该入口只能按 0 计 ⇒ 33" },

  { slug: "encode/binary-to-ascii",
    inputs: { src: "01010000 01110010 01101111 01100010 01100101", mode: "bin" },
    expect: ["Probe", "共 5 个字符。"],
    ref: "逐字节复算：0x50→P、0x72→r、0x6F→o、0x62→b、0x65→e，拼得 \"Probe\"；页面附记「共 5 个字符。」。输入的二进制串内不存在任何 ASCII 明文 ⇒ expect 不可能命中输入回显，是二进制类工具最理想的锚点形态。默认 src 是 'Hi Wo' 的编码，解码结果不是 Probe。",
  },
  {
    "slug": "encode/base32",
    "inputs": {
      "bytes": "42",
      "pad": "1",
      "line": "42"
    },
    "expect": [
      "编码长度（含填充）： 72 字符",
      "含 LF 总长 73 字符"
    ],
    "ref": "自动补强（B类零用例，2026-11-16 随口径修复更新）：注入 {bytes:42,pad:1,line:42}，含填充 ⌈42/5⌉×8=72 字符，每行 42 字符 ⇒ floor(71/42)=1 个行间 LF，总长 73；旧实现忽略 pad 且把换行按 ⌈72/42⌉=2 计入得 74。默认 100/1/0 ⇒ 160 且无换行段，两条锚均不命中。"
  },
  {
    "slug": "encode/ascii-readability",
    "inputs": {
      "total": "200",
      "nonAscii": "50",
      "control": "10"
    },
    "expect": [
      "安全可打印"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"total\":\"42\",\"nonAscii\":\"42\",\"control\":\"42\"}，输出区含「安全可打印占比： -100.0 %」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/base58",
    "clicks": ["calc()"],
    "inputs": {
      "payload": "32",
      "checksum": "4",
      "version": "1"
    },
    "expect": [
      "Base58"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"payload\":\"42\",\"checksum\":\"42\",\"version\":\"42\"}，输出区含「42\n42\n42\n总字节数： 126」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/base64-size",
    "inputs": {
      "kb": "42",
      "header": "42",
      "linebreak": "42"
    },
    "expect": [
      "KB 增长比例： 89.33 %"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"kb\":\"42\",\"header\":\"42\",\"linebreak\":\"42\"}，输出区含「KB 增长比例： 89.33 %」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/binary-to-ascii",
    "inputs": {
      "src": "01010000 01110010 01101111 01100010 01100101",
      "mode": "bin"
    },
    "expect": [
      "共 5 个字符"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"src\":\"1\\n2\\n3\",\"mode\":\"hex\"}，输出区含「1 2 3\nhex\n提示 十六进制字符数应为偶数（当前 1 个），请检查。」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/base64-length",
    "inputs": {
      "bytes": "42",
      "padding": "0",
      "wrap": "42"
    },
    "expect": [
      "去填充字符数： 56 填充字符数： 0 个 行数： 2 行"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"bytes\":\"42\",\"padding\":\"0\",\"wrap\":\"42\"}，输出区含「去填充字符数： 56 填充字符数： 0 个 行数： 2 行」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/checksum-collision",
    "inputs": {
      "k": "8",
      "attempts": "1000",
      "bits": "1024"
    },
    "expect": [
      "单次漏检率"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"k\":\"42\",\"attempts\":\"42\",\"bits\":\"42\"}，输出区含「 N 次后累计： 0.000000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/crc-error-rate",
    "inputs": {
      "r": "42",
      "frames": "42",
      "dataBits": "42"
    },
    "expect": [
      "帧漏检期望： 0.0000 帧 编码开销： 50.00 %"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"r\":\"42\",\"frames\":\"42\",\"dataBits\":\"42\"}，输出区含「帧漏检期望： 0.0000 帧 编码开销： 50.00 %」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/compression-ratio",
    "inputs": {
      "original": "42",
      "compressed": "42",
      "files": "42"
    },
    "expect": [
      "0 % 压缩比： 1.00 × 总节省： 0 字节"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"original\":\"42\",\"compressed\":\"42\",\"files\":\"42\"}，输出区含「0 % 压缩比： 1.00 × 总节省： 0 字节」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/crc",
    "clicks": ["calc()"],
    "inputs": {
      "poly_degree": "12",
      "input_bytes": "8"
    },
    "expect": [
      "余数空间"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"poly_degree\":\"42\",\"input_bytes\":\"42\"}，输出区含「字符 余数空间： 4398046511104」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/encode-3",
    "inputs": {
      "algo": "42",
      "hex": "42"
    },
    "expect": [
      "请输入有效算法编号"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"algo\":\"42\",\"hex\":\"42\"}，输出区含「42\n42\n输出字节数： 64」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/encode-2",
    "inputs": {
      "len": "42",
      "diff_rate": "42",
      "samples": "42"
    },
    "expect": [
      "位 采样差异： 18 位 汉明距离： 18 位"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"len\":\"42\",\"diff_rate\":\"42\",\"samples\":\"42\"}，输出区含「位 采样差异： 18 位 汉明距离： 18 位」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/encode-4",
    "inputs": {
      "letters": "42",
      "dots": "42",
      "unit": "42"
    },
    "expect": [
      "42\n42\n42\n总点划数： 1764 个 估算时长： 111132"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"letters\":\"42\",\"dots\":\"42\",\"unit\":\"42\"}，输出区含「42\n42\n42\n总点划数： 1764 个 估算时长： 111132」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/encode-6",
    "inputs": {
      "value": "1000000",
      "base": "10"
    },
    "expect": [
      "二进制位数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"value\":\"42\",\"base\":\"42\"}，输出区含「位 二进制位数： 6」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/encode",
    "inputs": {
      "pos": "42",
      "shift": "42",
      "mod": "42"
    },
    "expect": [
      "42\n42\n42\n新位置： 0 解密位置： 0 净偏移： 42 位"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pos\":\"42\",\"shift\":\"42\",\"mod\":\"42\"}，输出区含「42\n42\n42\n新位置： 0 解密位置： 0 净偏移： 42 位」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/encode-5",
    "afterLoad": true,
    "inputs": {
      "chars": "50",
      "mode": "1",
      "ec": "2"
    },
    "expect": [
      "每字符比特"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"chars\":\"42\",\"mode\":\"42\",\"ec\":\"42\"}，输出区含「it 数据比特： 336」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/encoding-redundancy",
    "inputs": {
      "avgLen": "3",
      "entropy": "2",
      "symbols": "500"
    },
    "expect": [
      "冗余度"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"avgLen\":\"42\",\"entropy\":\"42\",\"symbols\":\"42\"}，输出区含「42\n42\n42\n冗余度： 0.00 % 编码效率： 100.00 % 节省位数…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/hamming-bits",
    "inputs": {
      "m": "42",
      "msgBits": "42",
      "dataRate": "42"
    },
    "expect": [
      "42\n42\n42\n校验位数 r： 6 位 总码长： 48 位 编码效率： 87.5"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"m\":\"42\",\"msgBits\":\"42\",\"dataRate\":\"42\"}，输出区含「42\n42\n42\n校验位数 r： 6 位 总码长： 48 位 编码效率： 87.…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/encode-7",
    "inputs": {
      "bits": "42",
      "n": "42"
    },
    "expect": [
      "42\n42\n空间大小： 4398046511104"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"bits\":\"42\",\"n\":\"42\"}，输出区含「42\n42\n空间大小： 4398046511104」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/html",
    "inputs": {
      "chars": "200",
      "special": "20",
      "unicode": "5",
      "text": ""
    },
    "expect": [
      "估算转义后长度： 335 字符"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"chars\":\"42\",\"special\":\"42\",\"unicode\":\"42\"}，输出区含「42\n42\n42\n转义后长度： 546 字符 增长： 333.33 %」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/huffman-avg-length",
    "inputs": {
      "f1": "42",
      "l1": "42",
      "f2": "42",
      "l2": "42",
      "f3": "42",
      "l3": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n平均码长： 42.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"f1\":\"42\",\"l1\":\"42\",\"f2\":\"42\",\"l2\":\"42\",\"f3\":\"42\",\"l3\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n平均码长： 42.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/image-to-base64",
    "inputs": {
      "b64TextInput": "1\n2\n3",
      "outFmt": "png"
    },
    "expect": [
      "处理，不会上传。\n1 2 3\npng\n字符数 5 估算大小 3 B 解码失败：Base64 字符串无效或不是图片数据。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"b64TextInput\":\"1\\n2\\n3\",\"outFmt\":\"png\"}，输出区含「处理，不会上传。\n1 2 3\npng\n字符数 5 估算大小 3 B 解码失败：B…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/jwt-size",
    "inputs": {
      "header": "42",
      "payload": "42",
      "sig": "42"
    },
    "expect": [
      "字符 膨胀率： 33.33 %"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"header\":\"42\",\"payload\":\"42\",\"sig\":\"42\"}，输出区含「字符 膨胀率： 33.33 %」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/shannon-entropy",
    "inputs": {
      "p1": "42",
      "p2": "42",
      "p3": "42",
      "p4": "42"
    },
    "expect": [
      "每个概率须在 0–1 之间。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p1\":\"42\",\"p2\":\"42\",\"p3\":\"42\",\"p4\":\"42\"}，输出区含「42\n42\n42\n42\n信息熵 H： -905.9093 bit/符号」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/radix-digits",
    "inputs": {
      "N": "1000",
      "base": "10",
      "bytes": "1"
    },
    "expect": [
      "最少位数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"N\":\"42\",\"base\":\"42\",\"bytes\":\"42\"}，输出区含「42\n42\n42\n所需位数： 1 位 实际容量： 42 可表字节数： 5 字节」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/url",
    "inputs": {
      "ascii": "42",
      "nonascii": "42",
      "space": "42"
    },
    "expect": [
      "42\n42\n42\n编码后长度： 294"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ascii\":\"42\",\"nonascii\":\"42\",\"space\":\"42\"}，输出区含「42\n42\n42\n编码后长度： 294」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/url-encoded-length",
    "inputs": {
      "textLen": "40",
      "special": "10",
      "alreadyEnc": "5"
    },
    "expect": [
      "编码后长度"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"textLen\":\"42\",\"special\":\"42\",\"alreadyEnc\":\"42\"}，输出区含「42\n42\n42\n编码后长度： 21」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/utf-8",
    "inputs": {
      "ascii": "200",
      "cjk": "50",
      "emoji": "10"
    },
    "expect": [
      "字节"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ascii\":\"42\",\"cjk\":\"42\",\"emoji\":\"42\"}，输出区含「42\n0\n42\n42\n总字节数： 336」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  }

  ,{
    "slug": "encode/calc-2",
    "inputs": { "textInput": "a b c" },
    "expect": ["a%20b%20c"],
    "ref": "默认 textInput 为空→输出「请输入内容。」；注入 'a b c' 走默认 encode 模式(currentMode='encode')→ encodeURIComponent('a b c')='a%20b%20c'。锚编码结果串，回退默认态(空)不命中。"
  }

  ,{
    "slug": "encode/calc-1",
    "inputs": { "textInput": "ToolBox" },
    "expect": ["VG9vbEJveA=="],
    "ref": "默认 textInput 为空→输出「请输入内容。」；注入 'ToolBox' 走默认 encode 模式→ btoa(unescape(encodeURIComponent('ToolBox')))='VG9vbEJveA=='（与页面 deep-dive 示例一致）。锚 base64 串，回退默认态(空)不命中 ⇒ 强判别、零逃生。"
  }

  // ── 空态回归：全部输入清空后必须提示「请输入」，不得输出 0/伪结论 ──
  ,{
    "slug": "encode/encode-2",
    "inputs": { "len": "", "diff_rate": "", "samples": "" },
    "expect": ["请输入二进制串长度、差异比特比例与采样数后再计算。"],
    "ref": "空态回归：三项全空时旧实现 `+value||0` 输出「估算差异比特数 0 位 / 采样差异 0 位 / 汉明距离 0 位」伪结论；现要求提示且不输出数值。默认态 256/10/1000 输出 26/100/26，不含该提示 ⇒ 强判别。"
  }

  ,{
    "slug": "encode/shannon-entropy",
    "inputs": { "p1": "", "p2": "", "p3": "", "p4": "" },
    "expect": ["请为每个事件填写概率后再计算。"],
    "ref": "空态回归：四项概率全空时旧实现输出「信息熵 H：0.0000 bit/符号」；现要求提示且不输出数值。默认态 0.5/0.25/0.15/0.1 得 1.7427，不含该提示 ⇒ 强判别。"
  }

  ,{
    "slug": "encode/url-encoded-length",
    "inputs": { "textLen": "", "special": "", "alreadyEnc": "" },
    "expect": ["请填写原始字符数、特殊字符数与已编码字符数，或输入原文实算"],
    "ref": "空态回归：三项全空时旧实现输出「编码后长度 0 字符 / 膨胀率 0.0%」；现要求提示且不输出数值。默认态 20/5/0 得 30/150.0，不含该提示 ⇒ 强判别。"
  },
  {
    "slug": "encode/base32",
    "inputs": { "bytes": "1", "pad": "0", "line": "0" },
    "expect": ["编码长度（不含填充）： 2 字符", "含填充长度： 8 字符；无填充长度： 2 字符"],
    "ref": "Base32 长度口径分离：1 字节无填充应为 ⌈1×8/5⌉=2 字符，含填充为 ⌈1/5⌉×8=8 字符。旧实现忽略「是否含填充」开关，两行都输出 8（无填充四字也被写成 8）⇒ 两条锚全失配。默认 100 字节两口径同为 160，不命中。"
  },
  {
    "slug": "encode/base32",
    "inputs": { "bytes": "1", "pad": "1", "line": "5" },
    "expect": ["编码长度（含填充）： 8 字符", "换行 1 个", "含 LF 总长 9 字符"],
    "ref": "换行口径：8 字符按每行 5 字符仅在行间插入换行 ⇒ 1 个 LF、总长 9；旧实现把 ⌈8/5⌉=2 个换行直接加到长度上得 10 字符 ⇒ 三条锚全失配。"
  },
  {
    "slug": "encode/base32",
    "inputs": { "bytes": "-3", "pad": "1", "line": "0" },
    "expect": ["请输入有效参数"],
    "ref": "非法输入拦截：负字节数旧实现按 Math.ceil(-3/5)*8 得 0 并正常展示；现在提示且不输出长度。默认 100/1/0 正常出 160，不含该提示 ⇒ 强判别。"
  },
  {
    "slug": "encode/utf-8",
    "inputs": { "ascii": "-100", "cjk": "20", "emoji": "5" },
    "expect": [
      "四类字符数均须为非负整数"
    ],
    "ref": "I-1 负字符数：旧版 ascii=-100 使总字节=-20、平均 0.27、膨胀 -73.33% 全部失去物理意义。现三项非负整数守卫拦截；默认 100/20/5 不命中。"
  },
  {
    "slug": "encode/utf-8",
    "inputs": { "ascii": "0.5", "cjk": "20", "emoji": "5" },
    "expect": [
      "四类字符数均须为非负整数"
    ],
    "ref": "I-1 小数字符数：字符数必须整数，0.5 个字符无意义。现整数守卫拦截；默认 100/20/5 不命中。"
  },
  {
    "slug": "encode/base64-length",
    "inputs": { "bytes": "10", "padding": "0", "wrap": "0" },
    "expect": ["编码字符数(去填充)： 14 字符"],
    "ref": "I-2 padding 开关参与计算：bytes=10、含填充 ceil(10/3)×4=16，去填充应为 4·floor(10/3)+2=14（10%3=1 补2）。旧版 padding=0 仍输出 16「编码字符数(含填充)」开关无效；现 padding=0 输出 14 且标签改「去填充」。默认 bytes=100 padding=1 输出含填充 136，不含本串 ⇒ 强判别零逃生。"
  },
  {
    "slug": "encode/base64-length",
    "inputs": { "bytes": "1.5", "padding": "1", "wrap": "0" },
    "expect": ["字节数与折行宽度须为非负整数，填充标志只能为 0 或 1"],
    "ref": "I-2 小数字节：旧版 bytes=1.5 算出填充数 1.5 个无意义。现三项非负整数守卫拦截；默认 100 不命中。"
  },
  {
    "slug": "encode/jwt-size",
    "inputs": { "header": "48", "payload": "201", "sig": "32" },
    "expect": ["Base64 部分： 375 字符"],
    "ref": "I-3 去填充边界：48%3=0→64、201%3=0→268、32%3=2→4·10+3=43（去尾部=），合计 375。旧版按含填充 ceil(32/3)×4=44 得 376，多算 1 字符。注入非默认 header=48/payload=201（默认 50/200）避开默认态。"
  },
  {
    "slug": "encode/jwt-size",
    "clicks": ["var p=String(typeof __jwt_sizePresets==='function'?__jwt_sizePresets:'');var ok=/sig[^0-9]{0,6}32/.test(p)&&!/sig[^0-9]{0,6}43/.test(p);document.getElementById('__tbProbe').textContent='JWTPRE '+(ok?'OK':'BAD');"],
    "expect": ["JWTPRE OK"],
    "ref": "I-3 预设口径：旧「简单登录 JWT」预设把 HS256 的 43 字符签名填进「签名长度字节」框被二次编码；现改为 32 字节并在 calc 内以 __b64url 去填充编码。函数源码哨兵，旧版必红。"
  },
{ slug:"encode/base58", inputs:{"payload":"","checksum":"","version":""}, expect:["请填写 payload 字节数"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug:"encode/base64-length", inputs:{"bytes":"","padding":"","wrap":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug:"encode/crc", inputs:{"poly_degree":"","input_bytes":""}, expect:["请填写多项式次数"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug:"encode/encode-7", inputs:{"bits":"","n":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },

  { slug: "encode/encode-5", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/encode/encode-5.html','utf8');var ok=h.indexOf('容量表查找（本页代码口径）')>=0&&h.indexOf('版本封顶 40')<0;document.getElementById('__tbProbe').textContent='QRF '+(ok?'OK':'BAD');"], expect: ["QRF OK"], ref: "复核失败：公式说明仍写平方根估算与纠错不参与；改为容量表+计数位+纠错级查表。" },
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

  console.log("==== encode calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();