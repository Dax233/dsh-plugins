# tools

本目录放**跨设备可用**的维护脚本；仓库其余部分只做插件索引，不含插件源码。

| 脚本 | 用途 |
| --- | --- |
| `verify-installed.mjs` | 不启动 DSH，静态校验 profile 安装副本：依赖解析、包名/版本、`link:`/`file:` 目标、`cordis.patch.yml`、`main` 入口、`dsh.profile.bundles` 清单，以及按运行版本裁决 `engines.dsh` / DSH peers 兼容闸门（含 `compatibility.json` 豁免）。 |
| `asar-peek.py` | 极简 Electron ASAR 读取器（仅标准库）：`list` / `cat` / `extract`，用于在没有解包工具时检查 `app.asar`。 |

## verify-installed.mjs

```sh
node tools/verify-installed.mjs                 # 默认 desktop profile + G:\programs\DSH
node tools/verify-installed.mjs --json          # 机器可读
node tools/verify-installed.mjs --profile <dir> --asar <app.asar>
```

- 退出码 `0` = 全部通过；`FAIL` 指出缺失副本或未满足的闸门，`WARN` 是「已安装但未启用」的提示。
- 安装/升级插件或升级 DSH 之后运行一次即可覆盖「下次启动会加载什么」。

## asar-peek.py

```sh
python tools/asar-peek.py list  <app.asar> [prefix]
python tools/asar-peek.py cat   <app.asar> <path-in-archive>
python tools/asar-peek.py extract <app.asar> <outdir> [prefix]
```

Desktop 版把运行时放在 `app.asar` 里；原生工具（ls/cat/grep/node/pnpm）读不到，这个脚本用 Python 标准库直接解析头部与文件表。