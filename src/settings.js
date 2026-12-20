import { ACCENTS, RADII, THEMES, resolvePairedTheme } from './themes.js'
import { GLASS_LEVELS, clearGlassStyle, glassTokens, syncGlassStyle } from './glass.js'
import mascotRig from './vendor/dual-mascot-rig.cjs'

export const AUTO_PAIR_MODES = ['off', 'cool', 'warm']
export const PET_ROSTERS = ['quad', 'crab', 'quad-minis']
export const PET_KINDS = ['whale', 'clawd', 'dragon', 'cat']
export const PET_SIZES = ['sm', 'md']
export const PET_HABITATS = ['auto', ...(mascotRig?.HABITAT_MODES || [])]
const PET_META = {
  whale: { color: '#4e6fff' },
  clawd: { color: '#d97757' },
  dragon: { color: '#7e95cc' },
  cat: { color: '#947fd6' },
}
const DEFAULT_WINTER_PETS = { whale: true, clawd: true, dragon: true, cat: true }

/** 浏览器侧偏好键；主题 id 进不了宿主内置 schema，所以选择由本插件自己保存。 */
const PREF_KEY = 'dsh-obsidian-prism:prefs'
/** 动态包的图层身份会被门面钉成包 id，三个外观设置共用一层。 */
const LAYER_SOURCE = 'dsh-obsidian-prism/layers'

/** 设置行文案；跟随宿主语言，缺条目回退英文。 */
export const COPY = {
  zh: {
    title: '皮肤',
    desc: '调整配色、强调色和连续圆角的大小。光学磨砂适用于 Obsidian Prism 配色。',
    palette: '配色',
    autoPair: '自动配对',
    'autoPair.aria': '随系统自动配对深/浅预设',
    'autoPair.off': '关闭',
    'autoPair.cool': '冷色 · 黑曜/晶石',
    'autoPair.warm': '暖色 · 暖炭/雪石',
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
    'effort.label': '推理等级',
    'effort.default': '提供商默认',
    'effort.error': '推理等级切换失败',
    'pet.label': '像素伙伴',
    'pet.roster': '伙伴阵容',
    'pet.roster.quad': '四宠同台',
    'pet.roster.crab': '双宠经典',
    'pet.roster.quad-minis': '四宠 + 迷你蟹',
    'pet.kind.whale': '蓝鲸',
    'pet.kind.clawd': 'Clawd',
    'pet.kind.dragon': '小龙',
    'pet.kind.cat': '紫猫',
    'pet.order.title': '出场顺序',
    'pet.order.hint': '点头像增减成员，拖动名字排序，点名字设为领队。',
    'pet.order.leader': '当前领队',
    'pet.order.setLeader': '设为领队',
    'pet.order.minOne': '至少保留 1 只伙伴',
    'pet.winter.all': '全员冬装',
    'pet.winter.togglePet': '切换单宠冬装',
    'pet.snow': '打字落雪',
    'pet.size': '尺寸',
    'pet.size.sm': '小巧',
    'pet.size.md': '标准',
    'pet.minis': '迷你蟹',
    'pet.sleepOnIdle': '空闲时打盹',
    'pet.habitat': '桌面摆件',
    'pet.habitat.auto': '昼夜自动',
    'pet.habitat.lamp': '台灯',
    'pet.habitat.lantern': '灯笼',
    'pet.habitat.candle': '蜡烛',
    'pet.habitat.campfire': '篝火',
    'pet.habitat.crystal': '水晶',
    'pet.habitat.starjar': '星光瓶',
    'pet.habitat.cactus': '仙人掌',
    'pet.habitat.hourglass': '沙漏',
    'pet.habitat.coffee': '咖啡',
    'pet.habitat.books': '书堆',
    'pet.habitat.vinyl': '黑胶',
    'heroSweep.label': '首页流体色散',
    'heatmap.setting': '首页活跃热力图',
    'sessionManager.setting': '会话管理',
    'sessionManager.facetOnly': '选择一套 Obsidian Prism 配色后可启用会话管理',
    'heatmap.title': '活跃概览',
    'heatmap.sessions': '次会话',
    'heatmap.sessionOne': '次会话',
    'heatmap.activeDays': '天活跃',
    'heatmap.streak': '天连续',
    'heatmap.window': '近 26 周',
    'heatmap.scope': '每个主会话按最近更新日期计一次',
    'heatmap.footnote': '每格 = 1 天活跃度 · 仅统计本地会话',
    'heatmap.workspaceFilter': '按工作区筛选',
    'heatmap.allWorkspaces': '全部工作区',
    'heatmap.ungrouped': '未分组',
    'heatmap.rangeFilter': '统计时间范围',
    'heatmap.range.all': '全部',
    'heatmap.range.30d': '30 天',
    'heatmap.range.7d': '7 天',
    'heatmap.kpi.sessions': '会话',
    'heatmap.kpi.activeDays': '活跃天数',
    'heatmap.kpi.tokens': '总用量',
    'heatmap.kpi.cacheHit': '缓存命中',
    'heatmap.active': '活跃',
    'heatmap.archived': '归档',
    'heatmap.localOnly': '仅本地会话',
    'heatmap.inShort': '入',
    'heatmap.outShort': '出',
    'heatmap.cacheShort': '缓',
    'heatmap.noUsage': '暂无 Token 记录',
    'heatmap.less': '少',
    'heatmap.more': '多',
    'heatmap.none': '无会话',
    'heatmap.collapse': '收起活跃概览',
    'heatmap.expand': '展开活跃概览',
  },
  en: {
    title: 'Skin',
    desc: 'Adjust the palette, accent, and squircle corner size. Optical glass is available with Obsidian Prism palettes.',
    palette: 'Palette',
    autoPair: 'Auto pair',
    'autoPair.aria': 'Auto-pair dark and light presets with system',
    'autoPair.off': 'Off',
    'autoPair.cool': 'Cool · Obsidian/Crystal',
    'autoPair.warm': 'Warm · Charcoal/Alabaster',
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
    'effort.label': 'Reasoning level',
    'effort.default': 'Provider default',
    'effort.error': 'Could not change the reasoning level',
    'pet.label': 'Pixel companions',
    'pet.roster': 'Pet roster',
    'pet.roster.quad': 'Quad squad',
    'pet.roster.crab': 'Classic duo',
    'pet.roster.quad-minis': 'Quad + Minis',
    'pet.kind.whale': 'Whale',
    'pet.kind.clawd': 'Clawd',
    'pet.kind.dragon': 'Dragon',
    'pet.kind.cat': 'Cat',
    'pet.order.title': 'Lineup order',
    'pet.order.hint': 'Click avatars to add/remove, drag names to reorder, click a name to set leader.',
    'pet.order.leader': 'Leader',
    'pet.order.setLeader': 'Set as leader',
    'pet.order.minOne': 'Keep at least 1 companion',
    'pet.winter.all': 'Winter outfits',
    'pet.winter.togglePet': 'Toggle winter outfit',
    'pet.snow': 'Typing snow',
    'pet.size': 'Size',
    'pet.size.sm': 'Small',
    'pet.size.md': 'Regular',
    'pet.minis': 'Mini crabs',
    'pet.sleepOnIdle': 'Nap when idle',
    'pet.habitat': 'Desk ornament',
    'pet.habitat.auto': 'Auto',
    'pet.habitat.lamp': 'Lamp',
    'pet.habitat.lantern': 'Lantern',
    'pet.habitat.candle': 'Candle',
    'pet.habitat.campfire': 'Campfire',
    'pet.habitat.crystal': 'Crystal',
    'pet.habitat.starjar': 'Star jar',
    'pet.habitat.cactus': 'Cactus',
    'pet.habitat.hourglass': 'Hourglass',
    'pet.habitat.coffee': 'Coffee',
    'pet.habitat.books': 'Books',
    'pet.habitat.vinyl': 'Vinyl',
    'heroSweep.label': 'Fluid prism backdrop',
    'heatmap.setting': 'Home activity heatmap',
    'sessionManager.setting': 'Session management',
    'sessionManager.facetOnly': 'Choose an Obsidian Prism palette to enable session management',
    'heatmap.title': 'Overview',
    'heatmap.sessions': 'sessions',
    'heatmap.sessionOne': 'session',
    'heatmap.activeDays': 'active days',
    'heatmap.streak': 'd streak',
    'heatmap.window': 'Last 26w',
    'heatmap.scope': 'Each main session counts once, on its last updated date',
    'heatmap.footnote': '1 cell = 1 day · Local sessions only',
    'heatmap.workspaceFilter': 'Filter by workspace',
    'heatmap.allWorkspaces': 'All Workspaces',
    'heatmap.ungrouped': 'Ungrouped',
    'heatmap.rangeFilter': 'Time range',
    'heatmap.range.all': 'All',
    'heatmap.range.30d': '30d',
    'heatmap.range.7d': '7d',
    'heatmap.kpi.sessions': 'Sessions',
    'heatmap.kpi.activeDays': 'Active days',
    'heatmap.kpi.tokens': 'Total tokens',
    'heatmap.kpi.cacheHit': 'Cache hit',
    'heatmap.active': 'Active',
    'heatmap.archived': 'Archived',
    'heatmap.localOnly': 'Local only',
    'heatmap.inShort': 'in',
    'heatmap.outShort': 'out',
    'heatmap.cacheShort': 'cache',
    'heatmap.noUsage': 'No token usage yet',
    'heatmap.less': 'Less',
    'heatmap.more': 'More',
    'heatmap.none': 'No sessions',
    'heatmap.collapse': 'Collapse overview',
    'heatmap.expand': 'Expand overview',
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
  '.facet-swatch[aria-pressed=true]{border-color:var(--dsw-alias-appearance-selected-border,var(--dsw-alias-border-selected,var(--dsw-alias-brand-primary)));background:var(--dsw-alias-appearance-selected-fill,var(--dsw-alias-bg-module-platform))}',
  '.facet-preview{display:flex;width:34px;height:22px;border-radius:var(--dsw-radius-xs,4px);overflow:hidden;border:.5px solid var(--dsw-alias-border-l3)}',
  '.facet-preview i{display:block;flex:1;height:100%}',
  '.facet-dot{box-sizing:border-box;width:22px;height:22px;border-radius:50%;corner-shape:round;border:.5px solid var(--dsw-alias-border-l3);cursor:pointer;padding:0}',
  '.facet-dot[aria-pressed=true]{box-shadow:0 0 0 2px var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-base)),0 0 0 3.5px var(--dsw-alias-brand-primary)}',
  '.facet-seg{display:inline-flex;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-sm);overflow:hidden}',
  '.facet-seg button{box-sizing:border-box;padding:6px 12px;border:0;background:transparent;font:inherit;font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary);cursor:pointer}',
  '.facet-seg button+button{border-left:.5px solid var(--dsw-alias-border-l4)}',
  '.facet-seg button[aria-pressed=true]{background:var(--dsw-alias-bg-module-platform)}',
  '.facet-seg button:hover:not(:disabled):not([aria-pressed=true]){background:var(--dsw-alias-interactive-bg-hover)}',
  '.facet-seg button:disabled{cursor:default;opacity:.5}',
  '.facet-switches{column-gap:20px}',
  '.facet-switch{display:inline-flex;align-items:center;gap:8px;padding:4px 0;border:0;background:transparent;border-radius:var(--dsw-radius-sm);color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:18px;cursor:pointer}',
  '.facet-switch-track{box-sizing:border-box;width:30px;height:17px;padding:2px;border:1px solid var(--dsw-alias-border-l3);border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-3,var(--dsw-alias-bg-layer-2));transition:background-color .18s,border-color .18s}',
  '.facet-switch-track::before{content:"";display:block;width:11px;height:11px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-label-secondary);transition:transform .18s}',
  '.facet-switch[aria-checked=true] .facet-switch-track{border-color:transparent;background:var(--dsw-alias-brand-primary)}',
  '.facet-switch[aria-checked=true] .facet-switch-track::before{transform:translateX(13px);background:var(--dsw-alias-label-primary-foreground,#fff)}',
  '.facet-switch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
  '.facet-pet-panel{display:flex;flex-direction:column;gap:10px;padding:12px;margin-top:2px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-module-platform))}',
  '.facet-pet-head{display:flex;align-items:center;justify-content:space-between;gap:8px}',
  '.facet-pet-head-title{font-size:13px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-primary)}',
  '.facet-pet-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}',
  '@media(max-width:460px){.facet-pet-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}',
  '.facet-pet-card{position:relative;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:10px 6px 8px;border:1px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-base,transparent);color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:16px;cursor:pointer;transition:border-color .16s,background-color .16s,color .16s,transform .12s}',
  '.facet-pet-card:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
  '.facet-pet-card[aria-pressed=true]{border-color:color-mix(in srgb,var(--pet-color) 72%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--pet-color) 11%,var(--dsw-alias-bg-base,transparent));color:var(--dsw-alias-label-primary)}',
  '.facet-pet-card:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
  '.facet-pet-canvas{display:block;width:60px;height:54px;image-rendering:pixelated;pointer-events:none;transition:opacity .16s,filter .16s}',
  '.facet-pet-card[aria-pressed=false] .facet-pet-canvas{opacity:.48;filter:saturate(.65)}',
  '.facet-pet-card[aria-pressed=false]:hover .facet-pet-canvas{opacity:.75;filter:saturate(.85)}',
  '.facet-pet-name{font-size:12px;font-weight:500;line-height:16px;white-space:nowrap}',
  '.facet-pet-badge{position:absolute;top:5px;right:5px;min-width:17px;height:17px;padding:0 4px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;border-radius:999px;corner-shape:round;font-size:10px;font-weight:600;line-height:1;background:var(--dsw-alias-bg-layer-3,var(--dsw-alias-bg-module-platform));color:var(--dsw-alias-label-primary);border:.5px solid var(--dsw-alias-border-l3)}',
  '.facet-pet-badge[data-leader=true]{background:var(--pet-color);border-color:transparent;color:#fff}',
  '.facet-pet-sub{display:flex;flex-direction:column;gap:8px;padding:10px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-base,transparent)}',
  '.facet-pet-sub-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary)}',
  '.facet-pet-quota{font-size:11px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary))}',
  '.facet-pet-order-track{display:flex;flex-wrap:wrap;gap:6px;padding:4px;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-module-platform));border:.5px solid var(--dsw-alias-border-l3)}',
  '.facet-pet-chip{flex:1 1 0;min-width:64px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:5px 8px;border:1px solid transparent;border-radius:var(--dsw-radius-xs,6px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:16px;cursor:grab;user-select:none;transition:background-color .14s,border-color .14s,color .14s,opacity .14s}',
  '.facet-pet-chip:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
  '.facet-pet-chip[data-leader=true]{background:color-mix(in srgb,var(--pet-color) 14%,var(--dsw-alias-bg-base,transparent));border-color:color-mix(in srgb,var(--pet-color) 55%,var(--dsw-alias-border-l2));color:var(--dsw-alias-label-primary);font-weight:500}',
  '.facet-pet-chip[data-dragging=true]{opacity:.45;cursor:grabbing}',
  '.facet-pet-chip[data-drop-target=true]{border-color:var(--dsw-alias-brand-primary);box-shadow:inset 2px 0 0 var(--dsw-alias-brand-primary)}',
  '.facet-pet-chip:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
  '.facet-pet-chip-dot{width:7px;height:7px;border-radius:50%;corner-shape:round;flex:none;background:var(--pet-color)}',
  '.facet-pet-hint{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary))}',
  '.facet-pet-winter-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}',
  '.facet-pet-winter-pills{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}',
  '@media(max-width:460px){.facet-pet-winter-pills{grid-template-columns:repeat(2,minmax(0,1fr))}}',
  '.facet-pet-pill{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:4px 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;corner-shape:round;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;cursor:pointer;transition:background-color .14s,border-color .14s,color .14s}',
  '.facet-pet-pill:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
  '.facet-pet-pill[aria-pressed=true]{border-color:color-mix(in srgb,var(--pet-color) 62%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--pet-color) 13%,transparent);color:var(--dsw-alias-label-primary)}',
  '.facet-pet-pill:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
  '.facet-pet-opts{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}',
  '.facet-pet-size-row{display:inline-flex;align-items:center;gap:8px;font-size:12px;color:var(--dsw-alias-label-secondary)}',
  '.facet-pet-size-row .facet-seg button{padding:3px 10px;font-size:11px;line-height:16px}',
  '.facet-pet-habitats{display:flex;flex-wrap:wrap;gap:5px}',
  '.facet-pet-hab-chip{box-sizing:border-box;padding:3px 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;corner-shape:round;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;cursor:pointer;transition:background-color .14s,border-color .14s,color .14s}',
  '.facet-pet-hab-chip:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
  '.facet-pet-hab-chip[aria-pressed=true]{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 13%,transparent);color:var(--dsw-alias-label-primary)}',
  '.facet-pet-hab-chip:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
  '@media(prefers-reduced-motion:reduce){.facet-switch-track,.facet-switch-track::before,.facet-pet-card,.facet-pet-canvas,.facet-pet-chip,.facet-pet-pill,.facet-pet-hab-chip{transition:none}}',
].join('')

function deriveLegacyRoster(squad, minis) {
  const hasW = squad.includes('whale')
  const hasC = squad.includes('clawd')
  const hasD = squad.includes('dragon')
  const hasK = squad.includes('cat')
  if (hasW && hasC && hasD && hasK) return minis ? 'quad-minis' : 'quad'
  if (hasW && hasC && !hasD && !hasK && !minis) return 'crab'
  return 'quad'
}

function normalizeWinterPets(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_WINTER_PETS }
  return {
    whale: typeof raw.whale === 'boolean' ? raw.whale : true,
    clawd: typeof raw.clawd === 'boolean' ? raw.clawd : true,
    dragon: typeof raw.dragon === 'boolean' ? raw.dragon : true,
    cat: typeof raw.cat === 'boolean' ? raw.cat : true,
  }
}

/**
 * 读取浏览器侧偏好。
 * @returns 偏好对象，读取失败时给默认值。
 */
function readPrefs() {
  const fallback = {
    palette: 'auto',
    autoPair: 'off',
    accent: 'auto',
    radius: 'soft',
    glass: 'standard',
    showPet: true,
    petRoster: 'quad',
    petSquad: [...PET_KINDS],
    petMinis: false,
    petSnow: false,
    petSize: 'md',
    petSleepOnIdle: true,
    petHabitat: 'auto',
    petWinterEnabled: false,
    petWinterPets: { ...DEFAULT_WINTER_PETS },
    heroSweep: true,
    showHeatmap: true,
    heatmapCollapsed: null,
    sessionManagerEnabled: true,
  }
  try {
    const raw = window.localStorage.getItem(PREF_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    const legacyRoster = PET_ROSTERS.includes(parsed.petRoster) ? parsed.petRoster : fallback.petRoster
    const migratedSquad = legacyRoster === 'crab' ? ['whale', 'clawd'] : [...PET_KINDS]
    const petSquad = Array.isArray(parsed.petSquad) && parsed.petSquad.length > 0
      ? mascotRig.normalizeSquadOrder(parsed.petSquad, migratedSquad)
      : migratedSquad
    const petMinis = typeof parsed.petMinis === 'boolean'
      ? parsed.petMinis
      : legacyRoster === 'quad-minis'
    const petWinterEnabled = typeof parsed.petWinterEnabled === 'boolean'
      ? parsed.petWinterEnabled
      : fallback.petWinterEnabled
    const petWinterPets = normalizeWinterPets(parsed.petWinterPets)
    // Rebuild from supported fields so older preferences can be read as-is.
    return {
      palette: THEMES.some(theme => theme.id === parsed.palette) ? parsed.palette : fallback.palette,
      autoPair: AUTO_PAIR_MODES.includes(parsed.autoPair) ? parsed.autoPair : fallback.autoPair,
      accent: typeof parsed.accent === 'string' ? parsed.accent : fallback.accent,
      radius: typeof parsed.radius === 'string' ? parsed.radius : fallback.radius,
      glass: GLASS_LEVELS.includes(parsed.glass) ? parsed.glass : fallback.glass,
      showPet: typeof parsed.showPet === 'boolean' ? parsed.showPet : fallback.showPet,
      petRoster: deriveLegacyRoster(petSquad, petMinis),
      petSquad,
      petMinis,
      petSnow: typeof parsed.petSnow === 'boolean' ? parsed.petSnow : fallback.petSnow,
      petSize: PET_SIZES.includes(parsed.petSize) ? parsed.petSize : fallback.petSize,
      petSleepOnIdle: typeof parsed.petSleepOnIdle === 'boolean' ? parsed.petSleepOnIdle : fallback.petSleepOnIdle,
      petHabitat: PET_HABITATS.includes(parsed.petHabitat) ? parsed.petHabitat : fallback.petHabitat,
      petWinterEnabled,
      petWinterPets,
      heroSweep: typeof parsed.heroSweep === 'boolean' ? parsed.heroSweep : fallback.heroSweep,
      showHeatmap: typeof parsed.showHeatmap === 'boolean' ? parsed.showHeatmap : fallback.showHeatmap,
      heatmapCollapsed: typeof parsed.heatmapCollapsed === 'boolean' ? parsed.heatmapCollapsed : fallback.heatmapCollapsed,
      sessionManagerEnabled: typeof parsed.sessionManagerEnabled === 'boolean'
        ? parsed.sessionManagerEnabled : fallback.sessionManagerEnabled,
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
  const systemMedia = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null
  let layerDisposer = null
  let ownWrites = 0
  let pendingLayerSync = false
  let pendingHostEcho = null
  let hostEchoTimer = null
  let appearanceGestureUntil = 0
  let watchExternal = false
  let disposed = false

  function clearHostEcho() {
    pendingHostEcho = null
    if (hostEchoTimer !== null) {
      window.clearTimeout(hostEchoTimer)
      hostEchoTimer = null
    }
  }

  function isBuiltinPreference(preference) {
    return preference === 'light' || preference === 'dark' || preference === 'system'
  }

  /** 为宿主内置偏好的异步落盘回声武装短窗口消费标记，防止快速切换或配对切换时状态打架。 */
  function armHostEcho(preference) {
    clearHostEcho()
    if (!disposed && isBuiltinPreference(preference)) {
      pendingHostEcho = { preference, until: Date.now() + 800 }
      hostEchoTimer = window.setTimeout(clearHostEcho, 800)
    }
  }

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

  /** 当前生效明暗模式，用于设置行强调色圆点预览与明暗同步。 */
  function getColorScheme() {
    try {
      const scheme = ctx.theme.getTheme().active.colorScheme
      if (scheme === 'dark' || scheme === 'light') return scheme
    } catch {
      /* 读不到时退回 DOM 属性检测 */
    }
    return typeof document !== 'undefined' && document.body?.hasAttribute('data-ds-dark-theme') ? 'dark' : 'light'
  }

  /** 宿主自己持久化的偏好（light / dark / system），与本插件主题无关。 */
  let hostPreference = 'system'

  /** 记住切走前的宿主偏好，供「跟随宿主」还原与自动配对解析。 */
  function rememberHostPreference() {
    try {
      const preference = ctx.theme.getTheme().preference
      if (isBuiltinPreference(preference)) {
        hostPreference = preference
      }
    } catch {
      /* 读不到就沿用上一次记下的值 */
    }
  }

  rememberHostPreference()

  /** 依据宿主偏好与系统 prefers-color-scheme 解析自动配对所需的目标明暗。 */
  function resolveHostScheme() {
    if (hostPreference === 'dark') return 'dark'
    if (hostPreference === 'light') return 'light'
    return systemMedia?.matches ? 'dark' : 'light'
  }

  /** 返回当前应生效的配色 id（自动配对开启时随宿主/系统明暗解析到成对 Facet 主题）。 */
  function getResolvedPalette() {
    if (prefs.autoPair !== 'off') {
      return resolvePairedTheme(prefs.autoPair, resolveHostScheme()) || prefs.palette
    }
    return prefs.palette
  }

  function isFacetActive() {
    const target = getResolvedPalette()
    return target !== 'auto' && isFacet(target)
  }

  /** 把宿主偏好写回去；setTheme 对内置 id 会落盘，所以下次启动也是宿主的样子。 */
  function restoreHostPreference() {
    try {
      if (ctx.theme.getTheme().preference === hostPreference) return
    } catch {
      /* 下面照样尝试写回 */
    }
    // 宿主对内置 preference 会异步落盘并回声一次 theme/change，记录短窗口供快速切回 Facet 时识别并忽略。
    armHostEcho(hostPreference)
    withOwnWrite(() => {
      try {
        ctx.theme.setTheme(hostPreference)
      } catch {
        clearHostEcho()
      }
    })
  }

  /** 把配色偏好写进主题服务。 */
  function syncPalette() {
    const target = getResolvedPalette()
    if (target === 'auto' || activeId() === target) return
    rememberHostPreference()
    withOwnWrite(() => {
      try {
        ctx.theme.setTheme(target)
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

  /** 强调色与圆角可叠加宿主主题。磨砂材质、侧栏亮条与光影样式取值来自当前 Facet 配色。 */
  function syncLayer() {
    if (disposed) return clearLayer()
    const id = activeId()
    const target = getResolvedPalette()
    const theme = THEMES.find(item => item.id === id && item.id === target)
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

  /** 合并微任务补同步，避免 theme/change 派发期间重入覆盖。 */
  function scheduleSync(full = true) {
    if (pendingLayerSync) return
    pendingLayerSync = true
    queueMicrotask(() => {
      pendingLayerSync = false
      if (disposed) return
      const target = getResolvedPalette()
      if (full && target !== 'auto') {
        if (activeId() !== target) sync()
        else syncLayer()
        listeners.forEach(listener => listener())
      } else if (activeId() !== target) {
        syncLayer()
      }
    })
  }

  // 宿主启动时会异步 adopt 自己的持久偏好，可能盖掉刚写的配色；短窗口内补写一次。
  const reassert = window.setTimeout(() => {
    const target = getResolvedPalette()
    if (target !== 'auto' && activeId() !== target) {
      if (prefs.autoPair !== 'off') prefs.palette = target
      sync()
      listeners.forEach(listener => listener())
    }
    watchExternal = true
  }, 400)

  /** 系统明暗变化时，在自动配对开启且宿主跟随系统时立即切换成对深/浅 Facet 预设。 */
  function onSystemSchemeChange() {
    if (disposed || prefs.autoPair === 'off') return
    if (hostPreference !== 'system') return
    const nextTarget = getResolvedPalette()
    if (nextTarget && nextTarget !== 'auto') {
      prefs.palette = nextTarget
      writePrefs(prefs)
    }
    sync()
    listeners.forEach(listener => listener())
  }

  systemMedia?.addEventListener?.('change', onSystemSchemeChange)

  // 识别用户在宿主原生「外观」行（settings.general.item 非 Facet 区域）发起的显式点击/键盘激活，
  // 从而区分「显式点击原生外观」与「切换模型/字号等无关设置触发 ThemeRuntime.adopt() 重播同值 hostPreference」。
  function onDocumentClickCapture(event) {
    const target = event.target
    if (!(target instanceof Element)) return
    const btn = target.closest('button[aria-pressed]')
    if (!btn || btn.closest('.facet-group')) return
    if (btn.closest('[data-slot="settings.general.item"]')) {
      appearanceGestureUntil = Date.now() + 250
    }
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('click', onDocumentClickCapture, true)
  }

  /** 监听宿主 theme/change：兼容回声保护、无关设置 adopt 重播保护、启动 adopt 以及自动配对跟随宿主明暗。 */
  function onThemeChange() {
    if (ownWrites > 0) return
    let snapshot
    try {
      snapshot = ctx.theme.getTheme()
    } catch {
      return
    }
    const id = snapshot?.active?.id || ''
    const preference = snapshot?.preference
    const target = getResolvedPalette()

    if (target === 'auto') {
      if (isBuiltinPreference(preference)) hostPreference = preference
      if (pendingHostEcho && preference === pendingHostEcho.preference) clearHostEcho()
      // 宿主在「跟随宿主」下切换明暗时刷新设置行强调色预览圆点。
      listeners.forEach(listener => listener())
      return
    }
    if (id === target || id === '') return

    // 刚从「跟随宿主」快速切回 Facet 配色或配对切换后，忽略本次异步落盘回声并补回目标 Facet 配色。
    if (pendingHostEcho && preference === pendingHostEcho.preference && Date.now() <= pendingHostEcho.until) {
      clearHostEcho()
      scheduleSync(true)
      return
    }

    // 启动期宿主异步 adopt 持久化偏好：更新真实 hostPreference 并重申目标 Facet 配色。
    if (!watchExternal) {
      if (isBuiltinPreference(preference)) hostPreference = preference
      if (prefs.autoPair !== 'off') {
        const nextTarget = getResolvedPalette()
        if (nextTarget && nextTarget !== 'auto') {
          prefs.palette = nextTarget
          writePrefs(prefs)
        }
      }
      scheduleSync(true)
      return
    }

    // 切换模型、推理档位、字号等无关设置会触发 /api/settings/describe -> ThemeRuntime.adopt()，
    // 因第三方主题不落盘，宿主会以未变的 hostPreference 覆盖 active 主题；若非用户显式点击原生外观行，则自动补回 Facet 配色。
    const fromAppearanceGesture = Date.now() <= appearanceGestureUntil
    appearanceGestureUntil = 0
    if (isBuiltinPreference(preference) && preference === hostPreference && !fromAppearanceGesture) {
      scheduleSync(true)
      return
    }

    // 开启「随系统自动配对」时，宿主原生外观切换浅/深/系统即同步切换对应明暗的配对预设。
    if (prefs.autoPair !== 'off' && isBuiltinPreference(preference)) {
      hostPreference = preference
      const nextTarget = getResolvedPalette()
      if (nextTarget && nextTarget !== 'auto') {
        prefs.palette = nextTarget
        writePrefs(prefs)
        armHostEcho(preference)
        scheduleSync(true)
        return
      }
    }

    clearHostEcho()
    clearGlassStyle()
    if (isBuiltinPreference(preference)) hostPreference = preference
    // 等当前快照完成派发，避免主题 presenter 用旧快照盖回已移除的 token。
    scheduleSync(false)
    prefs.autoPair = 'off'
    prefs.palette = 'auto'
    writePrefs(prefs)
    listeners.forEach(listener => listener())
  }

  const themeDisposer = ctx.on('theme/change', onThemeChange)

  return {
    get: () => ({
      ...prefs,
      petSquad: [...prefs.petSquad],
      petWinterPets: { ...prefs.petWinterPets },
    }),
    getColorScheme,
    getResolvedPalette,
    isFacetActive,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    setPalette(id) {
      prefs.autoPair = 'off'
      prefs.palette = id
      if (id === 'auto') {
        clearLayer()
        if (isFacet(activeId())) restoreHostPreference()
      }
      commit()
    },
    setAutoPair(mode) {
      if (!AUTO_PAIR_MODES.includes(mode)) return
      if (prefs.autoPair === mode) return
      prefs.autoPair = mode
      if (mode !== 'off') {
        const resolved = resolvePairedTheme(mode, resolveHostScheme())
        if (resolved) prefs.palette = resolved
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
    setPetVisible(visible) {
      if (prefs.showPet === visible) return
      prefs.showPet = visible
      commit({ syncTheme: false })
    },
    setPetRoster(roster) {
      if (!PET_ROSTERS.includes(roster)) return
      prefs.petSquad = roster === 'crab' ? ['whale', 'clawd'] : [...PET_KINDS]
      prefs.petMinis = roster === 'quad-minis'
      prefs.petRoster = deriveLegacyRoster(prefs.petSquad, prefs.petMinis)
      commit({ syncTheme: false })
    },
    togglePetMember(kind) {
      if (!PET_KINDS.includes(kind)) return
      const idx = prefs.petSquad.indexOf(kind)
      if (idx >= 0) {
        if (prefs.petSquad.length <= 1) return
        prefs.petSquad = prefs.petSquad.filter(item => item !== kind)
      } else {
        if (prefs.petSquad.length >= PET_KINDS.length) return
        prefs.petSquad = [...prefs.petSquad, kind]
      }
      prefs.petRoster = deriveLegacyRoster(prefs.petSquad, prefs.petMinis)
      commit({ syncTheme: false })
    },
    setPetLeader(kind) {
      if (!PET_KINDS.includes(kind)) return
      if (!prefs.petSquad.includes(kind)) return
      if (prefs.petSquad[0] === kind) return
      prefs.petSquad = [kind, ...prefs.petSquad.filter(item => item !== kind)]
      prefs.petRoster = deriveLegacyRoster(prefs.petSquad, prefs.petMinis)
      commit({ syncTheme: false })
    },
    reorderPetSquad(fromKind, toKind) {
      if (!fromKind || !toKind || fromKind === toKind) return
      const fromIdx = prefs.petSquad.indexOf(fromKind)
      const toIdx = prefs.petSquad.indexOf(toKind)
      if (fromIdx < 0 || toIdx < 0) return
      const next = [...prefs.petSquad]
      next.splice(fromIdx, 1)
      next.splice(toIdx, 0, fromKind)
      prefs.petSquad = next
      prefs.petRoster = deriveLegacyRoster(prefs.petSquad, prefs.petMinis)
      commit({ syncTheme: false })
    },
    movePetByOffset(kind, delta) {
      const idx = prefs.petSquad.indexOf(kind)
      if (idx < 0) return
      const targetIdx = idx + delta
      if (targetIdx < 0 || targetIdx >= prefs.petSquad.length) return
      const next = [...prefs.petSquad]
      next.splice(idx, 1)
      next.splice(targetIdx, 0, kind)
      prefs.petSquad = next
      prefs.petRoster = deriveLegacyRoster(prefs.petSquad, prefs.petMinis)
      commit({ syncTheme: false })
    },
    setPetMinis(enabled) {
      const next = Boolean(enabled)
      if (prefs.petMinis === next) return
      prefs.petMinis = next
      prefs.petRoster = deriveLegacyRoster(prefs.petSquad, prefs.petMinis)
      commit({ syncTheme: false })
    },
    setPetSnow(enabled) {
      const next = Boolean(enabled)
      if (prefs.petSnow === next) return
      prefs.petSnow = next
      commit({ syncTheme: false })
    },
    setPetSize(size) {
      if (!PET_SIZES.includes(size) || prefs.petSize === size) return
      prefs.petSize = size
      commit({ syncTheme: false })
    },
    setPetSleepOnIdle(enabled) {
      const next = Boolean(enabled)
      if (prefs.petSleepOnIdle === next) return
      prefs.petSleepOnIdle = next
      commit({ syncTheme: false })
    },
    setPetHabitat(mode) {
      if (!PET_HABITATS.includes(mode) || prefs.petHabitat === mode) return
      prefs.petHabitat = mode
      commit({ syncTheme: false })
    },
    setPetWinterEnabled(enabled) {
      const next = Boolean(enabled)
      if (prefs.petWinterEnabled === next) return
      prefs.petWinterEnabled = next
      if (next && !PET_KINDS.some(kind => prefs.petWinterPets[kind])) {
        prefs.petWinterPets = { ...DEFAULT_WINTER_PETS }
      }
      commit({ syncTheme: false })
    },
    togglePetWinterFor(kind) {
      if (!PET_KINDS.includes(kind)) return
      const nextPets = { ...prefs.petWinterPets, [kind]: !prefs.petWinterPets[kind] }
      prefs.petWinterPets = nextPets
      if (!PET_KINDS.some(k => nextPets[k])) {
        prefs.petWinterEnabled = false
      } else if (!prefs.petWinterEnabled) {
        prefs.petWinterEnabled = true
      }
      commit({ syncTheme: false })
    },
    setHeroSweep(enabled) {
      if (prefs.heroSweep === enabled) return
      prefs.heroSweep = enabled
      commit({ syncTheme: false })
    },
    setHeatmapVisible(visible) {
      if (prefs.showHeatmap === visible) return
      prefs.showHeatmap = visible
      commit({ syncTheme: false })
    },
    setHeatmapCollapsed(collapsed) {
      if (prefs.heatmapCollapsed === collapsed) return
      prefs.heatmapCollapsed = collapsed
      commit({ syncTheme: false })
    },
    setSessionManagerEnabled(enabled) {
      if (prefs.sessionManagerEnabled === enabled) return
      prefs.sessionManagerEnabled = enabled
      commit({ syncTheme: false })
    },
    sync,
    dispose() {
      disposed = true
      window.clearTimeout(reassert)
      clearHostEcho()
      systemMedia?.removeEventListener?.('change', onSystemSchemeChange)
      if (typeof document !== 'undefined') {
        document.removeEventListener('click', onDocumentClickCapture, true)
      }
      themeDisposer()
      listeners.clear()
      clearLayer()
      if (isFacet(activeId())) restoreHostPreference()
    },
  }
}

export function createFacetRow(React) {
  function PetAvatarCanvas({ kind, winter }) {
    const canvasRef = React.useRef(null)
    React.useEffect(() => {
      const cv = canvasRef.current
      if (!cv || typeof mascotRig?.mascotArt?.drawMainActor !== 'function') return undefined
      const cssW = 60
      const cssH = 54
      const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1))
      cv.width = Math.round(cssW * dpr)
      cv.height = Math.round(cssH * dpr)
      const ctx = cv.getContext('2d')
      if (!ctx) return undefined
      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, cssW, cssH)
      ctx.imageSmoothingEnabled = false
      mascotRig.mascotArt.drawMainActor(ctx, kind, 'idle', 0, 2, 6, 3, {
        winter: Boolean(winter),
        noShadow: true,
        reduced: true,
      })
      ctx.restore()
      return () => {
        cv.width = 0
        cv.height = 0
      }
    }, [kind, winter])
    return React.createElement('canvas', {
      ref: canvasRef,
      className: 'facet-pet-canvas',
      'aria-hidden': true,
    })
  }

  /**
   * 设置页 General 分区的皮肤控件。
   * @param props - 本插件自己注入的面。
   * @returns 行元素树。
   */
  return function FacetRow({ controller, t }) {
    const [prefs, setPrefs] = React.useState(controller.get())
    const [dragKind, setDragKind] = React.useState(null)
    const [dropKind, setDropKind] = React.useState(null)
    const suppressClickUntilRef = React.useRef(0)
    React.useEffect(() => controller.subscribe(() => setPrefs(controller.get())), [controller])
    const resolvedPalette = controller.getResolvedPalette()
    const followsHost = !controller.isFacetActive()
    const scheme = controller.getColorScheme()
    const squad = prefs.petSquad || PET_KINDS
    const winterPets = prefs.petWinterPets || DEFAULT_WINTER_PETS

    const palette = [{ id: 'auto', title: t('auto'), swatch: null }].concat(
      THEMES.map(theme => ({
        id: theme.id,
        title: t(theme.id),
        swatch: [theme.tokens['--dsw-specific-sidebar-fill'], theme.tokens['--dsw-alias-bg-base']],
      })),
    )
    const accents = [{ id: 'auto', title: t('auto'), dot: null }].concat(
      ACCENTS.map(item => ({ id: item.id, title: t(item.id), dot: item.tokens['--dsw-alias-brand-primary'][scheme] })),
    )
    const radii = [
      RADII.find(item => item.id === 'crisp'),
      { id: 'soft', title: t('soft') },
      RADII.find(item => item.id === 'round'),
    ].filter(Boolean).map(item => ({ id: item.id, title: item.title || t(item.id) }))

    const featureSwitch = (label, checked, onClick, unavailable) => React.createElement(
      'button',
      {
        type: 'button', className: 'facet-switch', role: 'switch', 'aria-checked': checked, onClick,
        disabled: Boolean(unavailable), title: unavailable, 'aria-description': unavailable,
      },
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
                'aria-pressed': resolvedPalette === item.id,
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
          React.createElement('span', { className: 'facet-key', title: t('autoPair.aria') }, t('autoPair')),
          React.createElement(
            'div',
            { className: 'facet-seg', role: 'group', 'aria-label': t('autoPair.aria') },
            AUTO_PAIR_MODES.map(mode =>
              React.createElement(
                'button',
                {
                  key: mode,
                  type: 'button',
                  'aria-pressed': prefs.autoPair === mode,
                  onClick: () => controller.setAutoPair(mode),
                },
                t(`autoPair.${mode}`),
              ),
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
                background: item.dot === null
                  ? 'linear-gradient(135deg, var(--dsw-alias-bg-layer-2) 45%, var(--dsw-alias-label-tertiary) 45% 55%, var(--dsw-alias-bg-layer-2) 55%)'
                  : item.dot,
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
          { className: 'facet-pet-panel' },
          React.createElement(
            'div',
            { className: 'facet-pet-head' },
            React.createElement('span', { className: 'facet-pet-head-title' }, t('pet.label')),
            React.createElement(
              'button',
              {
                type: 'button',
                className: 'facet-switch',
                role: 'switch',
                'aria-checked': prefs.showPet,
                'aria-label': t('pet.label'),
                onClick: () => controller.setPetVisible(!controller.get().showPet),
              },
              React.createElement('span', { className: 'facet-switch-track', 'aria-hidden': true }),
            ),
          ),
          prefs.showPet && React.createElement(
            React.Fragment,
            null,
            React.createElement(
              'div',
              { className: 'facet-pet-grid', role: 'group', 'aria-label': t('pet.roster') },
              PET_KINDS.map(kind => {
                const slotIdx = squad.indexOf(kind)
                const selected = slotIdx >= 0
                const isLastOne = selected && squad.length <= 1
                const winterOn = Boolean(prefs.petWinterEnabled && winterPets[kind])
                const label = t(`pet.kind.${kind}`)
                return React.createElement(
                  'button',
                  {
                    key: kind,
                    type: 'button',
                    className: 'facet-pet-card',
                    'aria-pressed': selected,
                    'data-pet-kind': kind,
                    style: { '--pet-color': PET_META[kind].color },
                    title: isLastOne ? t('pet.order.minOne') : label,
                    onClick: () => controller.togglePetMember(kind),
                  },
                  selected && React.createElement(
                    'span',
                    {
                      className: 'facet-pet-badge',
                      'data-leader': slotIdx === 0 ? 'true' : undefined,
                      'aria-hidden': true,
                    },
                    String(slotIdx + 1),
                  ),
                  React.createElement(PetAvatarCanvas, { kind, winter: winterOn }),
                  React.createElement('span', { className: 'facet-pet-name' }, label),
                )
              }),
            ),
            React.createElement(
              'div',
              { className: 'facet-pet-sub' },
              React.createElement(
                'div',
                { className: 'facet-pet-sub-head' },
                React.createElement('span', null, t('pet.order.title')),
                React.createElement('span', { className: 'facet-pet-quota' }, `${squad.length} / ${PET_KINDS.length}`),
              ),
              React.createElement(
                'div',
                { className: 'facet-pet-order-track', role: 'list', 'aria-label': t('pet.order.title') },
                squad.map((kind, idx) => {
                  const isLeader = idx === 0
                  const label = t(`pet.kind.${kind}`)
                  return React.createElement(
                    'button',
                    {
                      key: kind,
                      type: 'button',
                      role: 'listitem',
                      draggable: squad.length > 1,
                      className: 'facet-pet-chip',
                      'data-pet-chip': kind,
                      'data-leader': isLeader ? 'true' : undefined,
                      'data-dragging': dragKind === kind ? 'true' : undefined,
                      'data-drop-target': dropKind === kind && dragKind !== kind ? 'true' : undefined,
                      style: { '--pet-color': PET_META[kind].color },
                      title: isLeader ? `${label} · ${t('pet.order.leader')}` : `${label} · ${t('pet.order.setLeader')}`,
                      onClick: () => {
                        if (Date.now() < suppressClickUntilRef.current) return
                        controller.setPetLeader(kind)
                      },
                      onDragStart: event => {
                        suppressClickUntilRef.current = Date.now() + 300
                        setDragKind(kind)
                        try {
                          event.dataTransfer.effectAllowed = 'move'
                          event.dataTransfer.setData('text/plain', kind)
                        } catch {
                          /* 忽略受限环境的 dataTransfer */
                        }
                      },
                      onDragOver: event => {
                        if (!dragKind || dragKind === kind) return
                        event.preventDefault()
                        if (dropKind !== kind) setDropKind(kind)
                      },
                      onDragLeave: () => {
                        if (dropKind === kind) setDropKind(null)
                      },
                      onDrop: event => {
                        event.preventDefault()
                        suppressClickUntilRef.current = Date.now() + 200
                        const from = dragKind || event.dataTransfer?.getData?.('text/plain')
                        if (from && from !== kind) controller.reorderPetSquad(from, kind)
                        setDragKind(null)
                        setDropKind(null)
                      },
                      onDragEnd: () => {
                        suppressClickUntilRef.current = Date.now() + 200
                        setDragKind(null)
                        setDropKind(null)
                      },
                      onKeyDown: event => {
                        if (event.key === 'ArrowLeft') {
                          event.preventDefault()
                          controller.movePetByOffset(kind, -1)
                        } else if (event.key === 'ArrowRight') {
                          event.preventDefault()
                          controller.movePetByOffset(kind, 1)
                        }
                      },
                    },
                    React.createElement('span', { className: 'facet-pet-chip-dot', 'aria-hidden': true }),
                    React.createElement('span', null, label),
                  )
                }),
              ),
              React.createElement('div', { className: 'facet-pet-hint' }, t('pet.order.hint')),
            ),
            React.createElement(
              'div',
              { className: 'facet-pet-sub' },
              React.createElement(
                'div',
                { className: 'facet-pet-winter-row' },
                featureSwitch('pet.winter.all', Boolean(prefs.petWinterEnabled), () => controller.setPetWinterEnabled(!controller.get().petWinterEnabled)),
                featureSwitch('pet.snow', Boolean(prefs.petSnow), () => controller.setPetSnow(!controller.get().petSnow)),
              ),
              prefs.petWinterEnabled && React.createElement(
                'div',
                { className: 'facet-pet-winter-pills', role: 'group', 'aria-label': t('pet.winter.togglePet') },
                PET_KINDS.map(kind => {
                  const on = Boolean(winterPets[kind])
                  const label = t(`pet.kind.${kind}`)
                  return React.createElement(
                    'button',
                    {
                      key: kind,
                      type: 'button',
                      className: 'facet-pet-pill',
                      'aria-pressed': on,
                      'data-winter-pet': kind,
                      style: { '--pet-color': PET_META[kind].color },
                      onClick: () => controller.togglePetWinterFor(kind),
                    },
                    on ? `✓ ${label}` : label,
                  )
                }),
              ),
            ),
            React.createElement(
              'div',
              { className: 'facet-pet-sub' },
              React.createElement(
                'div',
                { className: 'facet-pet-opts' },
                React.createElement(
                  'div',
                  { className: 'facet-pet-size-row' },
                  React.createElement('span', null, t('pet.size')),
                  React.createElement(
                    'div',
                    { className: 'facet-seg', role: 'group', 'aria-label': t('pet.size') },
                    PET_SIZES.map(sz =>
                      React.createElement(
                        'button',
                        {
                          key: sz,
                          type: 'button',
                          'aria-pressed': (prefs.petSize || 'md') === sz,
                          onClick: () => controller.setPetSize(sz),
                        },
                        t(`pet.size.${sz}`),
                      ),
                    ),
                  ),
                ),
                featureSwitch('pet.minis', Boolean(prefs.petMinis), () => controller.setPetMinis(!controller.get().petMinis)),
                featureSwitch('pet.sleepOnIdle', prefs.petSleepOnIdle !== false, () => controller.setPetSleepOnIdle(!(controller.get().petSleepOnIdle !== false))),
              ),
            ),
            React.createElement(
              'div',
              { className: 'facet-pet-sub' },
              React.createElement(
                'div',
                { className: 'facet-pet-sub-head' },
                React.createElement('span', null, t('pet.habitat')),
              ),
              React.createElement(
                'div',
                { className: 'facet-pet-habitats', role: 'group', 'aria-label': t('pet.habitat') },
                PET_HABITATS.map(mode =>
                  React.createElement(
                    'button',
                    {
                      key: mode,
                      type: 'button',
                      className: 'facet-pet-hab-chip',
                      'aria-pressed': (prefs.petHabitat || 'auto') === mode,
                      'data-pet-habitat': mode,
                      onClick: () => controller.setPetHabitat(mode),
                    },
                    t(`pet.habitat.${mode}`),
                  ),
                ),
              ),
            ),
          ),
        ),
        React.createElement(
          'div',
          { className: 'facet-row facet-switches' },
          featureSwitch('heroSweep.label', prefs.heroSweep, () => controller.setHeroSweep(!controller.get().heroSweep)),
          featureSwitch('heatmap.setting', prefs.showHeatmap, () => controller.setHeatmapVisible(!controller.get().showHeatmap)),
          featureSwitch('sessionManager.setting', !followsHost && prefs.sessionManagerEnabled,
            () => controller.setSessionManagerEnabled(!controller.get().sessionManagerEnabled),
            followsHost ? t('sessionManager.facetOnly') : undefined),
        ),
      ),
    )
  }
}
