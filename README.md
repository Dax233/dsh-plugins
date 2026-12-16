# DSH Plugins

DeepSeek Harness（DSH）插件目录。每个插件维护在独立仓库中；本仓库只做索引、安装说明与设计笔记，不再包含插件源码。

## 插件

| 插件 | 说明 | 安装 |
| --- | --- | --- |
| [Outbound Proxy](https://github.com/Dax233/dsh-outbound-proxy) | 让 DSH 出站 HTTP(S) 走本机代理（Clash / mihomo 等），端口跟随启动环境，插件行可单独覆盖 | `dsh plugin --profile desktop add github:Dax233/dsh-outbound-proxy` |
| [Desktop Notify](https://github.com/Dax233/dsh-desktop-notify) | Windows 原生通知：任务完成 / 需要提问 / 出错时弹 toast 并播放内置 ciallo 提示音 | `dsh plugin --profile desktop add github:Dax233/dsh-desktop-notify` |
| [Sidebar Browser Control](https://github.com/Dax233/dsh-sidebar-browser-control)（MIT） | 驱动 DSH **内置**右侧栏浏览器（用户看到的同一个 tab）：snapshot/click/type/scroll/screenshot、语义 ref、页内虚拟光标（不动用户真鼠标）、QA 动作（viewport/evaluate/metrics/theme 仿真/本地 preview）。**0.2.13 已适配 DSH 0.3.0-rc.2**：`sidebarRight.openTabs` 的 `tabId` 新形状（兼容旧 `id`）、不再调用只报告不展开的 `layout.openRightbar`；输入前保存/恢复聊天输入框焦点（webview 输入不再抢走 composer 焦点）；侧栏操作期间显示蓝色边框 + 单一切换钮「用户接管操作 / Agent 操作中 / 用户接管中」（接管后除 `status` 外的命令被拒，`status` 报告 `userTakeover:true`）；bridge 允许来源收紧为仅 `dsh-app://app`（去掉 opaque `null` origin）。前身为第三方 [dsh-agent-browser](https://github.com/guanhaisen/dsh-agent-browser)（MIT，0.1.0），本仓库在其基础上演进，165 项自测全过 | `dsh plugin --profile desktop add github:Dax233/dsh-sidebar-browser-control` |
| [Sidebar Control](https://github.com/Dax233/dsh-sidebar-control)（MIT） | 侧栏 Agent **控制平面**（0.2.1）：一个 `sidebar` 工具（`status` 层级树 / `open` browser·file·terminal·guide / `focus` / `close` / `expand`）+ 系统提示概览（渐进披露：概览只列 tab 与 browser URL，`expand {mode:text|elements|html}` 才拉内容与后续工具）。浏览器内容委托 `dsh-sidebar-browser-control`（expand 直接取页面文本）；file 预览走 `dsh-resource://file/session/<sid>/<path>`（相对路径按会话工作目录解析）并可回读文本片段；terminal 只负责可见打开并指向 `terminal_*`（会话身份桥接留 v0.2）；`open {kind:"browser"}` 在委托前补回 DSH Host origin 的显式隔离拒绝；0.2.0 起所有动作支持 `sessionId` 指向其他会话（status 只读；open/focus/close 会临时切到该会话执行再切回，回执注明；file 相对路径按目标会话工作目录解析；expand 文件/终端跨会话可用；浏览器内容读取与其他会话的浏览器 tabId 复用受 adopted 插件会话作用域限制，会明确说明而不是误读）；0.2.1 起对「已显示过、侧栏 store 仍 live」的会话直接写入其 store（status 标 `live-store`），完全不切屏；冷会话首次操作仍会短暂切屏（实测 switch 129–161ms），回执给出耗时；`switchView:false` 可禁止切屏（改为明确报错）；为什么首次切屏在插件侧无法消除、以及需要的上游 API 见其 `docs/upstream-sidebar-store.md`。已在本机 desktop profile 真机验证（live HMR 与一次冷启动） | `dsh plugin --profile desktop add github:Dax233/dsh-sidebar-control` |
| [Sidebar UX](https://github.com/Dax233/dsh-sidebar-ux) | 侧边栏增强（0.1.0）：右键会话/工作区行直接打开官方「…」菜单（复用宿主菜单，不复制），工作区菜单追加「在文件资源管理器中打开」（走宿主 `session.openWorkspacePath`），把会话拖进输入框插入真正的会话引用 chip（走官方 `insertReference` 通道，非裸文本） | `dsh plugin --profile desktop add github:Dax233/dsh-sidebar-ux` |
| [Chrome Bridge](https://github.com/Dax233/dsh-chrome-bridge) | 控制真实 Chrome（0.1.36）：后台标签、DSH Agent 标签组 ACL、UIA refs、动作回执、console/network 日志、iframe 观测与点击；CDP 视口/配色仿真、fullPage/clip/元素截图、networkIdle best-effort（忽略长连接类型）、命令串行化；`status` 带扩展侧窗口/标签组真实状态并提供 `windowState`（disconnected/unknown/windowless/no-agent-group/ready）、`usableWindows`、`lastError` 与对应 hint（关窗后不再误报可用）；无窗口 `newTab` 自建 focused 窗口并把标签入组（Chrome 156 `focused:false` 窗口分组怪癖已重试修复），空 tabs 自动重试并给 worker 陈旧诊断；标签组实时查询复用、同窗口重复组合并、关窗 saved group 风险回执 ；closed shadow DOM 可定位（snapshot 影子救援 + `find` 结构检索返回 rect/ref，screenshot/upload/type 走 backendNodeId 兜底）；`chrome detachAll` + **turn 收尾自动 detach**（最后一个运行中的 turn 结束后清掉 chrome.debugger 会话，调试提示条不跨轮残留；`DSH_CHROME_BRIDGE_AUTO_DETACH=0` 可关，Host 断连时扩展也自行 detach） | `dsh plugin --profile desktop add github:Dax233/dsh-chrome-bridge` |
| [Codex Bridge](https://github.com/Dax233/dsh-codex-bridge) | 桥接本机 Codex：线程清单 / 转录取读 / 无头投递任务 / goal 与活性监测（可对停滞线程补"继续"）；仓库另带离线 watch 告警脚本 | `dsh plugin --profile desktop add github:Dax233/dsh-codex-bridge` |
| [Delete Guard](https://github.com/Dax233/dsh-delete-guard) | 删除指令守卫（0.2.1）：shell 命令里出现删除动词时必须是唯一且顶层的单条语句；串联、管道、嵌套、`cmd /c`、`iex` 拒绝；`run_code` 内文件删除与 `node -e`/`python -c` 等解释器包装同样拦截 | `dsh plugin --profile desktop add github:Dax233/dsh-delete-guard` |
| [Provider Aliases](https://github.com/Dax233/dsh-provider-aliases) | 模型目录别名：一个内置 provider 目录挂多条凭据路由（多 OpenCode Go 套餐等），附「模型别名」设置面板，每条路由独立 Key 与思维档位 | `dsh plugin --profile desktop add github:Dax233/dsh-provider-aliases` |
| [Session Bridge (fork)](https://github.com/Dax233/dsh-session-bridge) | 跨工作区会话桥 fork（上游 MIT，0.9.2，已适配 DSH 0.3.0-rc.1）：按标题/工作区查找、读取任意会话，新增 `session_search_global` 全库正文检索；resume 会补齐模型路由（避免 `{{model}}` 装配错误，Cordis-safe）；工具面可切换（当前开放建会话/发消息/监控/归档等写操作），bundle patch 开启持久化全文索引 | `dsh plugin --profile desktop add github:Dax233/dsh-session-bridge` |
| [Swarm](https://github.com/Dax233/dsh-swarm) | 多代理蜂群协作（`/swarm` 技能手势）：共享消息看板四工具（`swarm` / `post_message` / `read_board` / `swarm_wait`）、自动拉起并绑定 DSH 子代理、右侧栏实时 **Swarm 看板**（生命周期遥测、@ 提及唤醒）；已实测 DSH **0.3.0-rc.1** | `dsh plugin --profile desktop add github:Dax233/dsh-swarm` |
| [Teamwork](https://github.com/Dax233/dsh-teamwork) | `/teamwork` 团队委托树编排 + 右侧栏实时 **Teamwork 委托树**面板（零额外端口、零后台轮询、按需同源加载），节点点击直达子会话；已实测 DSH **0.3.0-rc.1** | `dsh plugin --profile desktop add github:Dax233/dsh-teamwork` |
| [Boost](https://github.com/Dax233/dsh-boost) | `/boost` 多轮子代理编排技能手势（调研 → 编码 → 验证 → 汇报），纪律化门禁 + 技能幂等自安装，零端口/零面板；已实测 DSH **0.3.0-rc.1** | `dsh plugin --profile desktop add github:Dax233/dsh-boost` |
| [Preset Hotswitch](https://github.com/Dax233/dsh-preset-hotswitch) | 会话内热切换 Agent 预设：绕过官方「仅空白会话可切换」限制（`agentPresets.recompose` + `agent-preset/selected`），下一请求生效、重启保持 | `dsh plugin --profile desktop add github:Dax233/dsh-preset-hotswitch` |

> **DSH 0.3.0 注意**：0.3.0 起 `dsh-base` 在依赖里声明了 `@deepseek-ai/dsh-llm-pi-ai`，Provider Aliases 的同名覆盖包不再自动接管，需要在 profile 的 `cordis.patch.yml` 里禁用原行并按路径插入一份；迁移写法见 [升级文档](docs/upgrade-dsh-0.2.2-rc.1.md#9-增量022-rc5--030-rc1)。其余插件在 0.3.0-rc.1 下已逐个实测，0.3.0-rc.2 已整档案真机复验（含 sidebar-browser-control 0.2.13）；注意 0.3.0 起 profile 里钉版本的第三方包（如 rerun-turn / edit-turn / computer-use-win）需同步升级到声明接受 `^0.3.0-rc.1` 的版本，否则 bundle 会被版本门禁拒绝。

## 安装

前置：DSH Desktop 带插件管理器（0.2.2-rc.1 及之后，含 0.3.x），Windows 10/11。

```sh
dsh plugin --profile desktop add github:Dax233/dsh-outbound-proxy
dsh plugin --profile desktop add github:Dax233/dsh-desktop-notify
dsh plugin --profile desktop add github:Dax233/dsh-sidebar-browser-control
dsh plugin --profile desktop add github:Dax233/dsh-sidebar-control
dsh plugin --profile desktop add github:Dax233/dsh-sidebar-ux
dsh plugin --profile desktop add github:Dax233/dsh-chrome-bridge
dsh plugin --profile desktop add github:Dax233/dsh-codex-bridge
dsh plugin --profile desktop add github:Dax233/dsh-provider-aliases
dsh plugin --profile desktop add github:Dax233/dsh-delete-guard
dsh plugin --profile desktop add github:Dax233/dsh-session-bridge
dsh plugin --profile desktop add github:Dax233/dsh-preset-hotswitch
dsh plugin --profile desktop add github:Dax233/dsh-swarm
dsh plugin --profile desktop add github:Dax233/dsh-teamwork
dsh plugin --profile desktop add github:Dax233/dsh-boost
```

也可以直接在插件页添加对应 GitHub 地址；安装后重启 DSH Desktop。

### 安装自检

换机、批量升级或升级 DSH 之后，可先校验当前 profile 的安装副本（依赖 → 包名/版本/入口/`cordis.patch.yml`/bundle 清单/`engines.dsh` 门禁，含 `compatibility.json` 豁免），无需启动 DSH：

```sh
node tools/verify-installed.mjs               # 默认 desktop profile + G:\programs\DSH
node tools/verify-installed.mjs --json        # 机器可读输出
node tools/verify-installed.mjs --profile <dir> --asar <app.asar>
```

退出码 `0` = 全部通过；`FAIL` 行会指出缺失的副本或未满足的门禁，`WARN` 是「已安装但未启用」这类提示。

### Chrome Bridge 额外步骤

下载现成扩展包：[chrome-bridge 最新 Release](https://github.com/Dax233/dsh-chrome-bridge/releases/latest) 的 `dsh-chrome-bridge-v*.zip`，解压后在 `chrome://extensions` 开启开发者模式并 **加载已解压的扩展程序**。

> `.crx` 是自签名包，Chrome 稳定版不允许拖入安装（`CRX_REQUIRED_PROOF_MISSING`），仅用于企业策略/Chromium 开发版；日常安装请用 zip + Load unpacked。


1. 在 Chrome 打开 `chrome://extensions` → 开启开发者模式。
2. **加载已解压的扩展程序** → 选择 `dsh-chrome-bridge` 仓库的 `extensions/chrome-extension` 目录。
3. 打开扩展选项页，确认端口（默认 `47835`）与 token（默认 `dsh-chrome-bridge-local`）。

只有 **DSH Agent 标签组** 内的标签页可以被驱动；`newTab` 会自动入组，`attach` 是显式授权（把标签页拖出组即撤销）。

### 浏览器能力分工

两套浏览器能力，按用途选：

- **Sidebar Browser Control（`dsh-sidebar-browser-control`，主用，0.2.13）**：驱动 DSH **内置**右侧栏
  浏览器——用户看到的就是 Agent 操作的同一个 tab，启动快、原生历史、keepMounted。snapshot/click/
  type/scroll/screenshot 带语义 ref 与页内虚拟光标；QA 动作：`viewport`（真实重排）、`evaluate`、
  `metrics`、`emulate {colorScheme}`、`setContent`、`preview`（本地目录 tokenized 127.0.0.1 服务）、
  `qa`（宽×主题矩阵）。0.2.13 起输入前后保存/恢复聊天输入框焦点，侧栏有蓝色操作边框与
  「用户接管操作 / 归还给 Agent」单一切换钮（接管后仅 `status` 可用）。Desktop only，Host 半无 import。
- **Chrome Bridge（0.1.30+）**：真实 Chrome 标签页上的 CDP 仿真：`emulate
  {width,height,deviceScaleFactor,mobile,colorScheme}`、`screenshot {fullPage,clip,ref,format,quality}`
  （fullPage 临时拉高仿真视口再截，不用会挂死的 captureBeyondViewport）、`wait {networkIdle}`
  （忽略 WebSocket/EventSource/Ping 等长连接类型，超时 best-effort 返回 ok + warning）；
  扩展端命令串行化；会临时改变该标签显示，`reset`/`detach`/关标签自动复位，不是 CI/离屏方案。

**桌面壳边界（不是插件缺口）**：内置侧栏浏览器拿不到 CDP，所以真 DPR/媒体仿真与 HTTP 状态码不可用
（回执如实报真实 DPR/像素尺寸）；壳只放行 http(s) 导航并取消 `file:`，所以 `file://` 不可用；
插件没有 Electron 主进程权限，不做离屏/CI。需要真 DPR/fullPage 的验收走 Chrome Bridge 或外部 CDP。
壳按「loopback hostname + 当前 DSH Host 端口」整体 cancel guest 请求，所以内置浏览器打不开 DSH 自身
GUI；`dsh-sidebar-control` 的 `sidebar open {kind:"browser"}` 会在委托前返回显式隔离错误（含
`ERR_FAILED (-2)` 与 `setContent`/独立 `dsh web` 替代做法），直接用 `browser_navigate` 则仍会看到裸
`ERR_FAILED`。壳侧的 typed 原因、只读代理、按路径区分的策略仍是 DSH Desktop 上游 TODO。

### Codex Bridge 说明

需要本机已安装并登录 Codex（桌面版自带 CLI，或 `npm i -g @openai/codex`；登录态在 `CODEX_HOME` 下的 `auth.json`）。

插件只**读** Codex home（转录、goal 数据库、写者锁、automation 文件），不修改 Codex 会话、goal 或配置；驱动 turn 走 `codex exec` / `codex exec resume` 子进程，子进程不继承凭据类环境变量。无头执行没有人工审批通道，默认 `approval_policy=never`；`codex_liveness` 的自动补活默认关闭，需要配置 `allowNudge: true` 才生效。

仓库另带 `scripts/watch.mjs`：确定性的 relay 异常检查（rollout heartbeat / goals / automation / liveness），只输出告警，退出码 `0` 无告警 / `10` 有告警 / `2` 检查失败。它不持有定时器、不唤醒 DSH，需用 `--thread` 或 `watch.config.json` 指定线程（无内置默认值），再配合 DSH `schedule_create` 或任务计划实现"异常才介入"。

### Delete Guard 说明

插件挂在 `tools/pre-execute` 上：命令中出现删除动词（`Remove-Item`、`rm`、`del`、`rd`、
`[IO.File]::Delete` 等）时，只有**唯一且顶层的一条语句**才放行，其余组合在调用前被拒绝并返回原因。
0.2.0 起：`run_code` 代码文本里的文件删除 API 同样被拒绝（指引用独立 shell 删除），
`node -e` / `python -c` / `perl -e` / `ruby -e` / `php -r` / `deno eval` / `bun -e` 这类
「把删除藏在被求值字面量里」的包装也会被拒。

- 引号内字面量先掩码，路径里的 `a;b` 不会被误判成串联；但 `iex "..."`、解释器 `-c/-e` 这类会求值的场景会回查原文。
- 分析异常时 fail-open（放行），守卫自身出问题不会把会话卡死。
- `write`/`edit` 的覆盖写不在本插件范围（属编辑语义/文件观察策略层，没有「独立语句」等价物）。

### Provider Aliases 说明

一个包同时提供两半：同名扩展的内置 `@deepseek-ai/dsh-llm-pi-ai` 适配器（新增
`catalog` 别名能力）与「设置 → 模型别名」面板。安装后**重启 DSH Desktop**：

```sh
dsh plugin --profile desktop add github:Dax233/dsh-provider-aliases
```

它覆盖的适配器已与 DSH 0.2.1-rc.5 对齐（rc.3→rc.5 上游 `dsh-llm-pi-ai` 源码未变，
`tools/sync.mjs` 只更新 manifest/engines）；DSH 升级后仍按仓库 README 重跑
`tools/sync.mjs` 重新生成，并用 `node --test tests/manifest.test.mjs` 校验。

### Preset Hotswitch 说明

插件注册一个 Host 工具 `switch_session_preset`：官方切换入口只允许**空白会话**使用，
已开始的会话会被 registry 以 `agent-preset/locked` 拒绝；本插件改走公开的
`agentPresets.recompose()` 并写入 `agent-preset/selected` 事件，下一请求生效、重启后保持。
只作用于**调用该工具的会话**，不创建/删除预设；依赖宿主的 `agentPresets` 服务。
`recompose` 的契约自述"由调用方负责空白检查"，本插件刻意跳过该检查，属**实验性**用法，
DSH 升级后可能失效。

## 安全说明

- 浏览器控制插件的本机桥只监听 `127.0.0.1`（默认端口 `47834` / `47835`）。
- 鉴权：侧栏桥使用 `Authorization: Bearer`；Chrome 桥使用 WebSocket `hello` 帧 token；两者都校验 `Host`/`Origin`。
- 默认 token 仅用于本机零配置配对，可在扩展选项 / 环境变量中覆盖；不要把本机桥端口暴露到公网。
- 本目录仓库不包含密钥、代理凭据或个人路径。

## 设计笔记

本目录的 `research/`（同类方案调研、反馈分级、根因与真机验证记录）**只保留在本地**，不纳入
版本控制、不推送远端：里面会引用设备诊断、会话 id 与本机路径，公开会泄露本机信息。
仓库只发布插件索引、安装说明、平台边界与操作规范。

## DSH 平台坑（本轮实测，建议上游修）

1. **`dsh plugin add link:<path>` 不更新 `dsh.profile.bundles`**：只写 dependencies，插件静默不加载。
   `file:` 安装会更新 bundle，`link:` 不会 → 装完必须核对 `dsh.profile.bundles`（本仓库脚本/文档已注明）。
2. **运行中对 Host 插件 `remove`+`add` 会重复注册**：旧实例未卸载、新实例热加载 →
   `Agent resolver 已经注册` 启动失败；需重启清状态。
3. **运行中编辑 profile 的 `package.json` 会触发热重载**：服务图重建期间可能出现
   `typert gateway: session/follow: active Service "sessionController" is unavailable`；需重启恢复。
4. 结论：profile/插件安装变更一律「先改好 → 一次性重启」，运行中不 remove/add Host 插件、不编辑 profile。

## 开发

每个插件仓库独立开发与测试：

```sh
git clone https://github.com/Dax233/dsh-<plugin>.git
cd dsh-<plugin>
npm test
```

### 本机 profile 更换本地插件版本

桌面 profile 里的 `@local` 插件是 `file:` **复制安装**（不是软链）：改了仓库文件不会自动进安装副本，
同路径重跑 `dsh plugin add file:F:/github/<repo>` 只会输出 `Already up to date`。刷新方式：

```powershell
$dsh = 'G:\programs\DSH\resources\runtime\cli\bin\dsh.cmd'
& $dsh plugin --profile desktop remove @local/<pkg>
& $dsh plugin --profile desktop add file:F:/github/<repo>
# 然后重启 DSH Desktop；Host 插件与 client bundle 都只在启动时加载
```

`file:` 依赖的「内容变了但路径没变」不会触发 pnpm 重装，这是它按目录路径标识包的行为，不是插件问题。

## License

MIT





---

需要定制或类似工具？→ [工作说明与报价](https://github.com/Dax233/hire)
