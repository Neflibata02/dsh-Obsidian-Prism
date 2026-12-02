# Facet 项目状态与决策记录

> 这份文件是给"下一个会话"看的。会话日志会消失，这里保留结论、源码依据和待办。

最后更新：2026-12-02

## 一、交付物

`facet-theme/`（包名 `@local/facet-theme`，版本 **0.2.0**），源码拆分在 `src/` 下，通过 `npm run build`（`build.mjs` + `esbuild`）打包为独立闭包 `facet-theme/client.js`（`window.__ModuleLoader__.load({ id: '@local/facet-theme', factory(require) { ... } })`）。Host 半为空（`index.js` 只有空 `apply`），全部逻辑在客户端。

- v0.1 内容：4 套明暗配色（`ctx.theme.register`）+ 4 套强调色层 + 3 档圆角层 + 设置 → 通用里一行「皮肤」。
- v0.2 现行内容（2026-12-02 审计并修复 B 类缺陷后）：
  - **三档光学磨砂（关闭 / 标准 / 强化）**（`src/glass.js`）：仅对 Facet 配色生效；通过 token 通道与可逆 `<style data-facet-glass="1">` 提供弹出菜单毛玻璃高光、底部环境弥散光（强化档叠加底部 56% 淡出静态微点阵）、输入框常态 1px 镜面边与聚焦/忙碌棱镜流光循环，支持 `prefers-reduced-motion` / `prefers-reduced-transparency`。
  - **上下文水波试管（可一键开关）**（`src/vial.js`）：接管 dock 的 shipped `usage` 药丸（同 id + `priority: -1`），带双层正弦液波、四段 `oklab` 压力色、高压（`>76%`）上升气泡与中文 Portal 弹层；无 `contextWindow` 时降级为可点击「总量 · 缓存命中」药丸按钮并保留 Portal 明细查看；关闭开关可即时恢复原生 `usage` 药丸。
  - **像素伙伴（可一键开关）**（`src/pet.js`）：`conversation.composer.dock` 独立条目（`id: 'facet-pixel-pet'`），原创 24×24 `crispEdges` 水晶像素精灵，跟随品牌色与 `idle`/`waiting`/`thinking`/`tool`/`streaming`/`error` 状态机，支持点击弹跳与 ErrorBoundary 兜底。
  - **推理档位分段按钮**（`src/reasoning.js`）：挂在 `conversation.input.model.options`，模型具备 `>=2` 个 `reasoning.efforts` 时渲染一键切档分段胶囊。
  - **首页 WebGL2 3D 扫光与流动极光（可一键开关）**（`src/hero-gl.js`）：通过官方 `conversation.hero.frame` 根级 HOC（`id: 'facet-hero-stage'`）仅在空白主页挂载；单画布双 Pass GLSL ES 3.00（细密等宽字符矩阵 + 顶部淡出无缝衔接 + 多频流动地平线极光/焦散光带 + 2.1s 对角棱镜扫光 + 宽幅光标柔光晕 + 140×44 透视 3D 点阵波面），交互期满帧、平息后降频至 ~24fps 轻量极光呼吸，页面不可见/`prefers-reduced-motion` 自动 0fps 停帧，离开主页或关闭开关即时释放 GL 上下文（`WEBGL_lose_context`），WebGL2 不可用时静态 Canvas 2D 无报错降级。
  - **首页轻量 Studio 活跃概览与热力图（可一键开关与折叠）**（`src/heatmap.js`）：同挂于 `conversation.hero.frame`，直接消费官方根级标准属性 `useSessions` 与 `useWorkspaces`，支持工作区筛选、`全部 / 30 天 / 7 天` 窗口切换、4 项本地 KPI 汇总（会话活跃/归档数、活跃与连续天数、总 Token 用量明细、缓存命中率）及近 26 周热力图（带月/周坐标、格子上方暗色悬浮气泡、方向键导航与矮窗自动折叠）。
- 偏好存 `localStorage['facet-theme:prefs']`，启动时重放，切回「跟随宿主」与卸载均无残留。

安装链核验（2026-12-01 13:04–13:05）：

- `~/.dsh/profiles/desktop/package.json` → `link:/Users/fu/Project/ObsidianPrismDSH/facet-theme`
- `node_modules/@local/facet-theme` 软链指向新路径
- 插件管理器日志：13:04 卸载旧路径 → 13:04 从新路径重装成功
- DSH 主进程 13:05:00 启动，即当前 GUI 是带插件启动的，不是热更残留

## 二、已验证的宿主契约（带源码位置）

路径前缀：`/Applications/DeepSeek Harness.app/Contents/Resources/app.asar/dsh/node_modules/@deepseek-ai/`
（ASAR 内，用 `ELECTRON_RUN_AS_NODE=1 "$DSH_NODE_EXECUTABLE"` + `fs` 读）

| 结论 | 依据 |
|---|---|
| 插件用到的 41 个 `--dsw-*` token 全部存在 | `dsh-client-ui-theme/src/styles/*.css` 逐名比对 41/41 |
| 六档半径是 4/8/12/16/20/28 | `dsh-client-ui-theme/src/styles/base.css:18-23` |
| `ThemeDefinition.tokens` 是 `Record<string,string>`（纯值） | `dsh-client-ui-theme/src/client/index.ts` 的 `ThemeDefinition` |
| `overrideTokens` 要求每个 token 给 `{light,dark}` 成对 | 同上，`ThemeTokenOverrides` |
| `body[data-ds-dark-theme]` 由 `colorScheme` 决定，与主题 id 无关 | `dsh-client-ui-theme/src/client/index.ts:78` |
| 第三方 theme id 不落盘，`setTheme` 只对 light/dark/system 写设置 | `client/index.ts` 的 `setTheme()` 中 `isThemePreference(id)` 分支 |
| 内置"外观"行写死三个方块，不会列插件主题 | `dsh-client-ui-theme/src/client/AppearanceRow.tsx:31-35` |
| 侧栏拖动只在工作区内排序 | `dsh-client-ui-workspace/src/client/rows/WorkspaceBrowser.tsx:578`（注释：Session drag never leaves its browser-local account） |

## 三、三处落点更正（推翻早期判断）

1. **`usage` 药丸不是上下文水位。** `dsh-client-ui-chat/src/client/chat/StatsPills.tsx:296-347` 的 `UsagePill` 读 `tokenUsage` 投影，显示全日志 token 总量 + 缓存命中率，弹层是 input / cacheRead / cacheWrite / output 四行。真正的上下文环是 `ContextMeter`，它**不在 dock 列表里**——`dsh-client-ui-conversation/src/client/skeleton/InputBar.tsx:596-601` 硬编码在同一 dock 容器里、无条件渲染：`{activity ? null : <ContextMeter .../>}`。
   → 替换 `usage` 药丸换不掉那个环；要让环消失只能遮蔽 `conversation.composer.bar`（`shadows-shipped-ui`），对换皮插件不值得。

2. **`conversation.input.model.options` 是模型弹窗里的菜单行**，不是内联控制区。目录原文："Session options appended after model and reasoning controls in the root menu"，当前占用者是 agent-team 开关。滑块放这儿会长在弹出菜单里。真正的内联座位：`conversation.input.right`（工具行右簇、模型选择器正前方）、`conversation.input.left`、`conversation.input.dock`（输入框上方整宽，适合宽滑轨）。

3. **`conversation.input.model.label` 可用且好用**：owner props 带 `placement: 'trigger' | 'menu'` 与 `selected`，水晶化可以只做 trigger、菜单行保持干净。

## 四、验收与已知缺陷

**已验收（2026-12-01，用户实测）：** 设置 → 通用出现"皮肤"一行；点配色后整站变色。
（强调色层与圆角层尚未逐项单独确认，只确认了配色切换。）

**v0.1.1 已修：** 点"跟随宿主"不还原。原实现里 `syncPalette()` 对 `auto` 直接 return，没有任何代码把主题写回去。现改为：切到插件配色前先 `rememberHostPreference()` 记住 `getTheme().preference`，`setPalette('auto')` 时 `restoreHostPreference()` 用 `setTheme()` 写回（对内置 id 会落盘，下次启动也是宿主的样子）。2026-12-01 15:16 已重装。**已实测（2026-12-01，用户确认）：** 刷新窗口 → 点"黑曜" → 点"跟随宿主"，无需刷新即回到宿主原本的明暗。

**v0.2 试管（2026-12-01 16:39 / 16:44 用户确认）：** dock 原生 `usage` 药丸被试管接管（32%，与原生环一致）；点开弹层为中文（上下文已用 33% / ~329.1K / 1M / 系统提示 / 工具 / 对话 / 输入 1.3M / 缓存读 46.1M / 输出 195.1K / 总用量 47.6M · 缓存命中 97%），**全部验证通过**。仅"无 contextPressure 降级路径"无数据可测。

**不可修、只能说明：** 插件主题激活时，原生"外观"行三个方块全不高亮——`snapshot.preference` 是 facet id，而 `AppearanceRow.tsx` 只认 light/dark/system。这是该 API 的固有代价。

## 五、许可边界（已定）

上游 Obsidian Prism 是 `GPL-3.0-only` + NOTICE 附加条款。本项目走 **方案 A：干净重写**——只搬设计数值（色号、半径尺度、交互参数），不复制任何上游 CSS/JS/美术。因此本插件许可独立、可闭源、无署名义务。

## 六、待办

1. ~~v0.1.1 修"跟随宿主"不还原~~ —— 已完成（见第四节）。
2. ~~v0.2 上下文试管~~ —— **已重新启用并升级为水波试管 + 设置页一键开关**（`src/vial.js` / `src/index.js`）：关闭开关即移除 `priority: -1` 遮蔽条目，无缝恢复原生 `usage` 药丸；无 `contextWindow` 降级分支现已改为可点击按钮并复用 Portal 明细弹层。原生硬编码 `ContextMeter` 环仍保留在输入栏（不遮蔽 `conversation.composer.bar`）。
   数据源：`useProjection('contextPressure')` / `useProjection('contextBreakdown')` / `useProjection('tokenUsage')`。
   **t 文案（2026-12-01 15:2x 已核实，原判断有误）**：dock 的标准 props 不带 `t`，但**注册时传 `locale: '<ns>'` 就会注入 `t`**——shipped 的 `client-ui-chat` 注册 activity/usage 药丸正是 `locale: NS`（`dsh-client-ui-chat/src/client/apply.ts:341-350`），`agent-team` 的 TeamModeToggle 同样用 `PropsLocale`。插件先 `ctx.locale.register('<ns>', { zh, en })` 再注册即可；`inject:` 选项也可同时用。
   **portal（2026-12-01 15:2x 已核实）**：`react-dom` / `react-dom/client` 是平台 seed 词，插件工厂里 `require('react-dom').createPortal` 直接可用，**不需要**写进 `dsh.client.external`。依据：shell bundle `dsh-web-frontend/dist/assets/index-*.js` 的 `staticModules` 表 = react / react/jsx-runtime / react-dom / react-dom/client / @deepseek-ai/cordis / zod / @tanstack/react-virtual / dsh-client-store / ui-slots / ui-primitives / ui-dockkit。`external` 只用于声明"依赖别的插件包的行"，seed 词不走它。
3. **v0.2 推理档位**：**已上线并修复状态滞留与对比度**（`src/reasoning.js`）——座位 `conversation.input.model.options`，数据走 `ctx.get('modelDirectories')` → `directoryFor(sessionId)` 的 store；档位来自 `model.reasoning.efforts`。选中项前景改用 `--dsw-alias-label-primary-foreground`，提交成功及外部切档/切会话后清空 `draft` 乐观态。
4. **v0.2 像素伙伴 & 三档光学磨砂**：**已上线**（`src/pet.js`、`src/glass.js`）。其余待规划的 C 类特性（切工水晶模型胶囊 `conversation.input.model.label`、像素宠迁往 `conversation.input.dock` 右上角栖息、侧栏选中亮条等）详见 `facet-theme/docs/EFFECT_AUDIT.md`。
5. **待实机补充验证**：macOS Electron 桌面端原生侧栏 vibrancy 叠层、带真实模型凭据时的推理档位点击切换与在线 SSE 流式状态流转。首页功能的 Web 热卸载验证见第十二节。

## 七、备注

- DSH 不支持把已有会话移到另一个工作区：会话归属存在 `~/.dsh/storages/workspace.json`，创建时固定；拖动只做区内排序；会话菜单只有 pin/rename/fork/copy/archive/delete；Agent 侧无对应工具。本会话因此只切了工作目录（`/Users/fu/Project/ObsidianPrismDSH`），侧栏仍归在 `default-workspace` 分组下。
- 排查期间把 app.asar 解包到 `/tmp/dsh-asar`（约 100 MB 只读副本）用于核对源码；**2026-12-01 15:20 已删除**，需要时按第二节的方式重新解包。

## 八、2026-12-01 16:11 启动崩溃与恢复（重要）

**现象**：重启 DSH 后 web 启动审计连续失败两次（16:11:03 / 16:11:13，pid 11440/11472），错误：

```
Error: web boot: 1 required entry did not activate
@deepseek-ai/dsh-client-ui-chat (required): loading
```

随后 DSH 执行原生恢复 `DesktopProjectManager.disableAllPlugins()`（`app.asar/lib/main.js` 的 `sanitizeProfile`）：把 `cordis.patch.yml` 备份为 `cordis.patch.yml.bak-1796112677035`，并把 `package.json` 的 bundles 重置为模板——第三方插件全部被禁用。所以恢复后"皮肤"行消失，zotero / session-manager / 实验插件也都不在。

**时间线**：16:09:54 给 `client.js` 加了 v0.2 探针（注册 dock `usage` id + `locale` + 三个 projection 诊断文本）→ 16:11 两次重启崩溃 → 16:11:17 恢复后成功启动（无插件）。

**因果判断（未证实）**：崩溃信息只点名 chat（required 基线条目），**没有**点名 facet-theme。shell bundle 的审计源码显示 required 集合只有 7 个基线包（client-modules / api-session-controller / ui-renderer / ui-layout / ui-session / ui-chat / ui-sidebar），**第三方插件未激活只会 warning、不会 fatal**。所以：探针是时间上唯一变量，但崩溃不是"facet-theme 自身失败"直接造成的。最可能是探针让**同一 combo batch** 里的模块没能全部注册（整批停在 loading，chat 又是 required，于是 fatal），但尚未证实。

**已处置**：
- 探针整段撤回，`client.js` 回到 v0.1.1（25,969 字节 / 643 行，`node --check` 通过，无 probe 残留）。
- 从备份恢复 `cordis.patch.yml`（15,406 字节，含 bailian providers / ui-theme / presets / ptc-runtime）与 `package.json` 的 bundles（14 个，含 facet-theme）——**下次启动生效**。
- 当前运行中的 DSH 仍是"插件禁用"状态（pid 11524，16:11:17 启动）；恢复前的 profile 另存于 `/tmp/dsh-profile-backup-*`。

**下次启动前必须知道**：
- 若再次出现同样 fatal，DSH 会再次执行恢复（再备份、再重置）；备份在 profile 目录 `cordis.patch.yml.bak-*`。
- 临时关插件：把 `package.json` 的 `dsh.profile.bundles` 只留 `@deepseek-ai/dsh-base` 与 `@deepseek-ai/dsh-web-app`。

**探针进度（最终）**：
- v2（新 id `facet-probe`、纯静态、无 locale / 无 hooks / 不替换）→ 16:28 用户确认出现，dock 注册通道安全。
- v3（同 id，加 `useProjection` 读三个投影）→ 16:29 数据齐全：`contextPressure{projectedTokens,pressureTokens,contextWindow}` / `contextBreakdown{systemTokens,toolsTokens,messageTokens}` / `tokenUsage{...}`。
- v4（真实试管视觉 + portal 弹层 + 动态翻译，仍新 id）→ 16:31 用户确认，视觉与数据都对。
- v5（改回 shipped `usage` id）→ 第一次静默失败（同 priority 冲突被 try/catch 吞掉），加 `priority: -1` 后 **16:44 用户确认：原生药丸消失、试管显示 32%**。
- 结论：16:11 的崩溃与"dock 注册"无关；locale 选项、react-dom portal、priority 遮蔽三项均已实测通过。

**v0.2 重做探针的安全规则**：
1. 先用**新 id**（如 `facet-probe`）验证注册通道，**不要**直接替换 shipped `usage` id；通道确认后再单独试替换。
2. 探针代码独立成块，失败可整段删除（本次即如此回滚）。
3. 改完 `client.js` 不要立刻重启，等 client bundle 重新生成稳定后再启动（本次崩溃发生在改完 69 秒后重启，组合竞态无法排除）。
4. 定位确认前，不要同时改 `locale` 与 slot 两处。

## 九、slot 替换语义（试管的关键更正）

**结论**：dock 里想接管 shipped 条目（如 `usage` 药丸），必须 **同 `name` + 同 `id` + 更低 `priority`**；同 priority 会直接抛错。

源码依据（shell bundle `dsh-web-frontend/dist/assets/index-*.js` 内的 slot 注册器）：

```
list slot "<name>" already has an entry with id "<id>"
  at priority <n> — register at a different priority to shadow it (lowest renders)
```

- 冲突判定：`kind === 'list'` 时按 `(id, priority)` 查重，命中即 throw。
- 渲染规则：同 id 的多条里 **priority 最低者渲染**，其余被遮蔽。
- 正确写法是 `priority: -1`（或更小），不是"复用 id 就会覆盖"。slot 目录里那句 "reusing a shipped id puts you in THAT cell and replaces it" 会误导：它没说同 priority 会抛。
- 这个错误放在 try/catch 里会被吞掉，表现是"原生条目还在、插件条目不出现、也不报错"——v5 第一次就是这样。

**试管实现清单**（client.js）：
- `VIAL_NS = 'facet-theme'`：`ctx.locale.register(VIAL_NS, COPY)` + 注册时 `locale: VIAL_NS`，宿主注入 `t`；宿主没注入时回退插件自己的 `translator(ctx)`。
- 翻译必须**每次取词重读 locale**（`translator` 原来在 apply 时读一次，读到默认 en 就固定成英文了）。
- 试管：`contextPressure.projectedTokens ?? pressureTokens` / `contextWindow` → 水位百分比；`contextBreakdown` 三段按占比分色；`tokenUsage` 进弹层。
- 弹层 `createPortal(panel, document.body)`（react-dom 是 seed 词）；Esc / 外点关闭；`position: fixed` + `getBoundingClientRect` 定位。
- 降级：没有 `contextPressure` 时退回「总量 · 缓存命中」文本；连 `tokenUsage` 都没有时渲染 null（与原生一致）。
- 样式用组件内 `<style>`（`VIAL_CSS`），不碰宿主 document。

**验证结果**：弹层中文与数据已在 16:39 由用户实测确认；仅"无 contextPressure"降级路径当前会话测不到。

**弹层/菜单不变色（2026-12-01 16:5x 定位并修）**：activity 药丸与上下文环的弹层在 macOS 上背景写死为 `--dsw-specific-menu: rgba(248,249,250,.94)` / `rgba(48,49,54,.94)`（`design-platform.css` 的 `html[data-platform='darwin'] body` 规则），**不吃** `--dsw-menu-surface-fill`，所以插件只覆盖 menu-surface-fill 时弹层保持宿主默认色。修法：四套配色的 token 里各加一条 `--dsw-specific-menu`（inline 覆盖优先于那条平台规则）。以后新配色也必须带这条。
另：`--dsw-alias-separator-primary` 在宿主 CSS 里查不到定义，弹层里的分隔线实际不生效，不用管。

---
## 十、只读探测：毛玻璃/光影挂载点 + 像素宠状态数据源（2026-12-01）

> 方法：只读解包 `app.asar` 到 `/tmp/probe`（tsx/ts/css 源码），逐条核对选择器与 token 消费点；**未修改 `client.js`**。路径前缀均为 `/Applications/DeepSeek Harness.app/Contents/Resources/app.asar/dsh/node_modules/@deepseek-ai/`。

### 10.1 结论先行

- 插件能安全写的通道只有一条：**`document.body` 上的 `--dsw-*` 自定义属性**（`ui-layout/src/client/theme-presenter.ts:69-92` 把 `snapshot.active.tokens` 写进 body 的 inline style）。这也意味着卸载/切回宿主主题时会逐条 removeProperty，天然可清除。
- 宿主**没有开放全局样式注入**：没有"往 head 插一段 CSS"的官方入口。因此"给侧栏 / 主对话区 / composer 卡叠 `backdrop-filter`"没有受支持通道——只能改宿主 CSS 选择器（属于 DOM 注入，违反本项目 AGENTS.md 的"禁止 DOM 暴力注入"）。
- 有 token 通道的只有三样：**填充色**（各区域各自的 fill token）、**描边/阴影**（elevation 三件套 + border 系列）、**菜单类表面的模糊**（`--dsw-menu-backdrop-filter`）。

### 10.2 四个区域的挂载点矩阵（token + 语义属性）

| 区域 | 表面填充 token | 描边/阴影 | 模糊 | 语义属性（宿主内部） | 源码 |
|---|---|---|---|---|---|
| 侧边栏 | `--dsw-specific-sidebar-fill` | `--dsw-elevation-stroke-color`（默认 `--dsw-alias-border-l4`） | **无**（macOS 是原生 vibrancy，不是 CSS blur） | `html[data-platform='darwin']`（tint/wash 只在该分支生效）、`[data-sidebar-drawer]` | `ui-sidebar/src/client/SidebarRoot.module.css:19`；`ui-layout/src/client/AppFrame.module.css:136`；`ui-theme/src/styles/design-platform.css:486-512` |
| 主对话区 | `--dsw-alias-bg-base` | 同上 | **无** | `[data-conversation-region="chat"]`、`[data-conversation-scroll]` | `ui-conversation/src/client/skeleton/ConversationRoot.module.css:7`；`ConversationContent.tsx:196` |
| composer 卡片 | `--dsw-specific-input-major` | 该规则把 `--dsw-elevation-stroke-color` 重绑为 `--dsw-alias-border-l2`；阴影 `--dsw-elevation-soft` | **无** | `[data-composer-seat]`（含 `data-conversation-region="composer"`）、`[data-composer-dock]` | `ui-conversation/src/client/skeleton/InputBar.module.css:60-71`；`ConversationContent.tsx:185`；`InputBar.tsx:596` |
| 弹层 / 菜单 | `--dsw-specific-menu`（macOS 被两条平台规则写死成 rgba，必须单独覆盖） | 阴影 `--dsw-elevation-prominent`；描边重绑 `--dsw-alias-border-l1` | `--dsw-menu-backdrop-filter`（默认 `blur(40px) saturate(150%)`） | `[data-menu-material]`（暗色下把描边重绑 l3） | `ContextMeter.module.css:52-63`；`chat/stat-dialog.module.css:16-19`；`TodoPanel.module.css:25`；`QueueDock.module.css:44`；`gradient-shadow-text.css:17-40` |

补充：`[data-composer-dock]` 是 dock 容器（我们插槽的父节点）；`[data-chat-motion]` 是流式动画范围；`html[data-ds-theme-source]` 记录当前主题来源（`theme-presenter.ts:28`）；`body[data-ds-dark-theme]` 是明暗总开关。

### 10.3 光影能"间接"做到什么程度

- **elevation 三件套是逐元素派生的**：`body, body *` 规则各自用 `var(--dsw-elevation-stroke-color)` 算 `--dsw-elevation-stroke/panel/prominent/soft`（`gradient-shadow-text.css:31-40`）。所以插件改 `--dsw-elevation-stroke-color` 或 `--dsw-alias-border-l1..l4`，会全站影响"发丝高光边"；但**不能按元素给不同描边**（重绑权在组件自己手里）。
- 侧栏"玻璃"= macOS 原生 vibrancy + tint/wash token；能调的只有 `--dsw-specific-sidebar-tint`、`--dsw-specific-sidebar-fill`、`--dsw-specific-sidebar-wash-*`，改不出 CSS blur。
- 想让弹层更"雾"：改 `--dsw-menu-backdrop-filter`（支持，且只影响菜单类表面）。`--dsw-mask-blur` 是遮挡层专用，默认 `none`。
- 想要 composer 卡磨砂：**没有 token**；只能改宿主 CSS（不支持）。

### 10.4 顺手发现的配色缺口

- 四套配色都**没有**覆盖 `--dsw-specific-input-major`（composer 卡填充，`design-platform.css:314/465`），所以卡片仍是宿主默认色，与配色不一致。建议后续补（暗色：略高于 `bg-layer-1`；明色：`#FFFFFF`）。
- `--dsw-specific-sidebar-tint` 我们给了纯色，但宿主在 macOS 上用它做渐变 wash（`AppFrame.module.css:136`），纯色会让侧栏顶部渐变变平——属观感取舍，不是错误。

### 10.5 像素宠状态数据源（精确路径）

先排除一个误区：**run state 没有 projection key**。`SessionProjectionMap` 里只有 `conversationContinuation` / `sessionListMetadata` / `imageLimits`（`api-session-controller/src/types.ts:18-29`）加上 token 三兄弟（`dsh-token-meter/src/projection.ts:71-78`），没有 `status`/`activity`。所以不能用 `useProjection` 取运行状态。

可用 hook（`conversation.composer.dock` 的标准 props 里都已提供，见 slot 目录）：

| 需求 | 精确写法 | 类型 / 依据 |
|---|---|---|
| 是否在跑 | `useSession(s => s.running)` | `boolean`，`SessionSnapshot.running`（`api-session-controller/src/client/contract/snapshot.ts:73`） |
| 同上（全局口径） | `useSessionStatus(map => map.get(sessionId)?.running)` | `boolean 或 undefined`，`SessionStatus.running`（`ui-session/src/client/index.ts:60-72`，`GlobalStandardProps`） |
| 错误 | `useSession(s => s.promptError)` / `useSession(s => s.lastAgentError)` | `PromptError 或 null` / `string 或 null`（snapshot.ts:63-66, 89） |
| 首轮未落地 | `useSession(s => s.awaitingFirstTurn)` | boolean（snapshot.ts:93） |
| 历史加载态 | `useSession(s => s.openState)` / `s.historyLoadStatus` | `'cold' / 'loading' / 'open' / 'error'`（snapshot.ts:60, 86） |
| thinking vs streaming | `useChat(chat => …)` 扫描节点 | 见下 |

细粒度做法（已核对类型）：

```js
const live = useChat(chat => {
  const running = chat.nodes.values().filter(
    node => node.kind === 'assistant-step' && node.data.status === 'running',
  )
  if (running.length === 0) return null
  const blocks = running[running.length - 1].data.blocks
  return {
    hasText: blocks.some(block => block.kind === 'text'),
    hasReasoning: blocks.some(block => block.kind === 'reasoning'),
    hasRunningTool: blocks.some(block => block.kind === 'tool-call'),
  }
})
```

- `ChatSnapshot.nodes` 是 `ChatNodeStore`，`values()` 返回全部节点（`ui-chat/src/client/contract/snapshot.ts:33-55`）。
- assistant 节点 kind = `'assistant-step'`，`data.status` 三态 `running | settled | interrupted`，`data.blocks` 里 block kind = `text | reasoning | image | tool-call | other`（`ui-chat/.../contract/chat-nodes.ts:37-46`；`ui-conversation/.../contract/records.ts:34-39`）。
- 注意：`useChat` 在 hero（无会话）阶段可能给空快照，组件要兜底 null。

### 10.6 可直接落地的状态机

```
idle      = !running && !error
error     = !running && (promptError !== null || lastAgentError !== null)
thinking  = running && live !== null && live.hasReasoning && !live.hasText
streaming = running && live !== null && live.hasText
tool      = running && live !== null && live.hasRunningTool
```

### 10.7 风险与未核实

- `[data-menu-material]` 只在主题 CSS 里被消费（`gradient-shadow-text.css:23`），本次解包范围内没找到设置方（应在 `ui-primitives` / `ui-context-menu`），要用它得再解包确认。
- 上述 `data-*` 属性都是宿主内部实现，**不是契约**；升级可能改名。真正的契约只有 `exportInspectTokens()` 能列出的 token 名。
- 本轮未改动 `client.js`；只读解包目录 `/tmp/probe` 可随时删除。

---
## 十一、2026-12-02 审计修复、新确认宿主 Token 契约与 `withOwnWrite` 教训

完整审计项与实机核验记录见同目录 `EFFECT_AUDIT.md`。本轮围绕 B 类缺陷集中修复，并沉淀以下宿主契约与事件流教训：

### 11.1 `withOwnWrite` 防启动微任务死循环与异步回声竞态

1. **为什么必须用 `withOwnWrite` 包裹全部主题写操作**：`ctx.theme.setTheme()`、`ctx.theme.overrideTokens()` 及旧覆盖层的 `layerDisposer()` 都会**同步**派发 `theme/change` 事件。若不以重入计数器 `ownWrites` 屏蔽本插件自身写入，启动重放或切换覆盖层时 `onThemeChange()` 会把自身写入误判为外部切换，排入 `queueMicrotask(() => syncLayer())`；微任务里再次调用 `overrideTokens()` / `dispose()` 又会同步触发 `theme/change`，直接形成**启动期微任务死循环**或无限覆盖抖动。所有写主题通道（`setTheme`、`overrideTokens`、`layerDisposer`）必须严格包裹在 `withOwnWrite` 中。
2. **`restoreHostPreference()` 的异步回声竞态**：切回「跟随宿主」时 `ctx.theme.setTheme(hostPreference)` 对内置偏好（`light`/`dark`/`system`）会发起 `/api/settings/mutate` 异步落盘，数十毫秒后后端同步再异步回声一次 `theme/change`。若用户在回声抵达前快速切回 Facet 配色，此时 `ownWrites === 0` 且 `watchExternal === true`，`onThemeChange()` 会误将其当成外部在原生「外观」行切主题，静默把 `prefs.palette` 打回 `'auto'` 并销毁 `style[data-facet-glass]`。
   - **解法**：`restoreHostPreference()` 实际发起写回时记录短窗口消费式标记 `pendingHostEcho`（800ms 自动过期、`dispose()` 立即清理）；若窗口内收到同 `preference` 回声且当前已切回 Facet 配色，消费标记一次并在单次微任务中 `sync()` 补回 Facet 配色；若用户在原生外观行选择了不同的内置明暗则正常退回 `'auto'`。

### 11.2 新核实的宿主 Token 契约（依据 `dsh-client-ui-theme/src/styles/design-platform.css`）

| Token | 宿主浅色基座 | 宿主深色基座 | 结论与约束 |
| --- | --- | --- | --- |
| `--dsw-alias-hovercard-bg` / `--dsw-alias-tooltip-bg` | `--dsw-static-neutral-bluish-850`（深灰反色） | `850` / `750`（深灰） | **两套浅色主题（晶石/雪石）严禁覆写为 `#FFFFFF`**，因为 Hovercard / Tooltip 内部标题固定为白字（`--dsw-alias-hovercard-label-primary: #fff`）；已移除浅色覆写，改为继承宿主反色底。 |
| `--dsw-alias-label-primary-foreground` | `#FFFFFF` | `rgb(15, 17, 21)` (`#0F1115`) | `--dsw-alias-brand-primary` 上的官方反色前景色。开关滑块（`.facet-switch-track::before`）与推理选中胶囊（`.facet-effort-chip[aria-pressed="true"]`）必须消费此 token 而非硬编码 `#fff`；四套配色与四套强调色亦显式提供匹配明暗的 `#FFFFFF` / `#0F1115`，保证全组合对比度 `>= 4.5:1`（宿主深色 `18.08:1`，石墨暗色 `10.92:1`）。 |
| `--dsw-alias-button-primary-hover` | `neutral-bluish-750` (`#43454a`) | `neutral-bluish-100` (`#ebeef2`) | **不自动继承** `--dsw-alias-brand-primary`，四套配色必须各自显式声明，否则强调色为「跟随宿主」时悬停主按钮会闪白或闪深灰。 |
| `--dsw-alias-button-info-fill` / `-hover` | `deepseek-500` / `400` | `deepseek-400` / `500` | 输入框发送按钮 `↑`（`.JZLxKW_primary`）消费此组 token，内部图标固定用白色 `--dsw-alias-label-on-color`，因此暗色强调色应给饱和中深底色（确保白图标 `> 3.5:1`）。 |
| `--dsw-alias-state-business-primary` | `deepseek-500` | `deepseek-400` | 活跃会话标签页（「对话」文字与下划线）及默认焦点环消费此 token，须随主题与强调色同步覆盖以消除暖色/单色主题下的宿主蓝残留。 |

### 11.3 其余 B 类修复摘要
- 设置页强调色圆点改为随 `controller.getColorScheme()` 动态取 `.light` / `.dark` 色值，并在宿主明暗切换时实时刷新；「跟随宿主」圆点增加斜线区分。
- `src/reasoning.js`：提交成功（`result.ok`）及 `sessionId`/模型/档位外部变更时同步 `setDraft(null)`，并给 `result?.error?.message` 加空保护。
- `src/vial.js`：无 `contextWindow` 降级分支由静态 `<span>` 改为可点击 `<button class="facet-vial facet-vial-fallback">`，保留 Portal 查看 Token 四项明细与缓存命中率的能力。

---
## 十二、2026-12-02 首页 `conversation.hero.frame` 扩展契约与实现（WebGL2 3D 扫光 + 轻量活跃热力图）

- **官方插槽与布局中立契约**：`conversation.hero.frame`（`dsh-client-ui-conversation/src/client/skeleton/ConversationContent.tsx`、`ConversationRoot.module.css`）为 `kind: 'hoc'`、`scope: 'root'`，在所有阶段包裹 `.scrollBody`，并传 `owner.hero: boolean` 及根级 `useSessions`。宿主官方 `PixelWhale` 采用外层 `display: contents` + `z-index: -1` 透明画布（配合 `.root[data-phase='hero'] { isolation: isolate }`）叠加于根底色之上、正文与输入栏之下。
- **首页布局**：`HeroStage` 固定子元素顺序 `[HeroSweep | null, HeroHeatmap | null, children]`，切换功能时保留宿主子树。热力图出现时与宿主标题、输入框组成居中的纵向布局，矮窗口可滚动。没有热力图时，框架恢复 `display: contents`。该层在官方 `PixelWhale` 层内，保留宿主的首页空白点击范围。
- **数据与渲染**：每个非空白、非子代理会话按 `updatedAt` 对应的本地自然日计一次，并通过官方 `useSessions`（含 `tokenUsage` 摘要投影）与 `useWorkspaces`（工作区归属与归档集合）在客户端本地聚合会话数、活跃/连续天数、Token 总量及缓存命中率；支持工作区筛选与 `全部 / 30 天 / 7 天` 窗口切换、近 26 周热力图格子上方暗色悬浮气泡。日期按本地日历递增，首页跨午夜自动更新；矮窗口默认折叠，可主动展开。扫光使用独立实现的 GLSL ES 3.00 和程序化字符图集，提供多频低速流动地平线极光、宽幅光标柔光晕与 140×44 透视点阵波面，静息期降频至 ~24fps 轻呼吸并在窗口隐藏/不可见/减少动态效果时停帧至 0fps；WebGL2 初始化失败时改用独立画布绘制静态 Canvas 2D 背景。
- **Web 验证**：DSH `0.2.2-rc.5` 的独立 Web 配置中，实测三条样本会话、140 个日期位置、方向键导航和 600 像素高窗口展开，覆盖 WebGL2 双道绘制、点击唤醒、停帧、减少动态效果和着色器编译失败后的 2D 回退。同一首页验证停用、重新启用与卸载，宿主配色恢复、旧 WebGL 上下文释放、主题界面与样式清理。日期聚合通过纽约时区春秋两次夏令时边界检查。

## 十三、全局连续圆角

- Facet 通过官方 `shell.overlay` 列表插槽保留一份全局样式。支持 `corner-shape` 的浏览器将 CSS 圆角统一绘制为 `squircle`（`superellipse(2)`），包括宿主显式指定圆弧的控件、弹层、伪元素和自绘滚动条滑块。圆角档位仍写入宿主半径 token。
- 独立 DSH Web 配置验证了首页、会话、设置、菜单和磨砂描边的计算样式。插件停用或卸载后，已打开的页面移除样式并恢复宿主曲线。旧浏览器通过 `@supports` 沿用原有圆角。
