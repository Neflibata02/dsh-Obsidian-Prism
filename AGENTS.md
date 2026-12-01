# ObsidianPrismDSH — Agent 协作规范

## 项目目标
基于已跑通的 `facet-theme/`（`@local/facet-theme` v0.2.0），参考 `obsidian-prism` 的视觉风格与交互体验，将其打磨并扩展为完整、高质感的 DeepSeek Harness（Cordis）插件。

## 必读上下文（修改任何代码前必须先读）
1. `facet-theme/docs/NOTES.md`（必读：宿主契约、已知缺陷、许可边界、启动崩溃教训、Slot 替换语义）
2. `facet-theme/docs/DETAIL.md`
3. `.agents/skills/dsh-plugin-development/SKILL.md` 及 `references/`
4. 视觉/交互参考目录（只读）：`/Users/fu/Project/ObsidianPrismDSH/ref/obsidian-prism`

## 硬性约束
- **严禁直接复制上游代码**：遵守 `NOTES.md` 第五节的许可边界，只参考 `ref/obsidian-prism` 的视觉设计与交互思路，所有代码与参数必须独立实现，严禁复制 `ref/obsidian-prism` 源码，也严禁修改该目录。
- **严禁引入宿主劫持逻辑**：禁止引入 CDP、常驻守护进程或 DOM 暴力注入；严格遵守 `NOTES.md` 第二、八、九节的真实宿主契约。
- **保持加载格式合法**：`facet-theme/client.js` 必须输出合法的 `window.__ModuleLoader__.load({ id: '@local/facet-theme', factory(require) { ... } })` 格式，不破坏 `cordis.patch.yml` 与 `package.json`。
- **防崩溃回退**：改动完成后必须验证 DSH Web 正常启动、主题切换与卸载无残留；若新增构建流程，产出必须保持独立闭包。
