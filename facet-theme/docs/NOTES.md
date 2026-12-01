# Facet 项目状态与决策记录

> 这份文件是给"下一个会话"看的。会话日志会消失，这里保留结论、源码依据和待办。

最后更新：2026-12-01

## 一、交付物

`/Users/fu/Project/ObsidianPrismDSH/facet-theme`，包名 `@local/facet-theme`，版本 **0.2.0**（2026-12-01 16:4x，加上下文试管），已安装进 `desktop` profile。

- 纯前端、无构建步骤，Host 半为空（`index.js` 只有空 `apply`），全部逻辑在 `client.js`。
- 只叠 `--dsw-*` token，不碰任何宿主 DOM。
- v0.1 内容：4 套配色（`ctx.theme.register`）+ 强调色层 + 圆角层 + 设置 → 通用里一行"皮肤"。
- v0.2 内容（暂只第一件）：**上下文试管**——接管 dock 的 shipped `usage` 药丸格位（同 id + `priority: -1` 遮蔽），水位 = `contextPressure` 占比，管内分片 = `contextBreakdown` 三段，点开 portal 弹层显示 token 四项与缓存命中；无 pressure 时降级为原生式「总量 · 缓存命中」药丸。
- 偏好存 `localStorage['facet-theme:prefs']`，启动时重放。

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
2. ~~v0.2 上下文试管~~ —— **已实现并验收（16:44），但 16:50 按用户要求停用**：用户要"把 token 明细合并进原生上下文环"，而环是 InputBar 硬编码、面板无插槽，做不到；于是撤掉试管、恢复原生 usage 药丸。VialCell / VIAL_CSS 代码保留在 client.js 里（注册块已注释），要恢复只需取消注释并保留 `priority: -1`。**若要严格合并，唯一路径是遮蔽 `conversation.composer.bar` 重画输入区，风险高，待用户决定。**
   数据源：`useProjection('contextPressure')` / `useProjection('contextBreakdown')` / `useProjection('tokenUsage')`。
   **t 文案（2026-12-01 15:2x 已核实，原判断有误）**：dock 的标准 props 不带 `t`，但**注册时传 `locale: '<ns>'` 就会注入 `t`**——shipped 的 `client-ui-chat` 注册 activity/usage 药丸正是 `locale: NS`（`dsh-client-ui-chat/src/client/apply.ts:341-350`），`agent-team` 的 TeamModeToggle 同样用 `PropsLocale`。插件先 `ctx.locale.register('<ns>', { zh, en })` 再注册即可；`inject:` 选项也可同时用。
   **portal（2026-12-01 15:2x 已核实）**：`react-dom` / `react-dom/client` 是平台 seed 词，插件工厂里 `require('react-dom').createPortal` 直接可用，**不需要**写进 `dsh.client.external`。依据：shell bundle `dsh-web-frontend/dist/assets/index-*.js` 的 `staticModules` 表 = react / react/jsx-runtime / react-dom / react-dom/client / @deepseek-ai/cordis / zod / @tanstack/react-virtual / dsh-client-store / ui-slots / ui-primitives / ui-dockkit。`external` 只用于声明"依赖别的插件包的行"，seed 词不走它。
3. **v0.2 推理档位**：**已上线**（2026-12-01 17:0x，按用户要求从滑轨改成 GPT 风格分段按钮）——座位 `conversation.input.model.options`（模型点击栏里，原生「模型 / 推理等级」两行之后），数据走 `ctx.get('modelDirectories')` → `directoryFor(sessionId)` 的 store；档位来自 `model.reasoning.efforts`（实测 `DeepSeek-V4.1-Flash` = off/low/high/max，`deepseek-v4.1-flash-1017` 无档位）。点一个 chip 即 `directory.select({ reasoningEffort })`，失败走 `reportFailure` 吐 toast；选中项用 brand 填充。原生「推理等级」二级页删不掉，保留并存。
4. **v0.2 其余两件**：切工水晶（`conversation.input.model.label` trigger）、像素伙伴（`conversation.composer.dock` 新增 id）。
4. **仍需人工验收**：强调色层、圆角层是否真的生效（配色已确认）。GUI 首页需认证（`curl` 返回 401），Agent 侧无法自查。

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
