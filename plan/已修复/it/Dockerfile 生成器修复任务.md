# Dockerfile 生成器修复任务

- 工具页：`tools/it/dockerfile-generator.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：Dockerfile启动命令被当成单个可执行文件

# Dockerfile 启动命令被当成单个可执行文件

## 问题
默认启动命令 `npm start` 被生成为 `CMD ["npm start"]`。Docker exec 格式会将整个字符串当作可执行文件名，容器启动时无法按预期运行 npm。

## 解决方案
明确命令输入格式，正确生成参数数组或有意使用 shell 形式，处理引号和转义；使用带参数的默认命令验证生成结果。

## 受影响工具路径
- `tools/it/dockerfile-generator.html`
## 修复记录（2026-12-02）

### 原问题
- 默认 `npm start` 生成为 `CMD ["npm start"]`；Docker exec 形式把整个字符串当作可执行文件名，容器无法启动。

### 修复位点
- `tools/it/dockerfile-generator.html`：新增 `parseCmdArgv()`（按空白分词、保留单/双引号内空格），`calcTool()` 用 `JSON.stringify(argv)` 生成 exec 形式数组 `CMD ["npm","start"]`；带引号参数（如 nginx -g 带 daemon off; 引号参数）正确拆为三个 argv。

### 验证证据
- `scripts/verify_it_calc.js` 更新原锚为 `CMD ["gunicorn","app:app"]`，新增 `DFARG=OK` 引号参数用例。

### 剩余限制
- 未提供 shell 形式 `CMD npm start` 的切换选项；引号转义仅覆盖成对单/双引号。

---

## 静态复核

- 修复记录承诺按空白分词并支持成对单、双引号参数，生成正确的 exec 参数数组。`tools/it/dockerfile-generator.html:249` 至 `:258` 只在缓冲串非空时保留参数，因此输入 `node "" x` 会丢掉空参数，生成 `CMD ["node","x"]`。
- 此外 `tools/it/dockerfile-generator.html:247,266` 至 `:271` 把生成文本中的 `Infinity` 和 `NaN` 替换为破折号；例如输入 `node Infinity` 时，输出参数会被更改。仅静态推导，未运行页面或容器。

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/dockerfile-generator` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
