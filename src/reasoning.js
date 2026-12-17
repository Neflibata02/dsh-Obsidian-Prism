import { emitFacetEvent } from './bus.js'

const THUMB_INSET = 15
// Mirror DSH 0.3+ ModelSelect.tsx: hide 'off' on DeepSeek official providers unless it is the model default.
const OFF_HIDDEN_PROVIDERS = new Set(['deepseek-account', 'deepseek-official'])

// Rail glow and matching label ink for light and dark surfaces, in order of intensity.
const PALETTE = [
  ['#3bcce8', '#075776', '#88dafa'],
  ['#5199fa', '#214ca4', '#a0c8ff'],
  ['#8264fa', '#5433ad', '#cabbff'],
  ['#f491f4', '#82287f', '#f8c2ff'],
]

const STARS = [
  [7, 40, 1.5], [12, 71, 1], [17, 24, 2], [23, 57, 1],
  [29, 32, 5], [37, 70, 1.5], [44, 47, 2], [51, 20, 1],
  [59, 64, 1], [64, 39, 1.5], [72, 23, 2], [77, 64, 6],
  [85, 35, 1.5], [92, 57, 2],
]

const EFFORT_CSS = `
.facet-effort {
  --facet-effort-ink: var(--facet-effort-light-ink);
  --facet-effort-travel: calc(100% - 2 * var(--facet-effort-inset));
  --facet-effort-edge: calc(var(--facet-effort-inset) + var(--facet-effort-travel) * var(--facet-effort-position));
  --facet-effort-line: color-mix(in oklab, var(--dsw-alias-border-l3) 70%, var(--facet-effort-ink));
  --facet-effort-highlight: rgb(255 255 255 / 72%);
  --facet-effort-rail-bg: color-mix(in oklab, var(--dsw-alias-bg-layer-2) 83%, var(--dsw-alias-label-secondary));
  --facet-effort-halo: calc(13px + 8px * var(--facet-effort-energy));
  box-sizing: border-box;
  min-width: 0;
  margin: 3px 4px 4px;
  padding: 8px 10px 7px;
  border: 1px solid var(--facet-effort-line);
  border-radius: var(--dsw-radius-md, 12px);
  corner-shape: var(--dsw-corner-shape, squircle);
  background: linear-gradient(145deg,
    color-mix(in oklab, var(--dsw-alias-bg-layer-2) 94%, var(--facet-effort-glow)),
    var(--dsw-alias-bg-layer-1) 80%);
  box-shadow: inset 0 1px 0 var(--facet-effort-highlight),
    0 0 var(--facet-effort-halo) -7px color-mix(in srgb, var(--facet-effort-glow) 55%, transparent);
  color: var(--dsw-alias-label-primary);
  transition: border-color .18s ease, box-shadow .18s ease;
}

body[data-ds-dark-theme] .facet-effort {
  --facet-effort-ink: var(--facet-effort-dark-ink);
  --facet-effort-highlight: rgb(255 255 255 / 10%);
  --facet-effort-rail-bg: color-mix(in oklab, var(--dsw-alias-bg-base) 62%, var(--dsw-alias-bg-layer-3));
}

.facet-effort-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 3px;
  font-size: 12px;
  line-height: 18px;
}

.facet-effort-title {
  flex: none;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-xs, 4px);
  background: none;
  font: inherit;
  font-weight: 500;
  color: inherit;
}
.facet-effort-title:enabled { cursor: pointer; }
.facet-effort-title:enabled:hover { text-decoration: underline; }
.facet-effort-value {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 650;
  color: var(--facet-effort-ink);
  text-shadow: 0 0 9px color-mix(in srgb, var(--facet-effort-glow) 48%, transparent);
  transition: color .18s ease;
}

.facet-effort-slider {
  position: relative;
  height: 30px;
  border-radius: 999px;
  cursor: pointer;
  user-select: none;
  touch-action: none;
}
.facet-effort-slider[aria-disabled="true"] { cursor: default; }
.facet-effort-slider[data-dragging] { cursor: grabbing; }
.facet-effort-title:focus-visible, .facet-effort-slider:focus-visible {
  outline: 2px solid var(--facet-effort-ink);
  outline-offset: 2px;
}

.facet-effort-rail {
  position: absolute;
  inset: 2px 0;
  overflow: hidden;
  border-radius: 999px;
  corner-shape: round !important;
  background-color: var(--facet-effort-rail-bg);
  box-shadow: inset 0 0 0 1px var(--facet-effort-line), inset 0 2px 4px rgb(10 14 25 / 15%);
  pointer-events: none;
}

.facet-effort-fill {
  position: absolute;
  inset: 0 auto 0 0;
  width: var(--facet-effort-edge);
  background-image: linear-gradient(105deg, rgb(15 28 88 / 86%) 4%, transparent 91%),
    linear-gradient(180deg, rgb(255 255 255 / 19%), transparent 45%, rgb(17 7 49 / 23%));
  background-color: var(--facet-effort-glow);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 18%), 0 0 9px var(--facet-effort-glow);
  transition: width .19s cubic-bezier(.2,.75,.25,1), background-color .18s ease;
}

.facet-effort-stars {
  position: absolute;
  inset: 0;
  clip-path: inset(0 calc(100% - var(--facet-effort-edge)) 0 0);
  opacity: calc(.53 + .32 * var(--facet-effort-energy));
  transition: clip-path .19s cubic-bezier(.2,.75,.25,1), opacity .18s ease;
}
.facet-effort-star, .facet-effort-detent {
  position: absolute;
  border-radius: 50%;
  corner-shape: round !important;
  transform: translate(-50%, -50%);
}
.facet-effort-star {
  aspect-ratio: 1;
  background: #fff;
  box-shadow: 0 0 4px #e8ddff;
  opacity: .64;
  animation: facet-effort-twinkle var(--facet-star-duration) var(--facet-star-delay) ease-in-out infinite;
}
.facet-effort-star.is-flare {
  clip-path: polygon(50% 0, 62% 39%, 100% 50%, 62% 61%, 50% 100%, 38% 61%, 0 50%, 38% 39%);
}
@keyframes facet-effort-twinkle {
  0%, 100% { opacity: .38; }
  53% { opacity: .9; }
}

.facet-effort-detent {
  top: 50%;
  left: calc(var(--facet-effort-inset) + var(--facet-effort-travel) * var(--facet-effort-stop));
  width: 3px;
  height: 3px;
  background: color-mix(in srgb, var(--dsw-alias-label-secondary) 66%, transparent);
}
.facet-effort-detent[data-filled] { background: rgb(255 255 255 / 52%); }

.facet-effort-thumb {
  position: absolute;
  top: 50%;
  left: var(--facet-effort-edge);
  width: 20px;
  height: 20px;
  border-radius: 50%;
  corner-shape: round !important;
  transform: translate(-50%, -50%);
  background: #fff;
  box-shadow: 0 0 0 1px rgb(22 20 46 / 22%), 0 1px 3px rgb(13 16 34 / 38%),
    0 0 var(--facet-effort-halo) -2px var(--facet-effort-glow);
  pointer-events: none;
  transition: left .19s cubic-bezier(.2,.75,.25,1), box-shadow .18s ease;
}
.facet-effort-slider[data-dragging] :is(.facet-effort-fill, .facet-effort-stars, .facet-effort-thumb) {
  transition: none;
}
@media (prefers-reduced-motion: reduce) {
  .facet-effort-star { animation: none; }
  .facet-effort, .facet-effort :is(.facet-effort-value, .facet-effort-fill, .facet-effort-stars, .facet-effort-thumb) {
    transition: none;
  }
}
`

function clamp(value, max = 1) {
  return Math.max(0, Math.min(max, value))
}

function paletteAt(energy) {
  const scaled = energy * (PALETTE.length - 1)
  const start = Math.floor(scaled)
  const mix = Math.round((scaled - start) * 100)
  if (mix === 0) return PALETTE[start]
  return PALETTE[start].map((color, i) => `color-mix(in oklab, ${color}, ${PALETTE[start + 1][i]} ${mix}%)`)
}

function pointerPosition(event) {
  const { left, width } = event.currentTarget.getBoundingClientRect()
  const travel = Math.max(1, width - 2 * THUMB_INSET)
  return clamp((event.clientX - left - THUMB_INSET) / travel)
}

export function createEffortSlider(React) {
  const h = React.createElement
  const stars = STARS.map(([x, y, size], index) => h('span', {
    key: x,
    className: size > 3 ? 'facet-effort-star is-flare' : 'facet-effort-star',
    style: {
      left: x + '%',
      top: y + '%',
      width: size,
      '--facet-star-duration': (3.6 + (index % 5) * .63) + 's',
      '--facet-star-delay': -index * .73 + 's',
    },
  }))

  function ReasoningControl({ directory, sessionId, locked, reportFailure, t }) {
    const store = directory.store
    const subscribe = React.useCallback(listener => store.subscribe(listener), [store])
    const getSnapshot = React.useCallback(() => store.getSnapshot(), [store])
    const { current, groups, retainedEffort } = React.useSyncExternalStore(subscribe, getSnapshot)
    const [draft, setDraft] = React.useState(null)
    const pointer = React.useRef(null)
    const pending = React.useRef(null)
    const slider = React.useRef(null)
    const labelId = React.useId()
    const sliderId = React.useId()

    const group = groups.find(item => item.id === current?.provider)
    const reasoning = group?.models.find(model => model.id === current?.model)?.reasoning
    const rawEfforts = reasoning?.efforts ?? []
    const hidesOff = current?.provider !== undefined && OFF_HIDDEN_PROVIDERS.has(current.provider)
    const efforts = hidesOff
      ? rawEfforts.filter(effort => effort.id !== 'off' || effort.id === reasoning?.defaultEffort)
      : rawEfforts
    const saved = current?.reasoningEffort ?? reasoning?.defaultEffort
    const selectionKey = JSON.stringify([
      current?.provider, current?.model, current?.reasoningEffort, reasoning?.defaultEffort,
      efforts.map(effort => effort.id),
    ])
    // Mirror the native menu's provider-default choice when the catalog does not specify one.
    const levels = efforts.length > 0 && reasoning.defaultEffort === undefined
      ? [{ id: undefined, name: t('effort.default') }, ...efforts]
      : efforts
    const lastIndex = Math.max(0, levels.length - 1)
    const disabled = locked || lastIndex === 0

    const releasePointer = React.useCallback(() => {
      const captured = pointer.current
      pointer.current = null
      if (captured?.element.hasPointerCapture(captured.id)) {
        captured.element.releasePointerCapture(captured.id)
      }
    }, [])

    // Clear a preview when the host changes the selection or the available detents.
    React.useLayoutEffect(() => {
      setDraft(null)
      return releasePointer
    }, [directory, selectionKey, releasePointer])

    React.useLayoutEffect(() => {
      if (disabled && pointer.current !== null) {
        releasePointer()
        setDraft(null)
      }
    }, [disabled, releasePointer])

    React.useLayoutEffect(() => () => { pending.current = null }, [directory])

    if (!current || levels.length === 0) return null

    const savedIndex = levels.findIndex(effort => effort.id === saved)
    const steps = lastIndex || 1
    const savedPosition = Math.max(0, savedIndex) / steps
    const position = draft?.position ?? savedPosition
    const index = Math.round(position * lastIndex)
    const energy = index / steps
    const value = draft === null && savedIndex === -1 ? retainedEffort ?? saved : levels[index].name
    const [glow, lightInk, darkInk] = paletteAt(energy)

    async function commit(nextIndex) {
      const { current: live, pending: selecting } = getSnapshot()
      const { id } = levels[nextIndex]
      if (disabled || pending.current || selecting !== null || id === saved
        || live?.provider !== current.provider || live?.model !== current.model
        || live?.reasoningEffort !== current.reasoningEffort) {
        if (!pending.current) setDraft(null)
        return
      }

      const operation = {}
      pending.current = operation
      setDraft({ position: nextIndex / lastIndex, dragging: false })

      let failure
      try {
        // The installed ModelDirectory takes a full model selection, even for an effort-only update.
        const selection = id === undefined
          ? { provider: live.provider, model: live.model }
          : { provider: live.provider, model: live.model, reasoningEffort: id }
        const result = await directory.select(selection)
        if (!result?.ok) failure = result?.error?.message || t('effort.error')
      } catch (error) {
        failure = error?.message || t('effort.error')
      }
      if (pending.current !== operation) return
      pending.current = null
      setDraft(null)
      if (failure) {
        reportFailure?.(failure)
        return
      }
      const tier = id?.trim().toLowerCase()
      if (/^(xhigh|extra|max|ultra|deep)$/.test(tier)) emitFacetEvent('effort-tier', { tier: 'xhigh', sessionId })
      else if (tier === 'high') emitFacetEvent('effort-tier', { tier, sessionId })
    }

    const preview = event => setDraft({ position: pointerPosition(event), dragging: true })
    const finishDrag = (event, confirm) => {
      if (pointer.current?.id !== event.pointerId) return
      releasePointer()
      if (confirm) void commit(Math.round(pointerPosition(event) * lastIndex))
      else setDraft(null)
    }
    const onKeyDown = event => {
      let next
      switch (event.key) {
        case 'ArrowLeft':
        case 'ArrowDown': next = index - 1; break
        case 'ArrowRight':
        case 'ArrowUp': next = index + 1; break
        case 'Home': next = 0; break
        case 'End': next = lastIndex; break
        default: return
      }
      event.preventDefault()
      event.stopPropagation()
      if (pointer.current === null) void commit(clamp(next, lastIndex))
    }

    return h(React.Fragment, null,
      h('style', { 'data-facet-effort': '' }, EFFORT_CSS),
      h('div', {
        className: 'facet-effort',
        style: {
          '--facet-effort-inset': THUMB_INSET + 'px',
          '--facet-effort-position': position,
          '--facet-effort-energy': energy,
          '--facet-effort-glow': glow,
          '--facet-effort-light-ink': lightInk,
          '--facet-effort-dark-ink': darkInk,
        },
      },
      h('div', { className: 'facet-effort-head' },
        // The header participates in DSH's menu navigation and hands focus to the slider.
        h('button', {
          id: labelId,
          type: 'button',
          role: 'menuitem',
          className: 'facet-effort-title',
          'aria-controls': sliderId,
          disabled,
          onClick: () => slider.current?.focus({ preventScroll: true }),
        }, t('effort.label')),
        h('span', { className: 'facet-effort-value' }, value),
      ),
      h('div', {
        id: sliderId,
        ref: slider,
        className: 'facet-effort-slider',
        role: 'slider',
        tabIndex: lastIndex > 0 ? 0 : -1,
        'aria-labelledby': labelId,
        'aria-valuemin': 0,
        'aria-valuemax': lastIndex,
        'aria-valuenow': index,
        'aria-valuetext': value,
        'aria-disabled': disabled,
        'data-dragging': draft?.dragging ? '' : undefined,
        onKeyDown,
        onPointerDown: event => {
          if (disabled || pending.current || event.button !== 0 || pointer.current !== null) return
          event.preventDefault()
          const element = event.currentTarget
          element.setPointerCapture(event.pointerId)
          pointer.current = { element, id: event.pointerId }
          element.focus({ preventScroll: true })
          preview(event)
        },
        onPointerMove: event => {
          if (pointer.current?.id === event.pointerId) preview(event)
        },
        onPointerUp: event => finishDrag(event, true),
        onPointerCancel: event => finishDrag(event, false),
        onLostPointerCapture: event => finishDrag(event, false),
      },
      h('span', { className: 'facet-effort-rail', 'aria-hidden': true },
        h('span', { className: 'facet-effort-fill' }),
        h('span', { className: 'facet-effort-stars' }, stars),
        levels.map((level, stop) => h('span', {
          key: level.id === undefined ? 'default' : `effort:${level.id}`,
          className: 'facet-effort-detent',
          style: { '--facet-effort-stop': stop / steps },
          'data-filled': stop <= index ? '' : undefined,
        })),
      ),
      h('span', { className: 'facet-effort-thumb', 'aria-hidden': true }),
      )),
    )
  }

  return function EffortSlider({ ctx, sessionId, ...props }) {
    const [binding, setBinding] = React.useState(null)

    React.useEffect(() => {
      if (sessionId === undefined) return
      let directory
      try {
        directory = ctx.get('modelDirectories')?.directoryFor(sessionId)
      } catch {
        return
      }
      if (!directory) return
      setBinding({ ctx, sessionId, directory })
      // The host menu renders catalog load failures from the shared store.
      void directory.load().catch(() => {})
    }, [ctx, sessionId])

    if (binding?.ctx !== ctx || binding.sessionId !== sessionId) return null
    return h(ReasoningControl, { ...props, sessionId, directory: binding.directory })
  }
}
