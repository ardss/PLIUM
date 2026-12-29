# PLIUM（叠间）发行验收状态

更新日期：2026-12-29。**以下“历史验收”仅代表当时对应代码与安装包，不适用于新的精简分支。** 用户历史资料、备份与剪贴板内容不得上传公共仓库。


## 2026-12-29 — Public opt-in preview

- [v1.0.2-beta.1](https://github.com/ardss/PLIUM/releases/tag/v1.0.2-beta.1) is now public as an explicit prerelease; v1.0.1 remains the latest stable version. The release tag points to the exact frozen build source `d4ad526ebf1902344c18641a0d82e03922f6ed4a`, not the later QA-only code changes.
- The two published assets are the precise 136276197-byte unsigned installer (SHA-256 `8A8E87690DBCD7D45CDDA7009242F2176016CECABA4BA1C8CA93728CAFAB1FC0`) and its `.sha256` sidecar. GitHub's asset digest matched before and after publication. This manual-download preview intentionally omits `latest.yml` and blockmap; the stable automatic-update feed remains unchanged.
- [Windows quality CI](https://github.com/ardss/PLIUM/actions/runs/52478182949) passed on `3ca7057`, including typecheck, tests, dependency and license checks. The separately named, isolated QA installer additionally passed real install/upgrade/rollback/uninstall with synthetic DPAPI data. This is NOT acceptance of the production installer itself or native desktop clipboard/drag/tray/hotkey interactions. The maintainer authorized a preview with those remaining limitations disclosed, not a stable-release promotion.
- The website remains local source only, and points to stable v1.0.1 intentionally. No hosting/domain was configured or deployed. No daily user data, process, installation, or settings were changed.

## 2026-12-28 — Historical frozen-local candidate status (before publication)

- Public release remains v1.0.1; local candidate is 1.0.2-beta.1. Frozen build SHA `d4ad526ebf1902344c18641a0d82e03922f6ed4a`. Subsequent documentation and CI-only corrections do not change packaged runtime. Earlier candidates `66989c3` and `d58846b` are superseded.
- Exact installer SHA-256 `8A8E87690DBCD7D45CDDA7009242F2176016CECABA4BA1C8CA93728CAFAB1FC0`, 136276197 bytes. Packaged app.asar SHA-256 `D3426D32BC380E678441A7C042BCF46D837C02A70E848D99A2671A430A97DAF6`.
- 75 test files / 853 tests, typecheck, Electron-Vite, stable NSIS build and archive integrity, full official dependency audit (0 reported), runtime license review (25 packages), installer/update metadata and synthetic profile manifest/checksum refusal passed.
- Fixed a demonstrated updater trust-boundary regression: settings changes previously scheduled checks for upstream/missing feeds and unpackaged builds even though startup refused them. The three new regression tests failed before the fix and passed after; all 15 updater tests passed. Feed/metadata verification does NOT establish independently signed publisher integrity or installed update acceptance.
- Two fresh isolated source-store Electron profiles at this frozen source each persisted 600002 synthetic characters, v3 win-dpapi-v1 with one sidecar, were force-killed before Local State existed, and recovered exact hashes and lengths in separate cold processes. This is native store verification, not installed-app or drag-out acceptance.
- Actual interactive install/upgrade, rollback, native text/image/file drag, clear, tray/edge/Alt+C and cold login need a separate authorized interactive Windows session without clipboard sharing. No such session was available; the installed daily-use application and its data were not touched. These gates are NOT VERIFIED, not passed. The profile installer refuses if any PLIUM process is running; this guard was not bypassed.
- Installer is unsigned. Public release requires explicit approval after the remaining same-artifact gates.
- Local website source is under website/; final local browser rendering passed at 360px and 1440px, no broken local links/assets. It is not deployed and links only to the public release. The owner must confirm a publishing host/domain; canonical URL and sitemap require that host.

## Local branch consolidation (2026-12-16)

The active checkout uses local `main` as the only ongoing development branch.
It includes the verified development lineage and stays separate from the
published state: `origin/main` and release tags were not changed. Local
consolidation is not release approval; packaging audit and Windows candidate
acceptance still gate shipment.

Old feature and audit refs were verified in a private local Git bundle before
retirement. The current code retains two-state dock sizing, prior slider
position and keyboard navigation, start/end scrolling, and native plain-text
drag with its card ghost. The old experimental preview/Codex capture harness,
standalone animation timing variants and pre-fork histories were not merged
back into the current runtime.

## Historical: 2026-12-16 local development handoff (superseded)

- Canonical checkout: the active-project directory named `PLIUM`. The retired temporary worktree and the discontinued `clipvault` repository are not development locations.
- Unpackaged profiles and Chromium sessions are isolated from installed PLIUM. Runtime updater and compatible build-tool dependency fixes are included.
- Canonical Node and web type checks passed; 74 test files / 844 tests passed. Isolated source build, runtime licenses and production audit passed. No new installer or Windows UI/upgrade proof for this candidate.
- Local `main` and its remote-tracking baseline remain at `8ef654b`, the published v1.0.1 line. Toolchain audit remains a release blocker; do not publish from the development branch until the packaging chain is remediated and the same candidate passes Windows UI/data verification.

## 历史状态（2026-11-21，已由当前候选取代）

- **Windows A 已安装：** PLIUM `1.0.2-beta.1`，原有用户数据格式 `items.json v3 / win-dpapi-v1`。本次减法未替换它，也没有修改用户设置或自动更新渠道。
- **Windows B 源码候选：** `refactor/plium-minimal-runtime-20261121`，源自 `24e4e17`，追加删除无依据的源码字符串测试和修正安装脚本，尚未合并或推送。
- **设计决定：** 用户认为“补丁越加越多、加了再撤”的开发模式不合理，要求恢复上游稳定路径、禁止未经证实的防御和无效测试。具体执行规则见仓库根目录 `AGENTS.md`。
- **验收边界：** B 的类型检查、自动测试与构建只能说明源码有基本构建能力；A 上真实冷启动、鼠标触顶、折叠、托盘、快捷键、拖拽和数据恢复仍需用同一冻结候选验证。**不能因为没有编译错误就发布。**
- **2026-11-21 追加实证修复：** 经失败用例确认：启动后 3 秒内把更新模式改为关闭仍会触发旧启动检查；手动更新下载异常或缺少更新源时被吞掉，导致界面可能一直停留下载中。本地候选改为使用同一个可取消的更新检查计时器，并将下载错误传回渲染端、恢复错误状态。只变动原有更新路径，不添加全局恢复/重启机制。尚未实机验收。
- **2026-11-21 残余 5 组复核收敛：** 启动只保留单次导航、一次显示回调（`ready-to-show` / `did-finish-load` 二选一先触发），删除显示时重复 `setBounds`。显示器偏好修复：临时 RDP 虚拟屏/拔屏只做内存回退，**不会抹掉用户已选择的物理屏偏好**；真正识别回已保存物理屏后才更新会话 ID，删除“2 次找不到即重写设置”的计数逻辑。显式呼出 5 秒触达保护保留，因原先托盘到面板会在 250ms 内自动收起；删掉不必要的包装函数。原生缩窗 500ms 保留，因 CSS 1/3 行收缩动画需要先完成再缩原生窗口，否则被裁切。更新器保留来源校验、三档模式、单一定时器；简化异步检查的重复错误捕获和下载错误传播。**这些属于代码审查/模拟结果，未在 Windows A 桌面验收。**
- **发版状态：** 没有新的 PLIUM Release，旧的 `v1.0.1` 仍是之前已公开的正式版；本次源码精简及修复未构成新公开版本。

## 历史决策与验收记录（保留原证据）

## 决策与范围

- 首个自主版本为 `v1.0.0`，当前版本 `v1.0.1`。产品名 PLIUM / 叠间，AppID `com.ardss.plium`，用户目录 `%APPDATA%\plium`。继承上游 Apache-2.0 许可与署名，但不同步其版本或在线更新渠道。
- 用户于 2026-11-18 明确决定：**不等待公开代码签名**。允许未签名 Windows 安装包作为公开发行物；但必须在 README、GitHub Release 和安装说明中清楚提示：发行商可能显示“未知”、SmartScreen 可能拦截，用户应核对官方 GitHub 仓库和 SHA-256。**不宣称 Windows 或微软对该软件认证。**
- 只保持一个正式安装；不为每次修复重复发包；未经完整验收不得创建稳定 Tag 或发布 Release。
- 从 `v1.0.1` 起**在线更新启用**，但仅限 PLIUM 自有通道（`github ardss/PLIUM`，启动时校验 `app-update.yml`），且安装在应用不运行时（退出或用户点“重启安装”）执行。不检测桌面空闲，不自动重启。用户可在设置中选择自动 / 仅通知 / 关闭。

## 2026-11-19 v1.0.1 更新机制与合规记录

| 项目 | 值 |
|---|---|
| 源码构建提交 | `030fdb8`（此后 `ca48d04` 仅改 `scripts/release/install-local.ps1`，不参与打包） |
| 安装包 | `PLIUM-Setup-1.0.1.exe`，136,190,922 字节 |
| 安装包 SHA-256 | `AAA2F11E5EE0714CB2815FD9E2DB3C6729657F012A46649F1B663C6ED1190E4B` |
| 解包主程序 SHA-256 | `2DEE5BA351FE1E884FC238871CA96CBE7B41CD2408A8BB231758DBCC43EE36BC` |
| 更新元数据 | `latest.yml` version `1.0.1`，sha512 与安装包一致 |
| 打包内更新通道 | `app-update.yml` = `github` `ardss` `PLIUM` |
| 自动化 | 94 文件 / 986 测试通过；生产依赖审计 0；运行时许可证审计 25 包通过（2 个 MPL-2.0 已披露） |

Windows A `1.0.0` → `1.0.1` 实装，使用 `scripts/release/install-local.ps1`：

| 门禁 | 结果 | 证据 |
|---|---|---|
| 安装包 SHA-256 校验 | **PASS** | `AAA2F11E…` 命中期望值 |
| 静默安装 | **PASS** | NSIS `/S` 退出码 0，版本 `1.0.0` → `1.0.1` |
| 装前资料快照 | **PASS** | `%LOCALAPPDATA%\PLIUM\upgrades\<timestamp>` |
| 历史逐字节保全 | **PASS** | `items.json` SHA-256 装前与装后完全一致 |
| 关联文件保全 | **PASS** | `payloads` 56 / `images` 60 |
| 单主实例 | **PASS（手动复跑）** | 脚本内首启因执行环境注入 `ELECTRON_RUN_AS_NODE=1` 被当作纯 Node 而失败；清变量后由 explorer 启动：1 main + gpu + renderer，无重复。已修复脚本，见 `ca48d04` |
| 更新通道 | **PASS** | 安装目录内 `resources/app-update.yml` = `github ardss/PLIUM` |
| 打包完整性 | **PASS** | `app.asar` 含 532 个文件，其中 `electron-updater` 及其依赖 102 个；`out/main/index.js` 含编译后的更新逻辑 |
| 发布元数据一致性 | **PASS** | `node scripts/release/verify-release.mjs --dist dist-release --tag v1.0.1` 退出码 0；GitHub 侧 `latest.yml` 的 sha512 与本地安装包一致 |
| 界面功能 | **PASS** | 触顶展开显示卡片与搜索框（226 条）、清除按钮与设置入口；设置面板「行为」页可打开，分组含语言/登录启动/无痕/快捷键/剪贴板规则/历史容量/自动删除/更新 |

**关于更新模式的说明：** 本机 `settings.json` 中 `updateMode = off`（用户此前选择），因此 `v1.0.1` 不会发起任何更新请求——这是 `off` 档的承诺，不是故障。需要自动更新时在「设置 → 行为 → 更新」中改为「自动」或「通知」。

**说明：** 脚本首次运行报 `bad option: --hidden`，根因是执行环境注入了 `ELECTRON_RUN_AS_NODE=1`，不是产品缺陷；安装、备份与数据校验三步均已通过。该变量不可能出现在普通用户环境中，但脚本已在启动前主动清除，避免在 Electron 开发终端里复现。

**尚未验证（不作为已通过）：** 真实的“下载新版本 → 退出安装”端到端升级（需要等到 `v1.0.2` 存在时才能自然发生）；1.0.0 用户不会收到更新提示。

## 2026-11-19 Windows A v1.0.0 实装与验收记录

构建产物（Windows B 构建，Windows A 实装，两端哈希一致）：

| 项目 | 值 |
|---|---|
| 源码提交（构建来源） | `eed31d1a43b54f689d84ab5f99b96fda107e68ca` |
| `main` 合并提交 `402c265` | 树 `c6fb39b1`，与 `eed31d1` 树**完全相同**，`electron/ src/ shared/ tests/ package*.json` 零差异 |
| GitHub CI | run `44438535764`（`eed31d1`）success；run `44466752298`（`402c265`）见下方 |
| 安装包 | `PLIUM-Setup-1.0.0.exe`，135,865,270 字节 |
| 安装包 SHA-256 | `8BDFE46F6A21E0BB8BE5C4B5ECCFD72DCC6C9D627239C531C0D825424A34CC93` |
| 解包主程序 SHA-256 | `90CBBBF6274BC47D1C26CF781BFDF31A7102C923A8BAE5FA9057BF92D069ABF0` |
| 签名 | `NotSigned`（用户已接受，见决策） |

Windows A 执行结果（双显示器）：

| 门禁 | 结果 | 证据 |
|---|---|---|
| 安装包与旧 EXE 哈希预检 | **PASS** | 脚本首段 `hash.installer` / `hash.oldExe` 均命中预期值 |
| 静默安装 | **PASS** | NSIS `/S` 退出码 0 |
| 安装后版本与哈希 | **PASS** | 版本 `1.0.0`，EXE SHA = `90CBBBF6…` |
| 单主实例 | **PASS** | 1 个主进程 + gpu/renderer/utility 子进程，无重复主实例 |
| 用户数据零丢失 | **PASS** | 停机稳定态 `items.json` SHA `BEA0515F…`；安装后、启动后、持续运行 10 分钟均未变；`payloads` 55 / `images` 60 数量不变 |
| 装前备份 | **PASS** | 独立全量快照 `PLIUM-preinstall-snapshot-20261119-131606`（220 文件）；09:59 备份刷新为 221 文件 |
| 开机自启 | **PASS** | Run 项唯一：`"…\PLIUM.exe" --hidden` |
| 卸载项 | **PASS** | 仅 `PLIUM 1.0.0` 一条 |
| 双屏顶部呼出 | **PASS** | 触顶后展开于副屏 `(2560,-340)-(6400,1820)` 顶部居中，窗口 `(3484,-340)-(5479,28)` |
| 折叠 / 展开 / 移开收起 | **PASS** | 折叠态为细横条；展开态与折叠态像素差 19.764%；移开自动收起 |
| Alt+C 呼出与关闭 | **PASS** | 展开态与触顶展开**逐像素一致**（差值 0.000%） |
| 托盘左键 | **PASS** | 展开态与触顶展开逐像素一致 |
| 托盘右键菜单 | **PASS** | 真实右键溢出托盘图标，菜单为 `无痕（暂停捕获）` / `悬停触发（悬停时打开）` / `贴附到` / `显示器` / `退出 PLIUM` |
| 托盘双击 | **PASS** | B 环境从未测出，本次 A 补齐：双击后与展开态逐像素一致 |
| 不抢前台焦点 | **PASS** | 窗口 `exStyle = 0x08280028`，含 `WS_EX_NOACTIVATE`；展开前后前台窗口（Edge）未变 |
| 隐藏启动与冷启动 | **PASS（有保留）** | `--hidden` 正常进入托盘；首帧加载出现一次停滞，经有界重试后完成（约 29 秒） |

**尚未在 A 逐项复核（不作为已验收）：**

- 真实拖出到外部应用（文本 / 图片 / 文件）；B 环境 10/10 合成用例通过，A 未复跑。
- 清除未置顶内容的确认交互。
- 回滚实测：完整备份与 beta.3 安装包均已就位，但未执行真实回滚。
- 注销/重启后的冷登录自启（需一次真实登录周期）。

**测试环境限制（必须如实记录）：** 本次验收在受管执行环境下进行，该环境会拦截应用派生的部分子进程（`reg.exe` 被策略拒绝、Chromium 网络服务子进程被终止），导致 renderer 首帧加载不稳定、需重试后才渲染。改用 `explorer.exe` 拉起后应用渲染与交互均正常。**这既不能当作产品缺陷，也不能当作“任意环境冷启动都健康”的证明。**

## 证据台账

| 门禁 | 结果 | 具体证据 |
|---|---|---|
| Windows B 自动化 | **PASS（当前提交）** | 本地 TypeScript、93 文件 / 967 个 Vitest 测试与 Electron-Vite 构建，全退出码 0（`v1.0.0`）；`v1.0.1` 为 94 文件 / 986 测试。`eed31d1` 的 GitHub CI `44438535764` success。 |
| Windows B 隔离 IPC | **PASS** | 10/10 合成数据测试：文字/图片/文件导入、一行⇄三行高度 210⇄522px、置顶保留、清理与删除；合成验收记录 `cdp-synthetic-e2e-result.json` 保存在本地私有证据库。 |
| Windows B 真实触顶 | **PASS（会话连接时）** | 真鼠标触顶部居中区后 DOM `is-open=true`，鼠标移开复原 `is-open=false`。 |
| Windows B 真实 Alt+C | **PASS（会话连接时）** | Windows 键盘事件两次呼出/关闭；DOM 状态逐次验证。 |
| Windows B 托盘左键 | **PASS** | Win11 真实隐藏托盘图标物理左键呼出，renderer `is-open=true`。 |
| Windows B 托盘右键 | **PASS** | 真实右键 Windows 11 溢出托盘图标，截图可见菜单项。证据 `tray-rightclick-after.png`。 |
| Windows B 托盘双击 | **未测（已在 A 补测）** | B 的 RDP 会话断开导致真实鼠标无法到达目标图标；该项在 Windows A 已按上表通过。 |
| 长文本强退恢复 | **PASS** | 85,028 字符合成文本，DPAPI 落盘后强杀主进程再启动，SHA-256 完全一致（`ED94FCBA…`）。证据 `forced-exit-verify.json`。 |
| 生产依赖安全 | **PASS** | 官方 npm production audit = 0；开发链 picomatch advisory 由 `scripts/audit-dependencies.mjs` 显式例外治理，生产与新增未知风险继续 fail closed。 |
| Git 历史敏感信息 | **PASS（扫描覆盖）** | Gitleaks v8.30.1 扫描 339 个历史提交，0 发现，退出码 0；不能等价宣称绝无安全风险。 |
| 公开签名 | **用户接受风险，非阻断** | 程序与安装包未签名；须明确告知下载用户，不能表示受微软信任；不启用自动更新。 |

## 发行范围与剩余工作

P0（已完成）：最终源码提交与 CI/依赖审计；冻结版号和安装包 SHA；Windows A 同一版本实装、数据保全、双屏呼出、Alt+C、托盘左/右/双击、隐藏启动。

P0（结转下一期，不阻断首版）：Windows A 真实拖出到外部应用、清除确认交互、真实回滚演练、真实注销重启后的自启。

P1：公开后的 OCR、智能搜索、分组拖拽、代码签名。~~自动更新通道~~ 已于 `v1.0.1` 交付（自有通道 + 退出时安装）。

**GO 规则：** 相同源码与二进制的关键验收通过、发布文档一致后允许以“未签名公开版”发版；签名本身不阻断。未满足的核心交互或数据安全门禁仍不得直接标记稳定已验收。参见 [发行制度](RELEASE-POLICY.md) 与 [Issue #18](https://github.com/ardss/PLIUM/issues/18)。
