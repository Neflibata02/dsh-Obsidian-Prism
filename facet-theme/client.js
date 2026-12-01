/**
 * Facet — 四套暗/明配色 + 强调色层 + 圆角层（客户端半）。
 *
 * 只注册 `--dsw-alias-*` / `--dsw-specific-*` 的 token 覆盖，其余继续继承宿主
 * 自带的 light / dark 基座样式表：`body[data-ds-dark-theme]` 由 colorScheme
 * 决定，与主题 id 无关，所以暗色主题只需声明与基座不同的那些值。
 *
 * 值全部是本插件自己的设计数据（颜色与尺度），没有复制任何上游代码。
 */
window.__ModuleLoader__.load({
  id: '@local/facet-theme',
  factory(require) {
    const React = require('react')
    const { createPortal } = require('react-dom')

    /** 浏览器侧偏好键；主题 id 进不了宿主内置 schema，所以选择由本插件自己保存。 */
    const PREF_KEY = 'facet-theme:prefs'
    /** overrideTokens 的图层身份（动态包会被门面钉成包 id，因此 accent 与圆角合并成一层）。 */
    const LAYER_SOURCE = 'facet-theme/layers'

    /**
     * 四套配色。key 全部是宿主已声明的 token（`ui-theme` 的样式表里可查到），
     * 未列出的 token 继续用宿主基座值。
     */
    const THEMES = [
      {
        id: 'facet-obsidian',
        colorScheme: 'dark',
        tokens: {
          '--dsw-alias-bg-base': '#0E0E11',
          '--dsw-alias-bg-layer-1': '#16161A',
          '--dsw-alias-bg-layer-2': '#1C1C21',
          '--dsw-alias-bg-layer-3': '#23232A',
          '--dsw-alias-bg-overlay': '#1A1A1F',
          '--dsw-specific-sidebar-fill': '#09090B',
          '--dsw-specific-sidebar-tint': '#0B0B0E',
          '--dsw-alias-border-l1': '#232329',
          '--dsw-alias-border-l2': '#2E2E36',
          '--dsw-alias-border-l3': '#3A3A44',
          '--dsw-alias-label-primary': '#ECECF2',
          '--dsw-alias-label-secondary': '#A6A6B2',
          '--dsw-alias-label-tertiary': '#76767F',
          '--dsw-alias-label-caption': '#8A8A95',
          '--dsw-alias-label-dimmed': '#5C5C66',
          '--dsw-alias-brand-primary': '#3186FF',
          '--dsw-alias-state-error-primary': '#F0616A',
          '--dsw-alias-state-warn-primary': '#E3A63F',
          '--dsw-alias-state-success-primary': '#45B58A',
          '--dsw-alias-state-idle-primary': '#6E6E7A',
          '--dsw-alias-interactive-bg-hover': 'rgba(255, 255, 255, 0.06)',
          '--dsw-alias-interactive-bg-active': 'rgba(255, 255, 255, 0.10)',
          '--dsw-alias-card-fill': '#151519',
          '--dsw-alias-hovercard-bg': '#1E1E24',
          '--dsw-alias-tooltip-bg': '#23232A',
          '--dsw-menu-surface-fill': '#1B1B21',
          '--dsw-alias-markdown-code-block': '#101014',
          '--dsw-alias-markdown-inline-code': '#1E1E24',
          '--dsw-alias-scrollbar-bg-l1': 'rgba(255, 255, 255, 0.04)',
          '--dsw-alias-scrollbar-hover-l1': 'rgba(255, 255, 255, 0.12)',
          '--dsw-alias-chart-system': '#3186FF',
          '--dsw-alias-chart-tools': '#8B5CF6',
          '--dsw-alias-chart-messages': '#45B58A',
          // 弹层/菜单表面：宿主在 macOS 上用 rgba 直接覆盖，不吃 menu-surface-fill，必须单独给值。
          '--dsw-specific-menu': 'rgba(27, 27, 33, 0.94)',
        },
      },
      {
        id: 'facet-charcoal',
        colorScheme: 'dark',
        tokens: {
          '--dsw-alias-bg-base': '#141413',
          '--dsw-alias-bg-layer-1': '#1B1B19',
          '--dsw-alias-bg-layer-2': '#222220',
          '--dsw-alias-bg-layer-3': '#2A2A27',
          '--dsw-alias-bg-overlay': '#1E1E1C',
          '--dsw-specific-sidebar-fill': '#10100F',
          '--dsw-specific-sidebar-tint': '#111110',
          '--dsw-alias-border-l1': '#2A2A26',
          '--dsw-alias-border-l2': '#35352F',
          '--dsw-alias-border-l3': '#43433B',
          '--dsw-alias-label-primary': '#F0EDE6',
          '--dsw-alias-label-secondary': '#ADA79B',
          '--dsw-alias-label-tertiary': '#7C776D',
          '--dsw-alias-label-caption': '#8E887C',
          '--dsw-alias-label-dimmed': '#635E55',
          '--dsw-alias-brand-primary': '#D08A44',
          '--dsw-alias-state-error-primary': '#E4626B',
          '--dsw-alias-state-warn-primary': '#DFA340',
          '--dsw-alias-state-success-primary': '#4FB08C',
          '--dsw-alias-state-idle-primary': '#78736A',
          '--dsw-alias-interactive-bg-hover': 'rgba(255, 246, 230, 0.06)',
          '--dsw-alias-interactive-bg-active': 'rgba(255, 246, 230, 0.10)',
          '--dsw-alias-card-fill': '#1A1A17',
          '--dsw-alias-hovercard-bg': '#232320',
          '--dsw-alias-tooltip-bg': '#2A2A26',
          '--dsw-menu-surface-fill': '#232320',
          '--dsw-alias-markdown-code-block': '#161614',
          '--dsw-alias-markdown-inline-code': '#242320',
          '--dsw-alias-scrollbar-bg-l1': 'rgba(255, 246, 230, 0.04)',
          '--dsw-alias-scrollbar-hover-l1': 'rgba(255, 246, 230, 0.12)',
          '--dsw-alias-chart-system': '#D08A44',
          '--dsw-alias-chart-tools': '#B07CD8',
          '--dsw-alias-chart-messages': '#4FB08C',
          '--dsw-specific-menu': 'rgba(35, 35, 32, 0.94)',
        },
      },
      {
        id: 'facet-crystal',
        colorScheme: 'light',
        tokens: {
          '--dsw-alias-bg-base': '#F4F7FB',
          '--dsw-alias-bg-layer-1': '#FFFFFF',
          '--dsw-alias-bg-layer-2': '#F9FBFD',
          '--dsw-alias-bg-layer-3': '#FFFFFF',
          '--dsw-alias-bg-overlay': '#FFFFFF',
          '--dsw-specific-sidebar-fill': '#E8EEF6',
          '--dsw-specific-sidebar-tint': '#EDF2F8',
          '--dsw-alias-border-l1': '#DCE4EE',
          '--dsw-alias-border-l2': '#C9D4E2',
          '--dsw-alias-border-l3': '#B4C2D3',
          '--dsw-alias-label-primary': '#14181F',
          '--dsw-alias-label-secondary': '#4A5462',
          '--dsw-alias-label-tertiary': '#6E7887',
          '--dsw-alias-label-caption': '#5C6673',
          '--dsw-alias-label-dimmed': '#94A0B0',
          '--dsw-alias-brand-primary': '#2A72E8',
          '--dsw-alias-state-error-primary': '#D92D3A',
          '--dsw-alias-state-warn-primary': '#B7791F',
          '--dsw-alias-state-success-primary': '#1F8A5B',
          '--dsw-alias-state-idle-primary': '#94A0B0',
          '--dsw-alias-interactive-bg-hover': 'rgba(16, 24, 40, 0.05)',
          '--dsw-alias-interactive-bg-active': 'rgba(16, 24, 40, 0.09)',
          '--dsw-alias-card-fill': '#FFFFFF',
          '--dsw-alias-hovercard-bg': '#FFFFFF',
          '--dsw-menu-surface-fill': '#FFFFFF',
          '--dsw-alias-markdown-code-block': '#F1F5FA',
          '--dsw-alias-markdown-inline-code': '#EDF2F8',
          '--dsw-alias-scrollbar-bg-l1': 'rgba(16, 24, 40, 0.08)',
          '--dsw-alias-scrollbar-hover-l1': 'rgba(16, 24, 40, 0.18)',
          '--dsw-alias-chart-system': '#2A72E8',
          '--dsw-alias-chart-tools': '#7C4DFF',
          '--dsw-alias-chart-messages': '#1F8A5B',
          '--dsw-specific-menu': 'rgba(255, 255, 255, 0.94)',
        },
      },
      {
        id: 'facet-alabaster',
        colorScheme: 'light',
        tokens: {
          '--dsw-alias-bg-base': '#F6F4EE',
          '--dsw-alias-bg-layer-1': '#FFFFFF',
          '--dsw-alias-bg-layer-2': '#FBF9F4',
          '--dsw-alias-bg-layer-3': '#FFFFFF',
          '--dsw-alias-bg-overlay': '#FFFEFA',
          '--dsw-specific-sidebar-fill': '#EBE6DC',
          '--dsw-specific-sidebar-tint': '#F0ECE3',
          '--dsw-alias-border-l1': '#E0D9CC',
          '--dsw-alias-border-l2': '#CFC6B5',
          '--dsw-alias-border-l3': '#BBB09C',
          '--dsw-alias-label-primary': '#1B1813',
          '--dsw-alias-label-secondary': '#574F42',
          '--dsw-alias-label-tertiary': '#7B7263',
          '--dsw-alias-label-caption': '#6A6255',
          '--dsw-alias-label-dimmed': '#9A9081',
          '--dsw-alias-brand-primary': '#A9631F',
          '--dsw-alias-state-error-primary': '#C0392B',
          '--dsw-alias-state-warn-primary': '#A87515',
          '--dsw-alias-state-success-primary': '#3F7D53',
          '--dsw-alias-state-idle-primary': '#9A9081',
          '--dsw-alias-interactive-bg-hover': 'rgba(40, 33, 20, 0.05)',
          '--dsw-alias-interactive-bg-active': 'rgba(40, 33, 20, 0.09)',
          '--dsw-alias-card-fill': '#FFFFFF',
          '--dsw-alias-hovercard-bg': '#FFFFFF',
          '--dsw-menu-surface-fill': '#FFFFFF',
          '--dsw-alias-markdown-code-block': '#F2EFE7',
          '--dsw-alias-markdown-inline-code': '#EDE8DE',
          '--dsw-alias-scrollbar-bg-l1': 'rgba(40, 33, 20, 0.08)',
          '--dsw-alias-scrollbar-hover-l1': 'rgba(40, 33, 20, 0.18)',
          '--dsw-alias-chart-system': '#A9631F',
          '--dsw-alias-chart-tools': '#7C5CA8',
          '--dsw-alias-chart-messages': '#3F7D53',
          '--dsw-specific-menu': 'rgba(255, 254, 250, 0.94)',
        },
      },
    ]

    /** 强调色层：只换品牌色三兄弟，其余对比色随基座。 */
    const ACCENTS = [
      {
        id: 'cobalt',
        tokens: {
          '--dsw-alias-brand-primary': { light: '#1F6FEB', dark: '#4C9BFF' },
          '--dsw-alias-button-primary-fill': { light: '#1F6FEB', dark: '#4C9BFF' },
          '--dsw-alias-button-primary-hover': { light: '#1A5FD0', dark: '#6AACFF' },
        },
      },
      {
        id: 'iris',
        tokens: {
          '--dsw-alias-brand-primary': { light: '#7C4DFF', dark: '#A78BFA' },
          '--dsw-alias-button-primary-fill': { light: '#7C4DFF', dark: '#A78BFA' },
          '--dsw-alias-button-primary-hover': { light: '#6A3DE6', dark: '#BCA5FF' },
        },
      },
      {
        id: 'amber',
        tokens: {
          '--dsw-alias-brand-primary': { light: '#A9631F', dark: '#E3A63F' },
          '--dsw-alias-button-primary-fill': { light: '#A9631F', dark: '#E3A63F' },
          '--dsw-alias-button-primary-hover': { light: '#8F5319', dark: '#F0B955' },
        },
      },
      {
        id: 'mono',
        tokens: {
          '--dsw-alias-brand-primary': { light: '#4A5462', dark: '#C4C4CE' },
          '--dsw-alias-button-primary-fill': { light: '#4A5462', dark: '#C4C4CE' },
          '--dsw-alias-button-primary-hover': { light: '#3B4450', dark: '#D6D6DE' },
        },
      },
    ]

    /** 圆角尺度；'soft' 直接沿用宿主自带的六档（4/8/12/16/20/28）。 */
    const RADII = [
      {
        id: 'crisp',
        tokens: {
          '--dsw-radius-xs': { light: '2px', dark: '2px' },
          '--dsw-radius-sm': { light: '5px', dark: '5px' },
          '--dsw-radius-md': { light: '8px', dark: '8px' },
          '--dsw-radius-lg': { light: '12px', dark: '12px' },
          '--dsw-radius-xl': { light: '14px', dark: '14px' },
          '--dsw-radius-panel': { light: '20px', dark: '20px' },
        },
      },
      {
        id: 'round',
        tokens: {
          '--dsw-radius-xs': { light: '6px', dark: '6px' },
          '--dsw-radius-sm': { light: '12px', dark: '12px' },
          '--dsw-radius-md': { light: '16px', dark: '16px' },
          '--dsw-radius-lg': { light: '20px', dark: '20px' },
          '--dsw-radius-xl': { light: '24px', dark: '24px' },
          '--dsw-radius-panel': { light: '32px', dark: '32px' },
        },
      },
    ]

    /** 设置行文案；跟随宿主语言，缺条目回退英文。 */
    const COPY = {
      zh: {
        title: '皮肤',
        desc: '四套暗/明配色，强调色与圆角随点随生效。',
        palette: '配色',
        accent: '强调色',
        radius: '圆角',
        auto: '跟随宿主',
        cobalt: '钴蓝',
        iris: '鸢紫',
        amber: '琥珀',
        mono: '石墨',
        crisp: '紧凑',
        soft: '标准',
        round: '圆润',
        'facet-obsidian': '黑曜',
        'facet-charcoal': '暖炭',
        'facet-crystal': '晶石',
        'facet-alabaster': '雪石',
        'vial.label': '上下文已用',
        'vial.title': '上下文明细',
        'vial.used': '上下文已用',
        'vial.system': '系统提示',
        'vial.tools': '工具',
        'vial.messages': '对话',
        'vial.input': '输入',
        'vial.cacheRead': '缓存读',
        'vial.cacheWrite': '缓存写',
        'vial.output': '输出',
        'vial.cacheHit': '缓存命中',
        'vial.total': '总用量',
        'effort.label': '推理',
      },
      en: {
        title: 'Skin',
        desc: 'Four dark and light palettes; accent and corner radius apply instantly.',
        palette: 'Palette',
        accent: 'Accent',
        radius: 'Corners',
        auto: 'Host default',
        cobalt: 'Cobalt',
        iris: 'Iris',
        amber: 'Amber',
        mono: 'Graphite',
        crisp: 'Tight',
        soft: 'Standard',
        round: 'Rounded',
        'facet-obsidian': 'Obsidian',
        'facet-charcoal': 'Charcoal',
        'facet-crystal': 'Crystal',
        'facet-alabaster': 'Alabaster',
        'vial.label': 'Context used',
        'vial.title': 'Context details',
        'vial.used': 'Context used',
        'vial.system': 'System prompt',
        'vial.tools': 'Tools',
        'vial.messages': 'Conversation',
        'vial.input': 'Input',
        'vial.cacheRead': 'Cache read',
        'vial.cacheWrite': 'Cache write',
        'vial.output': 'Output',
        'vial.cacheHit': 'Cache hit',
        'vial.total': 'Total',
        'effort.label': 'Effort',
      },
    }

    /** 试管弹层的宿主 locale 命名空间（注册时传给 slot，t 由宿主注入）。 */
    const VIAL_NS = 'facet-theme'

    const ROW_CSS = [
      '.facet-group{display:flex;flex-direction:column;gap:8px;padding:16px 0;border-bottom:.5px solid var(--dsw-alias-border-l2)}',
      '.facet-title{font-size:14px;font-weight:400;line-height:22px;color:var(--dsw-alias-label-primary)}',
      '.facet-desc{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}',
      '.facet-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.facet-key{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);min-width:48px}',
      '.facet-swatch{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-width:66px;padding:10px 8px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-lg);background:transparent;font:inherit;font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary);cursor:pointer}',
      '.facet-swatch:hover:not([aria-pressed=true]){background:var(--dsw-alias-interactive-bg-hover)}',
      '.facet-swatch[aria-pressed=true]{border-color:var(--dsw-alias-border-selected,var(--dsw-alias-brand-primary));background:var(--dsw-alias-bg-module-platform)}',
      '.facet-preview{display:flex;width:34px;height:22px;border-radius:6px;overflow:hidden;border:.5px solid var(--dsw-alias-border-l3)}',
      '.facet-preview i{display:block;flex:1;height:100%}',
      '.facet-dot{box-sizing:border-box;width:22px;height:22px;border-radius:50%;border:.5px solid var(--dsw-alias-border-l3);cursor:pointer;padding:0}',
      '.facet-dot[aria-pressed=true]{box-shadow:0 0 0 2px var(--dsw-alias-bg-base),0 0 0 3.5px var(--dsw-alias-brand-primary)}',
      '.facet-seg{display:inline-flex;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-sm);overflow:hidden}',
      '.facet-seg button{box-sizing:border-box;padding:6px 12px;border:0;background:transparent;font:inherit;font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary);cursor:pointer}',
      '.facet-seg button+button{border-left:.5px solid var(--dsw-alias-border-l4)}',
      '.facet-seg button[aria-pressed=true]{background:var(--dsw-alias-bg-module-platform)}',
      '.facet-seg button:hover:not([aria-pressed=true]){background:var(--dsw-alias-interactive-bg-hover)}',
    ].join('')

    /** 试管与弹层的样式；随组件渲染成 <style>，不碰宿主 document。 */
    const VIAL_CSS = [
      '.facet-vial{display:inline-flex;align-items:center;gap:5px;padding:2px 4px;border:0;border-radius:6px;background:transparent;font:inherit;color:var(--dsw-alias-label-tertiary);cursor:pointer}',
      '.facet-vial:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}',
      '.facet-vial-tube{position:relative;display:flex;flex-direction:column-reverse;width:9px;height:18px;border:.5px solid var(--dsw-alias-border-l3);border-radius:3px;overflow:hidden;background:var(--dsw-alias-bg-layer-2)}',
      '.facet-vial-seg{display:block;width:100%;min-height:0}',
      '.facet-vial-label{font-size:11px;line-height:18px;font-variant-numeric:tabular-nums}',
      '.facet-vial-fallback{display:inline-flex;align-items:center;gap:5px;padding:2px 4px;font-size:11px;line-height:18px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}',
      '.facet-vial-panel{position:fixed;z-index:2147483000;width:248px;box-sizing:border-box;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);box-shadow:0 10px 28px rgba(0,0,0,.24);font:12px/1.5 -apple-system,BlinkMacSystemFont,sans-serif}',
      '.facet-vial-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}',
      '.facet-vial-pct{font-size:16px;font-weight:500;font-variant-numeric:tabular-nums}',
      '.facet-vial-fig{font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;margin-top:2px}',
      '.facet-vial-rows{margin-top:8px}',
      '.facet-vial-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:2px 0}',
      '.facet-vial-k{display:flex;align-items:center;gap:6px;color:var(--dsw-alias-label-secondary)}',
      '.facet-vial-v{font-variant-numeric:tabular-nums}',
      '.facet-vial-swatch{display:inline-block;width:8px;height:8px;border-radius:2px}',
      '.facet-vial-rule{height:.5px;background:var(--dsw-alias-border-l2);margin:7px 0}',
    ].join('')

    /**
     * 读取浏览器侧偏好。
     * @returns 偏好对象，读取失败时给默认值。
     */
    function readPrefs() {
      const fallback = { palette: 'auto', accent: 'auto', radius: 'soft' }
      try {
        const raw = window.localStorage.getItem(PREF_KEY)
        if (!raw) return fallback
        const parsed = JSON.parse(raw)
        return {
          palette: typeof parsed.palette === 'string' ? parsed.palette : fallback.palette,
          accent: typeof parsed.accent === 'string' ? parsed.accent : fallback.accent,
          radius: typeof parsed.radius === 'string' ? parsed.radius : fallback.radius,
        }
      } catch {
        return fallback
      }
    }

    /**
     * 保存偏好；存不了（隐私模式等）就算了，不影响本次会话生效。
     * @param prefs - 完整偏好对象。
     */
    function writePrefs(prefs) {
      try {
        window.localStorage.setItem(PREF_KEY, JSON.stringify(prefs))
      } catch {
        /* 忽略：本次会话仍然生效 */
      }
    }

    /**
     * 取当前语言下的文案函数。
     * @param ctx - 客户端上下文。
     * @returns 文案函数。
     */
    function translator(ctx) {
      const dictFor = () => {
        let id = 'en'
        try {
          const snapshot = ctx.locale.getLocale()
          id = String(snapshot && (snapshot.id || snapshot.locale) || 'en')
        } catch {
          /* 用英文 */
        }
        return id.toLowerCase().startsWith('zh') ? COPY.zh : COPY.en
      }
      // 每次取词都读一次当前语言：插件 apply 时 locale 可能还没 adopt。
      return key => {
        const dict = dictFor()
        return dict[key] || COPY.en[key] || key
      }
    }

    /**
     * 建立偏好控制器：这是行控件与 apply 之间唯一的写入口。
     * @param ctx - 客户端上下文。
     * @returns 控制器。
     */
    function createController(ctx) {
      const prefs = readPrefs()
      const listeners = new Set()
      let layerDisposer = null
      let ownWrite = false
      let watchExternal = false

      /** 主题 id 是否本插件注册的。 */
      function isFacet(id) {
        return THEMES.some(theme => theme.id === id)
      }

      /** 当前生效的主题 id。 */
      function activeId() {
        try {
          return ctx.theme.getTheme().active.id
        } catch {
          return ''
        }
      }

      /** 宿主自己持久化的偏好（light / dark / system），与本插件主题无关。 */
      let hostPreference = 'system'

      /** 记住切走前的宿主偏好，供「跟随宿主」还原。 */
      function rememberHostPreference() {
        try {
          const preference = ctx.theme.getTheme().preference
          if (preference === 'light' || preference === 'dark' || preference === 'system') {
            hostPreference = preference
          }
        } catch {
          /* 读不到就沿用上一次记下的值 */
        }
      }

      /** 把宿主偏好写回去；setTheme 对内置 id 会落盘，所以下次启动也是宿主的样子。 */
      function restoreHostPreference() {
        try {
          if (ctx.theme.getTheme().preference === hostPreference) return
        } catch {
          /* 下面照样尝试写回 */
        }
        ownWrite = true
        try {
          ctx.theme.setTheme(hostPreference)
        } catch {
          /* 宿主服务不可用时忽略 */
        } finally {
          ownWrite = false
        }
      }

      /** 把配色偏好写进主题服务；「跟随宿主」时还原宿主自己的明暗偏好。 */
      function syncPalette() {
        if (prefs.palette === 'auto') return
        if (!isFacet(prefs.palette)) return
        if (activeId() === prefs.palette) return
        rememberHostPreference()
        ownWrite = true
        try {
          ctx.theme.setTheme(prefs.palette)
        } catch {
          /* 本插件没注册成功时不抛给宿主 UI */
        } finally {
          ownWrite = false
        }
      }

      /** 把强调色 + 圆角合并成一层，整体替换（同一 source 重复调用即整层替换）。 */
      function syncLayer() {
        const accent = ACCENTS.find(item => item.id === prefs.accent)
        const radius = RADII.find(item => item.id === prefs.radius)
        const tokens = Object.assign({}, accent ? accent.tokens : {}, radius ? radius.tokens : {})
        const present = Object.keys(tokens).length > 0
        if (layerDisposer) {
          layerDisposer()
          layerDisposer = null
        }
        if (!present) return
        try {
          layerDisposer = ctx.theme.overrideTokens(LAYER_SOURCE, tokens)
        } catch {
          layerDisposer = null
        }
      }

      /** 应用全部偏好。 */
      function sync() {
        syncPalette()
        syncLayer()
      }

      /** 落盘 + 应用 + 通知行控件。 */
      function commit() {
        writePrefs(prefs)
        sync()
        listeners.forEach(listener => listener())
      }

      // 宿主启动时会异步 adopt 自己的持久偏好，可能盖掉刚写的配色；短窗口内补写一次。
      const reassert = window.setTimeout(() => {
        if (!ownWrite && prefs.palette !== 'auto' && !isFacet(activeId())) syncPalette()
        watchExternal = true
      }, 400)

      /** 用户在宿主 Appearance 行改用内置明暗时，把本插件退回「跟随宿主」。 */
      function onThemeChange() {
        if (!watchExternal || ownWrite) return
        if (prefs.palette === 'auto' || !isFacet(prefs.palette)) return
        const id = activeId()
        if (id === prefs.palette || id === '') return
        prefs.palette = 'auto'
        writePrefs(prefs)
        listeners.forEach(listener => listener())
      }

      const themeDisposer = ctx.on('theme/change', onThemeChange)

      return {
        get: () => ({ palette: prefs.palette, accent: prefs.accent, radius: prefs.radius }),
        subscribe(listener) {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        setPalette(id) {
          // 切回「跟随宿主」要把宿主偏好写回去，否则界面不动、只有按钮高亮。
          if (id === 'auto') restoreHostPreference()
          prefs.palette = id
          commit()
        },
        setAccent(id) {
          prefs.accent = id
          commit()
        },
        setRadius(id) {
          prefs.radius = id
          commit()
        },
        sync,
        dispose() {
          window.clearTimeout(reassert)
          themeDisposer()
          listeners.clear()
          if (layerDisposer) {
            layerDisposer()
            layerDisposer = null
          }
        },
      }
    }

    /**
     * 设置页 General 分区的一行：配色 / 强调色 / 圆角。
     * @param props - 本插件自己注入的面。
     * @returns 行元素树。
     */
    function FacetRow({ controller, t }) {
      const [prefs, setPrefs] = React.useState(controller.get())
      React.useEffect(() => controller.subscribe(() => setPrefs(controller.get())), [controller])

      const palette = [{ id: 'auto', title: t('auto'), swatch: null }].concat(
        THEMES.map(theme => ({
          id: theme.id,
          title: t(theme.id),
          swatch: [theme.tokens['--dsw-specific-sidebar-fill'], theme.tokens['--dsw-alias-bg-base']],
        })),
      )
      const accents = [{ id: 'auto', title: t('auto'), dot: 'transparent' }].concat(
        ACCENTS.map(item => ({ id: item.id, title: t(item.id), dot: item.tokens['--dsw-alias-brand-primary'].light })),
      )
      const radii = [
        RADII.find(item => item.id === 'crisp'),
        { id: 'soft', title: t('soft') },
        RADII.find(item => item.id === 'round'),
      ].filter(Boolean).map(item => ({ id: item.id, title: item.title || t(item.id) }))

      return React.createElement(
        React.Fragment,
        null,
        React.createElement('style', null, ROW_CSS),
        React.createElement(
          'div',
          { className: 'facet-group' },
          React.createElement('div', { className: 'facet-title' }, t('title')),
          React.createElement('div', { className: 'facet-desc' }, t('desc')),
          React.createElement(
            'div',
            { className: 'facet-row' },
            React.createElement('span', { className: 'facet-key' }, t('palette')),
            palette.map(item =>
              React.createElement(
                'button',
                {
                  key: item.id,
                  type: 'button',
                  className: 'facet-swatch',
                  'aria-pressed': prefs.palette === item.id,
                  title: item.title,
                  onClick: () => controller.setPalette(item.id),
                },
                item.swatch === null
                  ? React.createElement('span', {
                      className: 'facet-preview',
                      style: {
                        background: 'linear-gradient(90deg, var(--dsw-specific-sidebar-fill) 50%, var(--dsw-alias-bg-base) 50%)',
                      },
                    })
                  : React.createElement(
                      'span',
                      { className: 'facet-preview' },
                      React.createElement('i', { style: { background: item.swatch[0] } }),
                      React.createElement('i', { style: { background: item.swatch[1] } }),
                    ),
                React.createElement('span', null, item.title),
              ),
            ),
          ),
          React.createElement(
            'div',
            { className: 'facet-row' },
            React.createElement('span', { className: 'facet-key' }, t('accent')),
            accents.map(item =>
              React.createElement('button', {
                key: item.id,
                type: 'button',
                className: 'facet-dot',
                'aria-pressed': prefs.accent === item.id,
                title: item.title,
                'aria-label': item.title,
                style: {
                  background: item.dot === 'transparent' ? 'var(--dsw-alias-bg-layer-2)' : item.dot,
                },
                onClick: () => controller.setAccent(item.id),
              }),
            ),
          ),
          React.createElement(
            'div',
            { className: 'facet-row' },
            React.createElement('span', { className: 'facet-key' }, t('radius')),
            React.createElement(
              'div',
              { className: 'facet-seg' },
              radii.map(item =>
                React.createElement(
                  'button',
                  {
                    key: item.id,
                    type: 'button',
                    'aria-pressed': prefs.radius === item.id,
                    onClick: () => controller.setRadius(item.id),
                  },
                  item.title,
                ),
              ),
            ),
          ),
        ),
      )
    }

    /**
     * 紧凑 token 数：K / M 一位小数。
     * @param value - token 数。
     * @returns 展示文本。
     */
    function compactTokens(value) {
      if (value >= 1000000) return (Math.round(value / 100000) / 10) + 'M'
      if (value >= 1000) return (Math.round(value / 100) / 10) + 'K'
      return String(value)
    }

    /**
     * 上下文试管：dock 里的一枚小玻璃管（水位 + 分片），点击打开 token 明细弹层。
     * 挂在 dock 的 shipped 'usage' 格位上（同 id + 更低 priority 遮蔽原生药丸）。
     * @param props - dock 标准 props（useProjection）与手动传入的 t。
     * @returns 试管；无上下文容量时退回原生式用量药丸；无任何数据时渲染空。
     */
    function VialCell(props) {
      const view = typeof props.useProjection === 'function' ? props.useProjection : () => undefined
      const t = typeof props.t === 'function' ? props.t : key => key
      const pressure = view('contextPressure')
      const breakdown = view('contextBreakdown')
      const usage = view('tokenUsage')
      const [open, setOpen] = React.useState(false)
      const [anchorPos, setAnchorPos] = React.useState(null)
      const rootRef = React.useRef(null)
      const panelRef = React.useRef(null)

      const used = pressure === undefined
        ? undefined
        : pressure.projectedTokens !== undefined ? pressure.projectedTokens : pressure.pressureTokens
      const capacity = pressure === undefined ? undefined : pressure.contextWindow
      const hasPressure = used !== undefined && capacity !== undefined && capacity > 0
      const percent = hasPressure ? Math.min(100, Math.round(used / capacity * 100)) : null

      const billed = usage === undefined
        ? 0
        : usage.uncachedInputTokens + usage.cacheReadTokens + usage.cacheWriteTokens
      const total = usage === undefined ? 0 : billed + usage.outputTokens
      const cacheHit = usage !== undefined && billed > 0
        ? Math.round(usage.cacheReadTokens / billed * 100)
        : null

      React.useEffect(() => {
        if (!open) return undefined
        const root = rootRef.current
        if (root === null) return undefined
        const rect = root.getBoundingClientRect()
        const width = 248
        const left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.left + rect.width / 2 - width / 2))
        setAnchorPos({ bottom: window.innerHeight - rect.top + 6, left })
        const onPointerDown = event => {
          if (rootRef.current !== null && rootRef.current.contains(event.target)) return
          if (panelRef.current !== null && panelRef.current.contains(event.target)) return
          setOpen(false)
        }
        const onKeyDown = event => {
          if (event.key === 'Escape') setOpen(false)
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown)
        }
      }, [open])

      // 没有上下文容量时退回原生式用量药丸，避免替换后丢掉 token 读数。
      if (!hasPressure) {
        if (total === 0) return null
        const text = cacheHit === null
          ? compactTokens(total)
          : compactTokens(total) + ' · ' + t('vial.cacheHit') + ' ' + cacheHit + '%'
        return React.createElement('span', { className: 'facet-vial-fallback' }, text)
      }

      const parts = []
      if (breakdown === undefined) {
        parts.push({ key: 'total', width: percent, color: 'var(--dsw-alias-brand-primary)' })
      } else {
        const sum = breakdown.systemTokens + breakdown.toolsTokens + breakdown.messageTokens
        if (sum <= 0) {
          parts.push({ key: 'total', width: percent, color: 'var(--dsw-alias-brand-primary)' })
        } else {
          parts.push({ key: 'system', width: percent * breakdown.systemTokens / sum, color: 'var(--dsw-alias-chart-system)' })
          parts.push({ key: 'tools', width: percent * breakdown.toolsTokens / sum, color: 'var(--dsw-alias-chart-tools)' })
          parts.push({ key: 'messages', width: percent * breakdown.messageTokens / sum, color: 'var(--dsw-alias-chart-messages)' })
        }
      }

      const row = (label, color, value) => React.createElement('div', { className: 'facet-vial-row', key: label },
        React.createElement('span', { className: 'facet-vial-k' },
          color === null ? null : React.createElement('span', { className: 'facet-vial-swatch', style: { background: color } }),
          label),
        React.createElement('span', { className: 'facet-vial-v' }, value))

      const panel = React.createElement('div', {
        ref: panelRef,
        className: 'facet-vial-panel',
        role: 'dialog',
        'aria-label': t('vial.title'),
        style: anchorPos === null ? { visibility: 'hidden' } : { bottom: anchorPos.bottom, left: anchorPos.left },
      },
        React.createElement('div', { className: 'facet-vial-head' },
          React.createElement('span', null, t('vial.used')),
          React.createElement('span', { className: 'facet-vial-pct' }, percent + '%')),
        React.createElement('div', { className: 'facet-vial-fig' },
          '~' + compactTokens(used) + ' / ' + compactTokens(capacity)),
        React.createElement('div', { className: 'facet-vial-rows' },
          breakdown === undefined ? null : row(t('vial.system'), 'var(--dsw-alias-chart-system)', '~' + compactTokens(breakdown.systemTokens)),
          breakdown === undefined ? null : row(t('vial.tools'), 'var(--dsw-alias-chart-tools)', '~' + compactTokens(breakdown.toolsTokens)),
          breakdown === undefined ? null : row(t('vial.messages'), 'var(--dsw-alias-chart-messages)', '~' + compactTokens(breakdown.messageTokens))),
        usage === undefined ? null : React.createElement('div', null,
          React.createElement('div', { className: 'facet-vial-rule' }),
          row(t('vial.input'), null, compactTokens(usage.uncachedInputTokens)),
          usage.cacheReadTokens === 0 ? null : row(t('vial.cacheRead'), null, compactTokens(usage.cacheReadTokens)),
          usage.cacheWriteTokens === 0 ? null : row(t('vial.cacheWrite'), null, compactTokens(usage.cacheWriteTokens)),
          row(t('vial.output'), null, compactTokens(usage.outputTokens))),
        React.createElement('div', { className: 'facet-vial-rule' }),
        React.createElement('div', { className: 'facet-vial-fig' },
          t('vial.total') + ' ' + compactTokens(total) + (cacheHit === null ? '' : ' · ' + t('vial.cacheHit') + ' ' + cacheHit + '%')))

      return React.createElement(React.Fragment, null,
        React.createElement('style', null, VIAL_CSS),
        React.createElement('button', {
          ref: rootRef,
          type: 'button',
          className: 'facet-vial',
          'aria-haspopup': 'dialog',
          'aria-expanded': open,
          'aria-label': t('vial.label') + ' ' + percent + '%',
          onClick: () => setOpen(!open),
        },
          React.createElement('span', { className: 'facet-vial-tube', 'aria-hidden': true },
            parts.map(part => React.createElement('span', {
              key: part.key,
              className: 'facet-vial-seg',
              style: { height: part.width + '%', background: part.color },
            }))),
          React.createElement('span', { className: 'facet-vial-label' }, percent + '%')),
        open ? createPortal(panel, document.body) : null)
    }

    /** 推理档位的分段按钮样式（模型点击栏的菜单行，GPT 风格）。 */
    const EFFORT_CSS = [
      '.facet-effort{display:flex;align-items:center;gap:10px;padding:8px 12px;border-top:.5px solid var(--dsw-alias-border-l2)}',
      '.facet-effort-key{flex:none;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}',
      '.facet-effort-chips{display:flex;flex:1;flex-wrap:wrap;justify-content:flex-end;gap:6px}',
      '.facet-effort-chip{box-sizing:border-box;padding:2px 10px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:transparent;font:inherit;font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);cursor:pointer}',
      '.facet-effort-chip:hover:not([aria-pressed="true"]):not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}',
      '.facet-effort-chip[aria-pressed="true"]{border-color:transparent;background:var(--dsw-alias-brand-primary);color:#fff}',
      '.facet-effort-chip:disabled{opacity:.45;cursor:default}',
    ].join('')

    /**
     * 推理档位分段按钮：放进模型点击栏（conversation.input.model.options），
     * 一点即切，不必再进「推理等级」二级页；样式对齐 GPT 的档位选择器。
     * @param props - 菜单行 props（locked / dismiss / reportFailure / sessionId）与手动传入的 ctx / t。
     * @returns 分段行；当前模型没有档位时渲染空。
     */
    function EffortSlider(props) {
      const t = typeof props.t === 'function' ? props.t : key => key
      const ctx = props.ctx
      const sessionId = props.sessionId
      const [state, setState] = React.useState(null)
      const [draft, setDraft] = React.useState(null)
      const directoryRef = React.useRef(null)

      React.useEffect(() => {
        const service = ctx.get('modelDirectories')
        if (service === undefined || sessionId === undefined) return undefined
        let directory
        try {
          directory = service.directoryFor(sessionId)
        } catch {
          return undefined
        }
        directoryRef.current = directory
        const read = () => setState(directory.store.getSnapshot())
        read()
        void directory.load().catch(() => {})
        const unsubscribe = directory.store.subscribe(read)
        return () => {
          directoryRef.current = null
          if (typeof unsubscribe === 'function') unsubscribe()
        }
      }, [ctx, sessionId])

      if (state === null || state.current === null) return null
      const current = state.current
      const group = state.groups.find(item => item.id === current.provider)
      const model = group === undefined ? undefined : group.models.find(item => item.id === current.model)
      const reasoning = model === undefined ? undefined : model.reasoning
      const efforts = reasoning === undefined ? [] : reasoning.efforts
      // 只有「缺省 + 至少一个真实档位」才值得画滑轨。
      if (efforts.length < 2) return null
      const saved = current.reasoningEffort !== undefined ? current.reasoningEffort : reasoning.defaultEffort
      const activeId = draft !== null ? draft : saved
      const index = Math.max(0, efforts.findIndex(level => level.id === activeId))

      /** 点一个档位就提交一次。 */
      const commit = nextIndex => {
        const effort = efforts[nextIndex]
        const directory = directoryRef.current
        if (effort === undefined || directory === null) return
        setDraft(effort.id)
        directory.select({ provider: current.provider, model: current.model, reasoningEffort: effort.id })
          .then(result => {
            if (!result.ok) {
              setDraft(null)
              if (typeof props.reportFailure === 'function') props.reportFailure(result.error.message)
            }
          })
          .catch(() => { setDraft(null) })
      }

      return React.createElement(React.Fragment, null,
        React.createElement('style', null, EFFORT_CSS),
        React.createElement('div', { className: 'facet-effort' },
          React.createElement('span', { className: 'facet-effort-key' }, t('effort.label')),
          React.createElement('div', { className: 'facet-effort-chips', role: 'group', 'aria-label': t('effort.label') },
            efforts.map((level, levelIndex) => React.createElement('button', {
              key: level.id,
              type: 'button',
              className: 'facet-effort-chip',
              'aria-pressed': levelIndex === index,
              disabled: props.locked === true,
              onClick: () => commit(levelIndex),
            }, level.name !== undefined ? level.name : level.id)))))
    }
    return {
      inject: ['theme', 'slots', 'locale'],
      apply(ctx) {
        // 四个主题随插件装卸：ctx.effect 把 disposer 交给插件上下文。
        for (const theme of THEMES) {
          ctx.effect(() => ctx.theme.register(theme))
        }

        const controller = createController(ctx)
        const t = translator(ctx)
        ctx.effect(() => () => controller.dispose())
        ctx.effect(() => {
          controller.sync()
          return () => {}
        })

        // ---- 试管已按用户要求停用（2026-12-01 16:50）：恢复原生 usage 药丸。
        // 实现保留在 VialCell / VIAL_CSS 里；要恢复接管，取消下面注释并保留 priority: -1。
        // 合并进原生圆环不可行：ContextMeter 是 InputBar 硬编码组件，面板无插槽（见 NOTES 第九节）。
        ctx.effect(() => ctx.locale.register(VIAL_NS, COPY))
        // ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
        //   name: 'conversation.composer.dock', id: 'usage', order: 1, priority: -1, locale: VIAL_NS,
        // }, props => React.createElement(VialCell, Object.assign({}, props, { t: typeof props.t === 'function' ? props.t : t }))))

        // ---- v0.2 推理滑轨：放进模型点击栏（模型/推理等级两行之后、菜单底部）。
        // 打开模型菜单即可拖档位，不必再进「推理等级」二级页；无档位或只有一档时整行隐藏。
        ctx.slots.inject('conversation.input.model.options', () => ctx.slots.register({
          name: 'conversation.input.model.options',
          id: 'facet-effort',
          order: 50,
          locale: VIAL_NS,
        }, props => React.createElement(EffortSlider, Object.assign({}, props, {
          ctx,
          t: typeof props.t === 'function' ? props.t : t,
        }))))

        ctx.slots.inject('settings.general.item', () => ctx.slots.register(
          { name: 'settings.general.item', id: 'facet-theme', order: 13 },
          () => React.createElement(FacetRow, { controller, t }),
        ))
      },
    }
  },
})