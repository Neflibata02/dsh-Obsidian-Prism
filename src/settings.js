import { ACCENTS, RADII, THEMES } from './themes.js'
import { GLASS_LEVELS, clearGlassStyle, glassTokens, syncGlassStyle } from './glass.js'

/** 浏览器侧偏好键；主题 id 进不了宿主内置 schema，所以选择由本插件自己保存。 */
const PREF_KEY = 'facet-theme:prefs'
/** 动态包的图层身份会被门面钉成包 id，三个外观设置共用一层。 */
const LAYER_SOURCE = 'facet-theme/layers'

/** 设置行文案；跟随宿主语言，缺条目回退英文。 */
export const COPY = {
  zh: {
    title: '皮肤',
    desc: '调整配色、强调色和圆角。光学磨砂适用于 Facet 配色。',
    palette: '配色',
    accent: '强调色',
    radius: '圆角',
    glass: '光学磨砂',
    'glass.off': '关闭',
    'glass.standard': '标准',
    'glass.strong': '强化',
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
    'vial.setting': '上下文水波试管',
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
    'pet.label': '像素伙伴',
  },
  en: {
    title: 'Skin',
    desc: 'Adjust the palette, accent, and corners. Optical glass is available with Facet palettes.',
    palette: 'Palette',
    accent: 'Accent',
    radius: 'Corners',
    glass: 'Optical glass',
    'glass.off': 'Off',
    'glass.standard': 'Standard',
    'glass.strong': 'Enhanced',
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
    'vial.setting': 'Context wave vial',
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
    'pet.label': 'Pixel companion',
  },
}

const ROW_CSS = [
  '.facet-group{display:flex;flex-direction:column;gap:8px;padding:16px 0;border-bottom:.5px solid var(--dsw-alias-border-l2)}',
  '.facet-title{font-size:14px;font-weight:400;line-height:22px;color:var(--dsw-alias-label-primary)}',
  '.facet-desc{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}',
  '.facet-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
  '.facet-key{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);min-width:76px}',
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
  '.facet-seg button:hover:not(:disabled):not([aria-pressed=true]){background:var(--dsw-alias-interactive-bg-hover)}',
  '.facet-seg button:disabled{cursor:default;opacity:.5}',
  '.facet-dock-switches{column-gap:20px}',
  '.facet-switch{display:inline-flex;align-items:center;gap:8px;padding:4px 0;border:0;background:transparent;border-radius:var(--dsw-radius-sm);color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:18px;cursor:pointer}',
  '.facet-switch-track{box-sizing:border-box;width:30px;height:17px;padding:2px;border:1px solid var(--dsw-alias-border-l3);border-radius:999px;background:var(--dsw-alias-bg-layer-2);transition:background-color .18s,border-color .18s}',
  '.facet-switch-track::before{content:"";display:block;width:11px;height:11px;border-radius:50%;background:var(--dsw-alias-label-secondary);transition:transform .18s}',
  '.facet-switch[aria-checked=true] .facet-switch-track{border-color:transparent;background:var(--dsw-alias-brand-primary)}',
  '.facet-switch[aria-checked=true] .facet-switch-track::before{transform:translateX(13px);background:var(--dsw-alias-label-on-color,#fff)}',
  '.facet-switch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
  '@media(prefers-reduced-motion:reduce){.facet-switch-track,.facet-switch-track::before{transition:none}}',
].join('')

/**
 * 读取浏览器侧偏好。
 * @returns 偏好对象，读取失败时给默认值。
 */
function readPrefs() {
  const fallback = { palette: 'auto', accent: 'auto', radius: 'soft', glass: 'off', vialEnabled: true, showPet: true }
  try {
    const raw = window.localStorage.getItem(PREF_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return {
      palette: THEMES.some(theme => theme.id === parsed.palette) ? parsed.palette : fallback.palette,
      accent: typeof parsed.accent === 'string' ? parsed.accent : fallback.accent,
      radius: typeof parsed.radius === 'string' ? parsed.radius : fallback.radius,
      glass: GLASS_LEVELS.includes(parsed.glass) ? parsed.glass : fallback.glass,
      vialEnabled: typeof parsed.vialEnabled === 'boolean' ? parsed.vialEnabled : fallback.vialEnabled,
      showPet: typeof parsed.showPet === 'boolean' ? parsed.showPet : fallback.showPet,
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
export function translator(ctx) {
  const dictFor = () => {
    let id = 'en'
    try {
      const snapshot = ctx.locale.getLocale()
      id = String(snapshot?.active || snapshot?.id || snapshot?.locale || 'en')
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
export function createController(ctx) {
  const prefs = readPrefs()
  const listeners = new Set()
  let layerDisposer = null
  let ownWrites = 0
  let pendingLayerSync = false
  let watchExternal = false
  let disposed = false

  /** 标记本插件发起的 theme 写操作（setTheme / overrideTokens / disposer），避免触发 onThemeChange 重入循环。 */
  function withOwnWrite(fn) {
    ownWrites += 1
    try {
      return fn()
    } finally {
      ownWrites -= 1
    }
  }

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
    withOwnWrite(() => {
      try {
        ctx.theme.setTheme(hostPreference)
      } catch {
        /* 宿主服务不可用时忽略 */
      }
    })
  }

  /** 把配色偏好写进主题服务。 */
  function syncPalette() {
    if (prefs.palette === 'auto' || activeId() === prefs.palette) return
    rememberHostPreference()
    withOwnWrite(() => {
      try {
        ctx.theme.setTheme(prefs.palette)
      } catch {
        /* 本插件没注册成功时不抛给宿主 UI */
      }
    })
  }

  function clearLayer() {
    clearGlassStyle()
    const dispose = layerDisposer
    layerDisposer = null
    if (dispose) withOwnWrite(dispose)
  }

  /** 强调色与圆角可叠加宿主主题。磨砂材质与光影样式取值来自当前 Facet 配色。 */
  function syncLayer() {
    if (disposed) return clearLayer()
    const id = activeId()
    const theme = THEMES.find(item => item.id === id && item.id === prefs.palette)
    syncGlassStyle(theme, prefs.glass)
    const tokens = {
      ...ACCENTS.find(item => item.id === prefs.accent)?.tokens,
      ...RADII.find(item => item.id === prefs.radius)?.tokens,
      ...(theme && glassTokens(theme, prefs.glass)),
    }
    if (Object.keys(tokens).length === 0) {
      const dispose = layerDisposer
      layerDisposer = null
      if (dispose) withOwnWrite(dispose)
      return
    }

    const dispose = layerDisposer
    withOwnWrite(() => {
      try {
        layerDisposer = ctx.theme.overrideTokens(LAYER_SOURCE, tokens)
      } catch {
        layerDisposer = null
      }
      dispose?.()
    })
  }

  /** 应用全部偏好。 */
  function sync() {
    syncPalette()
    syncLayer()
  }

  /** 落盘、应用主题偏好并通知控件。 */
  function commit({ syncTheme = true } = {}) {
    writePrefs(prefs)
    if (syncTheme) sync()
    listeners.forEach(listener => listener())
  }

  // 宿主启动时会异步 adopt 自己的持久偏好，可能盖掉刚写的配色；短窗口内补写一次。
  const reassert = window.setTimeout(() => {
    if (prefs.palette !== 'auto' && activeId() !== prefs.palette) sync()
    watchExternal = true
  }, 400)

  /** 用户在宿主 Appearance 行改用内置明暗时，把本插件退回「跟随宿主」。 */
  function onThemeChange() {
    if (ownWrites > 0 || prefs.palette === 'auto') return
    const id = activeId()
    if (id === prefs.palette || id === '') return
    clearGlassStyle()
    // 等当前快照完成派发，避免主题 presenter 用旧快照盖回已移除的 token。
    if (!pendingLayerSync) {
      pendingLayerSync = true
      queueMicrotask(() => {
        pendingLayerSync = false
        if (!disposed && activeId() !== prefs.palette) syncLayer()
      })
    }
    if (!watchExternal) return
    prefs.palette = 'auto'
    writePrefs(prefs)
    listeners.forEach(listener => listener())
  }

  const themeDisposer = ctx.on('theme/change', onThemeChange)

  return {
    get: () => ({ ...prefs }),
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    setPalette(id) {
      prefs.palette = id
      if (id === 'auto') {
        clearLayer()
        if (isFacet(activeId())) restoreHostPreference()
      }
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
    setGlass(id) {
      prefs.glass = id
      commit()
    },
    setVialEnabled(enabled) {
      if (prefs.vialEnabled === enabled) return
      prefs.vialEnabled = enabled
      commit({ syncTheme: false })
    },
    setPetVisible(visible) {
      if (prefs.showPet === visible) return
      prefs.showPet = visible
      commit({ syncTheme: false })
    },
    sync,
    dispose() {
      disposed = true
      window.clearTimeout(reassert)
      themeDisposer()
      listeners.clear()
      clearLayer()
      if (isFacet(activeId())) restoreHostPreference()
    },
  }
}

export function createFacetRow(React) {
  /**
   * 设置页 General 分区的皮肤控件。
   * @param props - 本插件自己注入的面。
   * @returns 行元素树。
   */
  return function FacetRow({ controller, t }) {
    const [prefs, setPrefs] = React.useState(controller.get())
    React.useEffect(() => controller.subscribe(() => setPrefs(controller.get())), [controller])
    const followsHost = prefs.palette === 'auto'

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

    const dockSwitch = (label, checked, onClick) => React.createElement(
      'button',
      { type: 'button', className: 'facet-switch', role: 'switch', 'aria-checked': checked, onClick },
      t(label),
      React.createElement('span', { className: 'facet-switch-track', 'aria-hidden': true }),
    )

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
            { className: 'facet-seg', role: 'group', 'aria-label': t('radius') },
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
        React.createElement(
          'div',
          { className: 'facet-row' },
          React.createElement('span', { className: 'facet-key' }, t('glass')),
          React.createElement(
            'div',
            { className: 'facet-seg', role: 'group', 'aria-label': t('glass') },
            GLASS_LEVELS.map(id =>
              React.createElement(
                'button',
                {
                  key: id,
                  type: 'button',
                  disabled: followsHost,
                  'aria-pressed': prefs.glass === id,
                  onClick: () => controller.setGlass(id),
                },
                t(`glass.${id}`),
              ),
            ),
          ),
        ),
        React.createElement(
          'div',
          { className: 'facet-row facet-dock-switches' },
          dockSwitch('vial.setting', prefs.vialEnabled, () => controller.setVialEnabled(!controller.get().vialEnabled)),
          dockSwitch('pet.label', prefs.showPet, () => controller.setPetVisible(!controller.get().showPet)),
        ),
      ),
    )
  }
}
