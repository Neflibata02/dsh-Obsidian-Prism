<div align="center">

<img src="./facet-theme/icon.svg" width="88" height="88" alt="Obsidian Prism for DSH logo" />

# Obsidian Prism for DSH

**A Cordis theme plugin for DeepSeek Harness**

Four palettes, a starfield reasoning slider, a fluid home screen, and pixel companions.

[中文](./README.md) · [Feature details (Chinese)](./facet-theme/docs/DETAIL.md) · [License](./LICENSE)

<img src="./assets/screenshots/hero-dark.webp" width="100%" alt="Obsidian Prism for DSH demo showing the home screen, palettes, and companions" />

<sub>Recorded in an isolated DeepSeek Harness Web profile running v0.4.1 with fictional workspaces and sessions. dsh-obsidian-prism v0.6.2 adds DeepSeek Harness 0.3.0-rc.3 compatibility (`engines.dsh`, 21 new semantic tokens with accent synchronization, AppearanceRow selection parity, and `--dsw-corner-shape` token alignment).</sub>

</div>

## Features

### Palettes and optical effects

<p align="center">
  <img src="./assets/screenshots/palettes.webp" width="100%" alt="Obsidian, Charcoal, Crystal, and Alabaster themes" />
</p>

- **Obsidian, Charcoal, Crystal, and Alabaster**. Switch palettes manually or pair Obsidian with Crystal and Charcoal with Alabaster to follow the system appearance.
- **Accents and corners**. Choose Cobalt, Iris, Amber, or Graphite for the accent. Three corner settings apply a squircle where supported by the browser.
- **Frosted glass and rim lighting**. Choose Off, Standard, or Enhanced. The composer edge picks up nearby pointer movement and casts colored light onto the pixel companions.

### Starfield reasoning slider

<p align="center">
  <img src="./assets/screenshots/slider.webp" width="100%" alt="DeepSeek R1 reasoning slider in Obsidian and Crystal, with Low, Medium, High, and Xhigh examples" />
</p>

Open the model menu to see the reasoning levels offered by the current model. Click a level, drag to preview and release to select, or focus the slider and use the arrow keys. The conversation footer uses the native DSH usage indicator.

### Home screen

<p align="center">
  <img src="./assets/screenshots/stage.webp" width="100%" alt="Studio activity heatmap and fluid backdrop in dark and light themes" />
</p>

The Studio card summarizes local session activity with a 26-week heatmap, workspace filters, and time ranges for all activity, 30 days, or 7 days. Move the pointer across the backdrop to leave a ripple, or click an empty area to send a wave through the canvas. Both home-screen features have their own settings.

### Pixel companions

<p align="center">
  <img src="./assets/screenshots/companions.webp" width="100%" alt="Five pixel companions stacked beside the composer, with a rainbow DeepSeek whale at the top" />
</p>

The DeepSeek whale, Clawd, silver dragon, and purple cat perch above the composer. Enable the mini crabs to build a five-tier tower. Tap the whale four times when the tower reaches four tiers to toggle its rainbow colors.

### Session management

In v0.5.0, use the sidebar menu to delete a session, or go to **Settings → Archived sessions** to restore or delete an archived session. If a session is open, Harness archives it and schedules removal for the next restart. You can cancel the pending deletion from **Archived sessions** before restarting.

## Install

The plugin runs through the DeepSeek Harness Cordis plugin system. The tested host is **DeepSeek Harness Web 0.3.0-rc.3** (`engines.dsh: >=0.2.2-rc.5 <0.4.0-0`). Building from source requires Node.js 20 or later.

### Install and update from npm

In the DSH sidebar, open **Plugins → Add plugin** and enter `dsh-obsidian-prism`. Use **Update** on the plugin details page for later releases. If you installed from GitHub, remove the existing plugin and install it by package name once to switch to npm updates.

To install into a Web Profile from the command line, run this command.

```bash
dsh plugin --profile web add dsh-obsidian-prism
```

### Install from GitHub

In the DSH sidebar, open **Plugins → Add plugin** and paste this address.

```text
github:Neflibata02/dsh-Obsidian-Prism#v0.6.2&path:facet-theme
```

`path:facet-theme` selects the plugin manifest and prebuilt client inside the repository.

For a Web Profile, you can also install from the command line.

```bash
dsh plugin --profile web add 'github:Neflibata02/dsh-Obsidian-Prism#v0.6.2&path:facet-theme'
```

### Build and link the local plugin

```bash
git clone https://github.com/Neflibata02/dsh-Obsidian-Prism.git
cd dsh-Obsidian-Prism
npm ci
npm run build
node --check facet-theme/client.js
node --check facet-theme/index.js
node --check facet-theme/session-manager.js
node .agents/skills/dsh-plugin-development/scripts/check-plugin-closure.mjs facet-theme
```

Add a `link:` dependency named `dsh-obsidian-prism` for the `facet-theme/` directory in your DSH Profile. Include `dsh-obsidian-prism` in `dsh.profile.bundles`. Restart or refresh DSH and open **Settings → General → Skin**.

### Pack for offline installation

From the repository root, pack and install into the Web Profile.

```bash
npm pack ./facet-theme
dsh plugin --profile web add "$PWD/dsh-obsidian-prism-0.6.2.tgz"
```

Manage the desktop Profile in the DeepSeek Harness desktop app. For an existing local link, follow the Profile instructions above.

### Upgrade from the local package

Remove `@local/facet-theme` from your DSH Profile before enabling `dsh-obsidian-prism`. If you maintain the Profile by hand, update both the dependency and `dsh.profile.bundles`. Remove the standalone `@local/session-manager` if installed so that only one plugin registers the session routes. The new package reads your existing browser preferences and the pending-deletion file at `$DSH_HOME/session-manager/pending.json`.

To restore the DSH appearance, choose **Follow host** under **Settings → General → Skin**. You can disable or uninstall Facet in the plugin manager.

## License and credits

Obsidian Prism for DSH is an independent community plugin. DeepSeek and the upstream Obsidian Prism project do not endorse it.

The plugin is distributed under [GPL-3.0-only](./LICENSE). On December 3, 2026, this project adapted the ripple engine, composer rim, and pixel companion code and artwork from [Obsidian Prism by RMvdesi](https://github.com/RMvdesi/obsidian-prism/tree/bf64fdc9ced2e485b60816e334601a565e1e144b) for DeepSeek Harness. The complete source and build scripts are in this repository. See [NOTICE](./NOTICE) and [third-party notices](./THIRD_PARTY_NOTICES.md) for upstream credits and license terms.
