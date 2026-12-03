import { emitFacetEvent } from './bus.js'

/** 试管与弹层样式随 dock 条目装卸。 */
const VIAL_CSS = `
.facet-vial{display:inline-flex;align-items:center;gap:5px;padding:1px 4px;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;font:inherit;color:var(--dsw-alias-label-tertiary);cursor:pointer}
.facet-vial:hover,.facet-vial[aria-expanded=true]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
.facet-vial:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.facet-vial-tube{display:block;flex:none;width:18px;height:29px;--facet-vial-edge:color-mix(in oklab,var(--dsw-alias-label-secondary,#64748b) 65%,#87b2ca)}
.facet-vial-level{transition:transform .38s cubic-bezier(.2,.75,.25,1),opacity .22s ease}
.facet-vial-dye stop{transition:stop-color .38s ease}
.facet-vial-front-wave{animation:facet-vial-current 3.4s linear infinite}
.facet-vial-back-wave{transform:translateX(-7px);transition:fill .38s ease;animation:facet-vial-current 5.8s linear infinite reverse;animation-delay:-1.15s}
@keyframes facet-vial-current{from{transform:translateX(0)}to{transform:translateX(-20px)}}
.facet-vial-bubble{animation:facet-vial-rise 4.6s ease-in-out infinite}
.facet-vial-bubble+ .facet-vial-bubble{animation-duration:5.7s;animation-delay:-2.6s}
@keyframes facet-vial-rise{0%{transform:translateY(0);opacity:0}35%{opacity:.65}75%{opacity:.25}100%{transform:translateY(-6px);opacity:0}}
@media(prefers-reduced-motion:reduce){
  .facet-vial-front-wave,.facet-vial-back-wave,.facet-vial-bubble{animation:none}
  .facet-vial-level,.facet-vial-dye stop,.facet-vial-back-wave{transition:none}
}
.facet-vial-label,.facet-vial-fallback{font-size:11px;line-height:18px;font-variant-numeric:tabular-nums}
.facet-vial-fallback{padding:2px 5px}
.facet-vial-panel{position:fixed;z-index:2147483000;width:min(248px,calc(100vw - 16px));max-height:calc(100vh - 16px);overflow:auto;box-sizing:border-box;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-specific-menu,var(--dsw-alias-bg-overlay));backdrop-filter:var(--dsw-menu-backdrop-filter);color:var(--dsw-alias-label-primary);box-shadow:var(--dsw-elevation-prominent,0 10px 28px rgba(0,0,0,.24));font:12px/1.5 -apple-system,BlinkMacSystemFont,sans-serif}
.facet-vial-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.facet-vial-pct{font-size:16px;font-weight:500;font-variant-numeric:tabular-nums}
.facet-vial-fig{font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;margin-top:2px}
.facet-vial-rows{margin-top:8px}
.facet-vial-band{display:flex;overflow:hidden;height:3px;margin:7px 0 4px;border-radius:999px}
.facet-vial-band span{flex-basis:0}
.facet-vial-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:2px 0}
.facet-vial-k{display:flex;align-items:center;gap:6px;color:var(--dsw-alias-label-secondary)}
.facet-vial-v{font-variant-numeric:tabular-nums}
.facet-vial-swatch{display:inline-block;width:8px;height:8px;border-radius:2px}
.facet-vial-rule{height:.5px;background:var(--dsw-alias-border-l2);margin:7px 0}
`

const SHELL = 'M7 1.5H15.5Q19.5 1.5 19.5 5.4V28.6C19.5 33.6 16.4 36.6 11.3 36.6S3 33.6 3 28.6V5.4Q3 1.5 7 1.5Z'
const CHAMBER = 'M7 3.4H15.5Q17.7 3.4 17.7 5.8V28.5C17.7 32.6 15.1 34.9 11.3 34.9S4.8 32.6 4.8 28.5V5.8Q4.8 3.4 7 3.4Z'
const COOL = 'color-mix(in oklab,#11bddd 70%,var(--dsw-alias-brand-primary,#3187e8))'
const PRESSURE_COLORS = [
  [0, COOL],
  [.5, '#8656e5'],
  [.74, '#e7a12d'],
  [1, '#ef635f'],
]

function liquidColor(ratio) {
  const upperIndex = PRESSURE_COLORS.findIndex(([level]) => ratio <= level)
  if (upperIndex === 0) return COOL
  const [lowerLevel, lowerColor] = PRESSURE_COLORS[upperIndex - 1]
  const [upperLevel, upperColor] = PRESSURE_COLORS[upperIndex]
  const share = (100 * (ratio - lowerLevel) / (upperLevel - lowerLevel)).toFixed(2)
  return `color-mix(in oklab,${upperColor} ${share}%,${lowerColor})`
}

/** 每 20 个 SVG 单位重复一次，四段贝塞尔曲线沿正弦波的切线衔接。 */
function waveCurve(amplitude) {
  const tangent = (amplitude * Math.PI / 6).toFixed(2)
  let curve = 'M-20 0'
  for (let x = -20; x < 40; x += 20) {
    curve += `C${x + 5 / 3} -${tangent} ${x + 10 / 3} -${amplitude} ${x + 5} -${amplitude}`
    curve += `S${x + 25 / 3} -${tangent} ${x + 10} 0`
    curve += `S${x + 40 / 3} ${amplitude} ${x + 15} ${amplitude}`
    curve += `S${x + 55 / 3} ${tangent} ${x + 20} 0`
  }
  return curve
}

const FRONT_WAVE = waveCurve(1.35)
const BACK_WAVE = waveCurve(2.05)

/** 紧凑 token 数，K / M 保留一位小数。 */
function compactTokens(value) {
  if (value >= 1000000) return (Math.round(value / 100000) / 10) + 'M'
  if (value >= 1000) return (Math.round(value / 100) / 10) + 'K'
  return String(value)
}

export function createVialCell(React, createPortal) {
  const h = React.createElement

  function VialTube({ ratio }) {
    const id = React.useId()
    const glass = id + '-glass'
    const coating = id + '-coating'
    const lens = id + '-lens'
    const dye = id + '-dye'
    const clip = id + '-chamber'
    const url = key => `url("#${key}")`
    const stop = (offset, stopColor, stopOpacity) => h('stop', { offset, stopColor, stopOpacity })
    const surface = 35 - ratio * 29.7

    return h('svg', {
      className: 'facet-vial-tube',
      viewBox: '0 0 23 38',
      'aria-hidden': true,
      style: { '--facet-vial-liquid': liquidColor(ratio) },
    },
      h('defs', null,
        h('clipPath', { id: clip }, h('path', { d: CHAMBER })),
        h('linearGradient', { id: glass },
          stop(0, '#a3c0d4', .54),
          stop(.14, '#e6f8ff', .61),
          stop(.28, '#a7cfe3', .22),
          stop(.57, '#a6c5d7', .07),
          stop(.78, '#9ab7ca', .16),
          stop(.93, '#e0f5ff', .48),
          stop(1, 'var(--facet-vial-edge)', .45)),
        h('linearGradient', { id: coating },
          stop(0, 'var(--facet-vial-edge)', .53),
          stop(.18, '#27374e', .15),
          stop(.44, '#27374e', 0),
          stop(.74, '#27374e', .05),
          stop(1, 'var(--facet-vial-edge)', .44)),
        h('linearGradient', { id: lens, x2: '0%', y2: '100%' },
          stop(0, '#fff', .95),
          stop(.34, '#e9faff', .7),
          stop(.75, '#c9e9ff', .22),
          stop(1, '#eafaff', .54)),
        h('linearGradient', {
          id: dye, className: 'facet-vial-dye', gradientUnits: 'userSpaceOnUse',
          x1: 0, x2: 0, y1: -2, y2: 31,
        },
          stop(0, 'color-mix(in oklab,var(--facet-vial-liquid),#fff 22%)'),
          stop(.19, 'var(--facet-vial-liquid)'),
          stop(1, 'color-mix(in oklab,var(--facet-vial-liquid),#12233f 46%)'))),
      h('path', { d: SHELL, fill: url(glass), stroke: 'var(--facet-vial-edge)', strokeOpacity: .68, strokeWidth: .66 }),
      h('g', { clipPath: url(clip) },
        h('path', { d: CHAMBER, fill: 'var(--dsw-alias-bg-layer-2,#a8b6c8)', opacity: .52 }),
        h('g', {
          className: 'facet-vial-level',
          style: { transform: `translateY(${surface}px)`, opacity: Math.min(1, ratio * 38) },
        },
          h('path', {
            className: 'facet-vial-back-wave',
            d: BACK_WAVE + 'V38H-20Z',
            fill: 'var(--facet-vial-liquid)',
            opacity: .47,
          }),
          h('g', { className: 'facet-vial-front-wave' },
            h('path', { d: FRONT_WAVE + 'V38H-20Z', fill: url(dye) }),
            h('path', { d: FRONT_WAVE, fill: 'none', stroke: '#f0fbff', strokeOpacity: .76, strokeWidth: .58 }))),
        ratio > .76 ? h('g', {
          opacity: Math.min(1, (ratio - .76) / .16) * .64,
          fill: 'none',
          stroke: '#f3faff',
          strokeWidth: .45,
        },
          h('circle', { className: 'facet-vial-bubble', cx: 9, cy: 29, r: .8, opacity: .42 }),
          h('circle', { className: 'facet-vial-bubble', cx: 13, cy: 23, r: .56, opacity: .32 })) : null,
        h('path', { d: CHAMBER, fill: url(coating), stroke: 'var(--facet-vial-edge)', strokeOpacity: .48, strokeWidth: .64 })),
      h('path', {
        d: 'M6.7 2.55C5.15 2.72 4.02 4.05 4.02 5.76V28.4Q4.02 32.4 6.75 34.35M18.52 6.2V28.8Q18.52 31.3 17.01 33.3',
        fill: 'none', stroke: url(lens), strokeWidth: .72, strokeLinecap: 'round',
      }),
      h('path', {
        d: 'M5.9 7.5V26.8M6.9 33.9Q11.25 36.7 15.6 33.9M8 2.48H14.6',
        fill: 'none', stroke: url(lens), strokeOpacity: .68, strokeWidth: .57, strokeLinecap: 'round',
      }),
      h('path', {
        d: 'M14.05 8.9H16.9M15.35 14.4H16.9M14.05 19.9H16.9M15.35 25.4H16.9M14.05 29.8H16.55',
        fill: 'none', stroke: 'var(--facet-vial-edge)', strokeOpacity: .86, strokeWidth: .6, strokeLinecap: 'round',
      }))
  }

  function VialReading({ hasPressure, used, capacity, ratio, breakdown, usage, total, cacheHit, t }) {
    const percent = hasPressure ? Math.round(ratio * 100) + '%' : null
    const fallbackText = compactTokens(total) + (cacheHit === null ? '' : ' · ' + t('vial.cacheHit') + ' ' + cacheHit + '%')
    const panelId = React.useId()
    const [open, setOpen] = React.useState(false)
    const [anchorPos, setAnchorPos] = React.useState(null)
    const rootRef = React.useRef(null)
    const panelRef = React.useRef(null)

    const highAlertedRef = React.useRef(false)
    React.useEffect(() => {
      if (hasPressure && ratio > 0.76) {
        if (!highAlertedRef.current) {
          highAlertedRef.current = true
          emitFacetEvent('vial-high', { ratio })
        }
      } else {
        highAlertedRef.current = false
      }
    }, [hasPressure, ratio])

    React.useEffect(() => {
      if (!open) return undefined
      emitFacetEvent('vial-opened', { ratio })
      const root = rootRef.current
      const position = () => {
        const rect = root.getBoundingClientRect()
        const width = Math.min(248, window.innerWidth - 16)
        const left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.left + (rect.width - width) / 2))
        setAnchorPos({ bottom: window.innerHeight - rect.top + 6, left })
      }
      const onPointerDown = event => {
        if (root.contains(event.target) || panelRef.current?.contains(event.target)) return
        setOpen(false)
      }
      const onKeyDown = event => {
        if (event.key !== 'Escape') return
        setOpen(false)
        root.focus()
      }
      position()
      document.addEventListener('pointerdown', onPointerDown, true)
      document.addEventListener('keydown', onKeyDown)
      window.addEventListener('resize', position)
      return () => {
        document.removeEventListener('pointerdown', onPointerDown, true)
        document.removeEventListener('keydown', onKeyDown)
        window.removeEventListener('resize', position)
      }
    }, [open])

    const parts = breakdown == null ? [] : [
      { key: 'system', value: breakdown.systemTokens, color: 'var(--dsw-alias-chart-system)' },
      { key: 'tools', value: breakdown.toolsTokens, color: 'var(--dsw-alias-chart-tools)' },
      { key: 'messages', value: breakdown.messageTokens, color: 'var(--dsw-alias-chart-messages)' },
    ]
    const showParts = parts.length > 0 && (hasPressure || parts.some(part => part.value > 0))

    const row = (label, color, value) => h('div', { className: 'facet-vial-row', key: label },
      h('span', { className: 'facet-vial-k' },
        color && h('span', { className: 'facet-vial-swatch', style: { background: color } }),
        label),
      h('span', { className: 'facet-vial-v' }, value))

    const panel = open && h('div', {
      id: panelId,
      ref: panelRef,
      className: 'facet-vial-panel',
      role: 'dialog',
      'aria-label': t('vial.title'),
      style: anchorPos ?? { visibility: 'hidden' },
    },
      hasPressure
        ? h(React.Fragment, null,
            h('div', { className: 'facet-vial-head' },
              h('span', null, t('vial.used')),
              h('span', { className: 'facet-vial-pct' }, percent)),
            h('div', { className: 'facet-vial-fig' },
              '~' + compactTokens(used) + ' / ' + compactTokens(capacity)))
        : h(React.Fragment, null,
            h('div', { className: 'facet-vial-head' },
              h('span', null, t('vial.total')),
              h('span', { className: 'facet-vial-pct' }, compactTokens(total))),
            cacheHit === null ? null : h('div', { className: 'facet-vial-fig' },
              t('vial.cacheHit') + ' ' + cacheHit + '%')),
      showParts && h('div', { className: 'facet-vial-rows' },
        parts.some(part => part.value > 0) && h('div', { className: 'facet-vial-band', 'aria-hidden': true },
          parts.map(part => h('span', { key: part.key, style: { flexGrow: part.value, background: part.color } }))),
        parts.map(part => row(t('vial.' + part.key), part.color, '~' + compactTokens(part.value)))),
      usage == null ? null : h('div', null,
        h('div', { className: 'facet-vial-rule' }),
        row(t('vial.input'), null, compactTokens(usage.uncachedInputTokens)),
        usage.cacheReadTokens === 0 ? null : row(t('vial.cacheRead'), null, compactTokens(usage.cacheReadTokens)),
        usage.cacheWriteTokens === 0 ? null : row(t('vial.cacheWrite'), null, compactTokens(usage.cacheWriteTokens)),
        row(t('vial.output'), null, compactTokens(usage.outputTokens)),
        h('div', { className: 'facet-vial-rule' }),
        h('div', { className: 'facet-vial-fig' },
          t('vial.total') + ' ' + compactTokens(total) + (cacheHit === null ? '' : ' · ' + t('vial.cacheHit') + ' ' + cacheHit + '%'))))

    return h(React.Fragment, null,
      h('button', {
        ref: rootRef,
        type: 'button',
        className: hasPressure ? 'facet-vial' : 'facet-vial facet-vial-fallback',
        'aria-haspopup': 'dialog',
        'aria-expanded': open,
        'aria-controls': open ? panelId : undefined,
        'aria-label': hasPressure ? t('vial.label') + ' ' + percent : fallbackText,
        onClick: () => setOpen(value => !value),
      },
        hasPressure
          ? h(React.Fragment, null,
              h(VialTube, { ratio }),
              h('span', { className: 'facet-vial-label' }, percent))
          : fallbackText),
      panel ? createPortal(panel, document.body) : null)
  }

  return function VialCell(props) {
    const view = typeof props.useProjection === 'function' ? props.useProjection : () => undefined
    const t = typeof props.t === 'function' ? props.t : key => key
    const pressure = view('contextPressure')
    const breakdown = view('contextBreakdown')
    const usage = view('tokenUsage')
    const used = pressure?.projectedTokens ?? pressure?.pressureTokens
    const capacity = pressure?.contextWindow
    const hasPressure = Number.isFinite(used) && Number.isFinite(capacity) && capacity > 0
    const billed = usage == null ? 0 : usage.uncachedInputTokens + usage.cacheReadTokens + usage.cacheWriteTokens
    const total = billed + (usage?.outputTokens ?? 0)
    const cacheHit = billed > 0 ? Math.round(usage.cacheReadTokens / billed * 100) : null

    // 无上下文容量时仍保留可点击用量药丸与明细弹层，全无数据时让出空间。
    if (!hasPressure && total === 0) return null
    const reading = h(VialReading, {
      hasPressure,
      used,
      capacity,
      ratio: hasPressure ? Math.min(1, Math.max(0, used / capacity)) : 0,
      breakdown,
      usage,
      total,
      cacheHit,
      t,
    })

    return h(React.Fragment, null, h('style', null, VIAL_CSS), reading)
  }
}
