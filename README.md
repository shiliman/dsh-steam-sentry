# Steam 哨兵（dsh-steam-sentry）

![Steam 哨兵封面](assets/cover.png)

Steam 工坊 mod 的「下载即检查」哨兵：盯着 Steam 工坊的下载/更新，先取回 mod 标题与所属游戏，再静态扫描刚下载的内容目录，发现可疑特征就弹一张 Windows 卡片，并把记录留在「设置 → Steam 哨兵」里。

69 秒介绍视频（中文旁白）在 [Releases](https://github.com/shiliman/dsh-steam-sentry/releases)，封面与社交预览图在 `assets/`。

## 它做什么

- **触发**：每 8 秒（可调）比对 `steamapps/workshop/appworkshop_<appid>.acf` 里每个项目的 `timeupdated`，同时检查 `workshop/downloads/<appid>/<pfid>/` 与 `workshop_log.txt` 的活动行。新订阅和版本更新都会触发。
- **开始下载就报**：`workshop/downloads/<appid>/<pfid>/` 一出现（Steam 正在接收文件），先弹一张蓝色「mod 开始下载」卡片，写明游戏、mod 名、位置与已接收字节；下载落定后再做完整扫描，出第二张结果卡片。设置页「正在下载」区会实时显示进度。
- **识别**：用 Steam 官方 `GetPublishedFileDetails` 接口取标题、文件大小、更新时间、是否被封禁；游戏名从 `appmanifest_<appid>.acf` 读。
- **扫描**（只读、不执行）：可执行/脚本后缀、图片文档外形 + 可执行后缀、`MZ`/`PK`/`7z`/`RAR` 魔数伪装、DLL/SYS 原生模块、脚本里的下载与执行命令（`Invoke-WebRequest`、`DownloadString`、`certutil`、`schtasks`、`mshta` 等）。文件数超过上限时只抽查。
- **报告**：Windows 卡片写明游戏、mod 名与 pfid、内容目录、文件数/体积、命中项；点卡片直接打开 mod 文件夹。DSH 里同时有告警列表与右下角浮层。

## 边界

- 默认只读：不下载、不删除 mod、不执行 mod 内容。
- **强制隔离（默认关）**：设置页「处置 → 强制隔离可疑文件」打开后，命中**高危**特征的文件会被移出该 mod 目录、放进插件目录的 `quarantine/<告警id>/`（保留相对路径），并在设置页列出可一键「恢复」。只有高危文件会被移动，DLL 等「需注意」项不动；该 mod 可能因此缺文件而失效，Steam 也可能重新下载把它补回来。
- 这是启发式筛查，不是杀毒引擎：没报警不等于安全，报警也不等于一定恶意，需要人看一眼。
- 首次启用会把现有 mod 记为基线，避免一装就刷几百条；之后的变化才报。

## 安装

1. 克隆或下载本仓库到任意本地目录（路径不要有中文更省事）。
2. 在 DSH 的插件管理里以该目录安装（或把目录链接进 profile 的 `node_modules`，再挂到 bundles）。
3. 重启 DSH（或热重载该插件），打开「设置 → Steam 哨兵」。
4. 第一次启用会先把现有 mod 记为基线，之后的新下载/更新才会报。

没有第三方依赖，不需要 `pnpm install`；`node >= 20` 只用于开发时的语法检查。

## 怎么用

- 设置页：DSH 左下角「设置 → Steam 哨兵」，是一块完整控制面板：
  - 状态总览：Steam 安装/库数量/进程、上次检测、已知 mod、待扫描、正在下载、告警数、当前提醒级别；
  - 运行控制：启用监测、检测间隔（5–120 秒）；
  - 提醒策略：下载开始卡开关、提醒级别（全部结果 / 需注意及以上 / 仅高危）、提示音、卡片停留、同一 mod 冷却（5–240 分钟）、免打扰时段（该时段内非高危不弹，记录照常）；
  - 扫描范围：单次扫描文件数上限；
  - 处置：强制隔离可疑文件开关、打开隔离区、隔离记录（每条可「恢复」）；
  - 正在下载：实时列出进行中的工坊下载与已接收字节；
  - 维护与测试：弹测试卡片、跑一次自检（假 mod）、清空告警、打开插件目录；告警记录列表（可点开 mod 文件夹）。
- 「跑一次自检」会在插件目录生成一个假 mod（伪装成 .jpg 的 exe、带下载命令的 .ps1、一个 DLL），走完整扫描链路并弹卡片，用来确认从检测到弹窗都通。
- 真正的告警卡片在右下角，点卡片直接打开那个 mod 的文件夹；关掉卡片后记录还在设置页列表里。

## 隐私与安全

- 扫描只在本机进行，不上传文件、目录、mod 列表或任何本地数据。
- 唯一的联网请求是 Steam 官方 `ISteamRemoteStorage/GetPublishedFileDetails`，只带公开的 Mod ID。
- 不执行 mod 内容；不修改 Steam 安装目录（开启「强制隔离」时只会移动该 mod 目录里被判定高危的文件到插件自己的 `quarantine/`）。
- 仓库本身不含 `state.json` / `settings.json` / 日志 / 隔离文件，这些都在 `.gitignore` 里。
- 这是一个启发式筛查工具，不是杀毒引擎，不能替代 Windows Defender / 沙箱。

## 目录

```
index.js        Host：轮询、VDF/ACF 解析、扫描、告警、Web API
client.js       设置页 + 应用内浮层
notify.ps1      Windows 卡片（纯 ASCII 脚本，文案走环境变量）
locale/         展示标题与描述
quarantine/     开启强制隔离后，被移出的可疑文件按告警 id 存放（含 quarantine.json 回执）
```

状态与设置写在插件目录下的 `state.json` / `settings.json`，日志在 `sentry.log`。
