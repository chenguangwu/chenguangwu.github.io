# docker run 转 docker-compose修复任务

- 工具页：`tools/it/docker-run-converter.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：Docker运行命令转换丢失未知选项

# Docker 运行命令转换丢失未知选项

## 问题
解析器对不支持的选项静默跳过且不识别其参数，例如 `docker run --network host nginx` 可能将 `host` 当镜像、`nginx` 当命令；无参数选项也可能被静默丢弃。

## 解决方案
支持常见选项及其参数形式，对无法解析的选项停止生成或清晰列出未转换内容，避免产出误导配置；测试带值和无值选项。

## 受影响工具路径
- `tools/it/docker-run-converter.html`
## 修复记录（2026-12-02）

### 原问题
- docker run 转换 compose 时，未映射的未知选项及其取值可能被误判成镜像名或容器命令，丢失转换线索。

### 修复位点
- `tools/it/docker-run-converter.html` `parse()` 重写为 `VALUE_OPTS`/`FLAG_OPTS` 两张表；`--network`/`--net` 落入 `networks[]`、`--link` 落入 `links[]`；未映射的取值选项（`-w/--workdir`、`-u/--user`、`--entrypoint` 等）与未知选项连同其取值一并进 `unsupported[]`；输出段追加 `networks:` 列表与「未转换选项」警告 div。

### 验证证据
- `scripts/verify_it_calc.js` 新增用例 `docker run --workdir /app nginx:alpine`，期望同时命中 `image: nginx:alpine` 与 `--workdir /app`（取值不被误判为镜像）；既有 probe-web / nginx:alpine 用例仍通过， targeted verify 全绿。

### 剩余限制
- 未映射选项只列入手工补充警告，未生成等价 compose 字段；其余 docker run 变体（多镜像、healthcheck、cap-add 等）待真机复核。

---

## 本次静态复核失败

- 卡片承诺未映射选项列入手工补充警告。`tools/it/docker-run-converter.html:261,299-305` 将 `--privileged` 等已知无值选项直接跳过；输入 `docker run --privileged nginx` 时，`:328-337` 既不生成 `privileged` 字段，也不把该选项加入未转换警告，导致权限设置静默丢失。
- 仅依据源码静态推导，未运行项目代码或容器。

## 复核重做记录（2026-12-24，分片1 独立核实）

根因：`--privileged` 等已知无值选项被直接跳过，未生成 `privileged` 字段也未进入未转换警告，权限静默丢失。
修复：`tools/it/docker-run-converter.html` 将 `--privileged`/`--read-only` 映射为 `privileged: true`/`read_only: true`，剩余未映射 FLAG_OPTS 收入 `unsupported`。
验证：verify it/docker-run-converter 通过。
