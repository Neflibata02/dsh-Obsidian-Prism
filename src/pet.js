import mascotRig from './vendor/dual-mascot-rig.cjs'
import { emitFacetEvent, onFacetEvent } from './bus.js'

// Original 24×24 pixel artwork for the compact bottom-dock mode.
const CRYSTAL = [
  ['edge', [
    [11, 2, 2, 1], [9, 3, 6, 1], [7, 4, 10, 1], [6, 5, 12, 1],
    [5, 6, 14, 2], [4, 8, 16, 3], [3, 11, 18, 5], [4, 16, 16, 2],
    [6, 18, 12, 2], [6, 20, 4, 2], [14, 20, 4, 2],
  ]],
  ['shadow', [
    [11, 3, 2, 1], [9, 4, 6, 1], [7, 5, 10, 1], [6, 6, 12, 2],
    [5, 8, 14, 3], [4, 11, 16, 5], [5, 16, 14, 2], [7, 18, 10, 1],
  ]],
  ['face', [
    [11, 3, 1, 1], [9, 4, 4, 1], [7, 5, 7, 1], [6, 6, 9, 2],
    [5, 8, 11, 3], [4, 11, 13, 5], [5, 16, 10, 1],
  ]],
  ['light', [
    [11, 3, 1, 1], [9, 4, 3, 1], [8, 5, 4, 1], [7, 6, 4, 1],
    [6, 7, 4, 2], [5, 9, 3, 2], [4, 11, 2, 3],
  ]],
  ['rim', [
    [10, 5, 2, 1], [8, 6, 2, 1], [7, 7, 1, 2],
    [15, 6, 2, 1], [16, 7, 2, 1], [17, 8, 2, 2], [18, 10, 1, 1],
    [17, 15, 2, 1], [15, 16, 3, 1], [7, 20, 2, 1], [15, 20, 2, 1],
  ]],
  ['blush', [[5, 15, 2, 1], [16, 15, 2, 1]]],
]
const OPEN_EYES = [[7, 11, 2, 3], [14, 11, 2, 3]]
const CLOSED_EYES = [[7, 13, 2, 1], [14, 13, 2, 1]]

const STAGE_CSS = `
.facet-pet-overlay {
  position: absolute;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  z-index: 22;
  pointer-events: none;
  overflow: visible;
  user-select: none;
}
.facet-mascot-stage {
  position: absolute;
  inset-inline: 0;
  bottom: -9px;
  width: auto;
  height: 84px;
  z-index: 22;
  visibility: visible;
  pointer-events: none;
  user-select: none;
  overflow: visible;
}
.facet-mascot-stage .ag-v2-mascot-actor {
  position: absolute;
  inset: auto auto 0 0;
  width: 96px;
  height: 84px;
  pointer-events: auto;
  cursor: grab;
  touch-action: none;
  transition: transform .22s cubic-bezier(.22, 1, .36, 1);
  outline: 0;
}
.facet-mascot-stage .ag-v2-mascot-actor:is(:focus, :focus-visible) {
  outline: none !important;
  box-shadow: none !important;
}
.facet-mascot-stage .ag-v2-mascot-actor::after {
  content: "";
  position: absolute;
  left: 50%;
  bottom: 5px;
  width: 44px;
  height: 8px;
  transform: translateX(-50%);
  border-radius: 999px;
  background: radial-gradient(50% 50% at 50% 50%, #0000006B, #00000029 58%, transparent);
  pointer-events: none;
  z-index: 0;
}
.facet-mascot-stage[data-facet-scheme="light"] .ag-v2-mascot-actor::after {
  background: radial-gradient(50% 50% at 50% 50%, rgb(15 23 42 / 0.24), rgb(15 23 42 / 0.08) 58%, transparent);
}
.facet-mascot-stage .ag-v2-mascot-actor:is(:active, [data-direct="1"]) {
  transition: none !important;
  will-change: transform;
}
.facet-mascot-stage .ag-v2-mascot-actor:is(:active, [data-dragging="1"]) {
  cursor: grabbing !important;
}
.facet-mascot-stage .ag-v2-mascot-canvas {
  position: relative;
  z-index: 1;
  width: 96px;
  height: 84px;
  display: block;
  image-rendering: pixelated;
  pointer-events: none;
}
.facet-mascot-stage .ag-v2-mini-pile {
  position: absolute;
  left: 12px;
  bottom: 1px;
  height: 32px;
  display: none;
  align-items: flex-end;
  pointer-events: none;
  z-index: 20;
}
.facet-mascot-stage .ag-v2-mini-crab-canvas {
  position: absolute;
  inset: auto auto 0 0;
  width: 40px;
  height: 32px;
  image-rendering: pixelated;
  pointer-events: none;
  transition: transform .1s linear;
}
.facet-mascot-stage .ag-v2-mini-crab-canvas:is(:active, [data-direct="1"]) {
  transition: none !important;
  will-change: transform;
}
.facet-mascot-stage .ag-v2-mini-crab-canvas:is(:active, [data-dragging="1"]) {
  cursor: grabbing !important;
}
.facet-mascot-stage[data-ag-mascot-peek="1"] {
  z-index: 8 !important;
  pointer-events: none !important;
  user-select: none !important;
  clip-path: inset(-48px -24px 8px -24px) !important;
}
.facet-mascot-stage[data-ag-mascot-peek="1"] .ag-v2-mascot-actor::after {
  opacity: 0 !important;
}
`

const DOCK_PET_CSS = `
.facet-pet {
  --facet-pet-accent: var(--dsw-alias-brand-primary, #5288dc);
  --facet-pet-edge: color-mix(in srgb, var(--facet-pet-accent) 44%, var(--dsw-alias-label-primary, #242c3e));
  --facet-pet-shadow: color-mix(in srgb, var(--facet-pet-accent) 69%, #182443);
  --facet-pet-face: color-mix(in srgb, var(--facet-pet-accent) 60%, #eff8ff);
  --facet-pet-light: color-mix(in srgb, var(--facet-pet-accent) 28%, #eff8ff);
  --facet-pet-rim: color-mix(in srgb, var(--facet-pet-accent) 20%, #fff8e8);
  --facet-pet-blush: color-mix(in srgb, var(--facet-pet-accent) 26%, #ffc4a5);
  --facet-pet-ink: #16203a;
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 28px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-xs, 4px);
  background: transparent;
  cursor: pointer;
}
.facet-pet:hover { background: var(--dsw-alias-interactive-bg-hover); }
.facet-pet:focus-visible { outline: 1px solid var(--facet-pet-accent); outline-offset: 1px; }
.facet-pet > svg { display: block; overflow: visible; pointer-events: none; }
.facet-pet-motion, .facet-pet-crystal { transform-origin: 50% 21px; }
.facet-pet-worry, .facet-pet-bubble, .facet-pet-warning { opacity: 0; }
.facet-pet:is([data-state="idle"], [data-state="waiting"]) .facet-pet-crystal {
  animation: facet-pet-breathe 3.6s steps(1) infinite;
}
.facet-pet:is([data-state="idle"], [data-state="waiting"]) .facet-pet-eyes {
  animation: facet-pet-blink 5.4s steps(1) infinite;
}
.facet-pet:is([data-state="thinking"], [data-state="tool"]) .facet-pet-glint {
  animation: facet-pet-shimmer 1.8s ease-in-out infinite;
}
.facet-pet:is([data-state="thinking"], [data-state="tool"]) .facet-pet-bubble {
  animation: facet-pet-bubbles 1.8s steps(1) infinite;
}
.facet-pet[data-state="streaming"] .facet-pet-crystal {
  animation: facet-pet-hop 820ms steps(1) infinite;
}
.facet-pet[data-state="error"] :is(.facet-pet-eyes, .facet-pet-smile) { opacity: 0; }
.facet-pet[data-state="error"] :is(.facet-pet-worry, .facet-pet-warning) { opacity: 1; }
.facet-pet[data-petting] .facet-pet-crystal { animation: none; }
.facet-pet[data-petting] .facet-pet-motion { animation: facet-pet-pat 480ms steps(1); }

@keyframes facet-pet-breathe {
  0%, 72%, 100% { transform: translateY(0); }
  34% { transform: translateY(-1px); }
}
@keyframes facet-pet-blink {
  0%, 45%, 53%, 100% { opacity: 1; }
  48% { opacity: 0; }
}
@keyframes facet-pet-shimmer {
  0%, 100% { opacity: .25; }
  50% { opacity: 1; }
}
@keyframes facet-pet-bubbles {
  0%, 90%, 100% { opacity: 0; transform: translate(0, 1px); }
  22% { opacity: .65; transform: translate(0, 0); }
  50% { opacity: 1; transform: translate(1px, -2px); }
  75% { opacity: .45; transform: translate(1px, -3px); }
}
@keyframes facet-pet-hop {
  0%, 56%, 100% { transform: translateY(0); }
  15%, 41% { transform: translateY(-2px); }
  24% { transform: translateY(-4px); }
}
@keyframes facet-pet-pat {
  0%, 86%, 100% { transform: translateY(0); }
  12%, 57% { transform: translateY(-2px); }
  23%, 42% { transform: translateY(-5px); }
  72% { transform: scaleY(.90); }
}
@media (prefers-reduced-motion: reduce) {
  .facet-pet .facet-pet-crystal,
  .facet-pet .facet-pet-eyes,
  .facet-pet .facet-pet-glint,
  .facet-pet .facet-pet-bubble { animation: none !important; }
  .facet-pet:is([data-state="thinking"], [data-state="tool"]) .facet-pet-bubble { opacity: 1; }
  .facet-pet[data-petting] .facet-pet-motion { animation: facet-pet-shimmer 240ms ease-out reverse; }
}
`

function selectSessionState(session) {
  if (session?.running === true) return 'running'
  if (session?.promptError != null || session?.lastAgentError != null) return 'error'
  return 'idle'
}

function selectLiveState(chat) {
  try {
    const nodes = chat?.nodes?.values()
    if (!Array.isArray(nodes)) return null
    const step = nodes.findLast(node => node?.kind === 'assistant-step' && node.data?.status === 'running')
    const blocks = step?.data?.blocks
    if (!Array.isArray(blocks)) return null
    if (blocks.some(block => block?.kind === 'text')) return 'streaming'
    if (blocks.some(block => block?.kind === 'tool-call')) return 'tool'
    if (blocks.some(block => block?.kind === 'reasoning')) return 'thinking'
  } catch {
    // Live node store may be unavailable while Conversation binding changes.
  }
  return null
}

const selectNoLiveState = () => null

/** 根据当前模型标识推导活跃阵营（用于多宠轮值与交接演出）。 */
function inferCampFromSnapshot(snapshot) {
  const cur = snapshot?.current
  if (!cur) return 'deepseek'
  const group = Array.isArray(snapshot.groups)
    ? snapshot.groups.find(item => item?.id === cur.provider)
    : null
  const model = Array.isArray(group?.models)
    ? group.models.find(item => item?.id === cur.model)
    : null
  const haystack = `${cur.provider || ''} ${cur.model || ''} ${model?.name || ''}`.toLowerCase()
  if (/claude|anthropic|sonnet|opus|haiku/.test(haystack)) return 'claude'
  if (/gemini|google|gemma/.test(haystack)) return 'gemini'
  if (/gpt|openai|\bo1\b|\bo3\b|\bo4\b|codex/.test(haystack)) return 'gpt'
  return 'deepseek'
}

/** 测量 Hero 首页紧邻输入框上方的左侧工作区行占据宽度，避免像素伙伴与其重叠。 */
function measureHeroLeftReserve(chatEl, cardRect) {
  if (!chatEl || !cardRect || cardRect.width < 220) return 0
  if (chatEl.getAttribute('data-content-phase') !== 'hero') return 0
  const bar = chatEl.querySelector('[data-slot="conversation.composer.bar"]')
  const stack = bar?.parentElement
  if (!stack) return 0

  let rightMost = cardRect.left
  for (const child of Array.from(stack.children)) {
    if (child === bar) continue
    if (child.querySelector?.('[data-slot="conversation.hero.brand.mark"]')) continue
    const r = child.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0 || r.height > 72) continue
    const verticalGap = cardRect.top - r.bottom
    if (verticalGap < -16 || verticalGap > 56) continue
    const controls = child.querySelectorAll('button, [role="button"], a')
    if (!controls.length) continue
    for (const ctrl of controls) {
      const cr = ctrl.getBoundingClientRect()
      if (cr.width <= 0 || cr.height <= 0) continue
      if (cr.left - cardRect.left > cardRect.width * 0.62) continue
      if (cr.right > rightMost) rightMost = cr.right
    }
  }
  const raw = rightMost > cardRect.left ? Math.ceil(rightMost - cardRect.left + 16) : 0
  const maxAllowed = Math.max(0, Math.floor(cardRect.width - 230))
  return Math.max(0, Math.min(raw, maxAllowed))
}

/**
 * 挂载于 `conversation.hero.frame` 内的四宠物理舞台覆盖层：
 * - 无论首页是否已选择工作区，以及从首页过渡到活跃对话，舞台均持续存在并精准贴合 `[data-composer-card]` 上缘；
 * - 贴合输入框上缘且保留宿主布局，支持拖拽、投掷、叠塔、栖息地氛围光与全站联动。
 */
export function createComposerMascotOverlay(React) {
  const h = React.createElement

  class StageBoundary extends React.Component {
    state = { failed: false }

    static getDerivedStateFromError() {
      return { failed: true }
    }

    render() {
      return this.state.failed ? null : this.props.children
    }
  }

  function OverlayInner({ controller, t }) {
    const visible = React.useSyncExternalStore(controller.subscribe, () => controller.get().showPet)
    const position = React.useSyncExternalStore(controller.subscribe, () => controller.get().petPosition)
    const roster = React.useSyncExternalStore(controller.subscribe, () => controller.get().petRoster)
    const scheme = React.useSyncExternalStore(controller.subscribe, () => controller.getColorScheme())
    const accent = React.useSyncExternalStore(controller.subscribe, () => controller.get().accent)
    const resolvedPalette = React.useSyncExternalStore(controller.subscribe, () => controller.getResolvedPalette())

    const enabled = visible && position === 'composer'
    const [sessionInfo, setSessionInfo] = React.useState({ state: 'idle', camp: 'deepseek' })
    const overlayRef = React.useRef(null)
    const stageRef = React.useRef(null)
    const rigRef = React.useRef(null)
    const prevRunningRef = React.useRef(false)
    const initialRef = React.useRef({ roster, camp: 'deepseek' })
    initialRef.current.roster = roster

    const paletteTone = resolvedPalette === 'facet-charcoal' || resolvedPalette === 'facet-alabaster'
      ? 'warm'
      : 'default'

    const state = sessionInfo.state
    const camp = sessionInfo.camp
    const isRunning = state === 'thinking' || state === 'tool' || state === 'streaming' || state === 'waiting'
    const isError = state === 'error'
    const streamTier = state === 'thinking' ? 3 : state === 'tool' ? 2 : 1

    React.useEffect(() => {
      if (!enabled) return undefined
      const overlayEl = overlayRef.current
      const hostEl = stageRef.current
      if (!overlayEl || !hostEl || typeof mascotRig?.mountDualMascotStage !== 'function') return undefined

      const chatEl = overlayEl.closest('[data-conversation-region="chat"]')
      let disposed = false
      let syncRaf = 0
      let observedCard = null
      let observedScroller = null

      const getCard = () => chatEl?.querySelector('[data-composer-card]') || null

      const alignToCard = () => {
        syncRaf = 0
        if (disposed || !overlayEl.isConnected) return
        const card = getCard()
        const parent = overlayEl.offsetParent
        if (!card || !parent) {
          overlayEl.style.visibility = 'hidden'
          return
        }
        const cr = card.getBoundingClientRect()
        const pr = parent.getBoundingClientRect()
        if (cr.width < 120 || cr.height < 24) {
          overlayEl.style.visibility = 'hidden'
          return
        }
        overlayEl.style.visibility = 'visible'
        overlayEl.style.left = `${(cr.left - pr.left).toFixed(1)}px`
        overlayEl.style.top = `${(cr.top - pr.top).toFixed(1)}px`
        overlayEl.style.width = `${cr.width.toFixed(1)}px`

        const nextReserve = measureHeroLeftReserve(chatEl, cr)
        rigRef.current?.setState?.({ leftReserveWidth: nextReserve })
      }

      const scheduleAlign = () => {
        if (!disposed && !syncRaf) {
          syncRaf = window.requestAnimationFrame(alignToCard)
        }
      }

      // 先做一次几何对齐，让 dual-mascot-rig 初始化时就能读到真实舞台宽度与 leftReserveWidth。
      alignToCard()
      const initialCard = getCard()
      const initialReserve = initialCard ? measureHeroLeftReserve(chatEl, initialCard.getBoundingClientRect()) : 0
      const rig = mascotRig.mountDualMascotStage(hostEl, {
        mascot: initialRef.current.roster || 'quad',
        camp: initialRef.current.camp || 'deepseek',
        streaming: false,
        hasError: false,
        leftReserveWidth: initialReserve,
      })
      rigRef.current = rig
      scheduleAlign()

      let ro = null
      const bindCardObserver = () => {
        if (!ro) return
        const card = getCard()
        if (card && card !== observedCard) {
          if (observedCard) ro.unobserve(observedCard)
          observedCard = card
          ro.observe(card)
        }
      }
      if (typeof ResizeObserver === 'function') {
        ro = new ResizeObserver(scheduleAlign)
        if (chatEl) ro.observe(chatEl)
        const seat = chatEl?.querySelector('[data-composer-seat]')
        if (seat) ro.observe(seat)
        bindCardObserver()
      }

      const onScroll = () => scheduleAlign()
      const bindScroller = () => {
        const scroller = chatEl?.querySelector('[data-conversation-scroll]') || null
        if (scroller !== observedScroller) {
          observedScroller?.removeEventListener('scroll', onScroll)
          observedScroller = scroller
          observedScroller?.addEventListener('scroll', onScroll, { passive: true })
        }
      }
      bindScroller()

      let mo = null
      if (chatEl && typeof MutationObserver === 'function') {
        mo = new MutationObserver(() => {
          bindCardObserver()
          bindScroller()
          scheduleAlign()
        })
        mo.observe(chatEl, {
          attributes: true,
          attributeFilter: ['data-content-phase'],
          childList: true,
          subtree: true,
        })
      }

      const onInput = event => {
        const target = event.target
        if (!(target instanceof Element) || !target.closest('[data-composer-card]')) return
        const text = typeof target.value === 'string' ? target.value : (target.textContent || '')
        rigRef.current?.onUserType?.(text)
      }
      const onKeyDown = event => {
        if (event.key !== 'Enter' || event.shiftKey || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return
        const target = event.target
        if (!(target instanceof Element) || !target.closest('[data-composer-card]')) return
        const text = (typeof target.value === 'string' ? target.value : (target.textContent || '')).trim()
        if (!text) return
        if (text.startsWith('/')) {
          const cmd = text.slice(1).split(/\s+/)[0]
          rigRef.current?.notify?.('slash-cmd', { cmd })
        } else {
          rigRef.current?.notify?.('send')
        }
      }
      chatEl?.addEventListener('input', onInput, true)
      chatEl?.addEventListener('keydown', onKeyDown, true)
      window.addEventListener('resize', scheduleAlign, { passive: true })
      chatEl?.addEventListener('transitionend', scheduleAlign, true)

      const unsubs = [
        onFacetEvent('pet-session', payload => {
          if (!payload) return
          setSessionInfo(prev => (
            prev.state === payload.state && prev.camp === payload.camp
              ? prev
              : { state: payload.state || 'idle', camp: payload.camp || 'deepseek' }
          ))
        }),
        onFacetEvent('ripple', payload => {
          const r = rigRef.current
          if (!r || !hostEl.isConnected) return
          const clientX = Number(payload?.x)
          if (!Number.isFinite(clientX)) return
          const rect = hostEl.getBoundingClientRect()
          r.notify('ripple', { x: clientX - rect.left })
        }),
        onFacetEvent('composer-rim', payload => {
          rigRef.current?.setRimLight?.(payload || null)
        }),
        onFacetEvent('vial-opened', () => rigRef.current?.notify?.('vial-opened')),
        onFacetEvent('vial-high', () => rigRef.current?.notify?.('vial-high')),
        onFacetEvent('effort-tier', payload => rigRef.current?.notify?.('effort-tier', payload)),
        onFacetEvent('model-shift', () => rigRef.current?.notify?.('model-shift')),
      ]

      return () => {
        disposed = true
        if (syncRaf) window.cancelAnimationFrame(syncRaf)
        ro?.disconnect()
        mo?.disconnect()
        observedScroller?.removeEventListener('scroll', onScroll)
        chatEl?.removeEventListener('input', onInput, true)
        chatEl?.removeEventListener('keydown', onKeyDown, true)
        chatEl?.removeEventListener('transitionend', scheduleAlign, true)
        window.removeEventListener('resize', scheduleAlign)
        unsubs.forEach(off => off())
        rigRef.current = null
        rig?.dispose?.()
      }
    }, [enabled])

    React.useEffect(() => {
      const rig = rigRef.current
      if (!rig) return
      rig.setState({
        mascot: roster || 'quad',
        camp: camp || 'deepseek',
        streaming: isRunning,
        streamTier,
        hasError: isError,
      })
      if (prevRunningRef.current && !isRunning) {
        rig.notify('streamDone', { error: isError })
      }
      prevRunningRef.current = isRunning
    }, [roster, camp, isRunning, streamTier, isError])

    React.useEffect(() => {
      rigRef.current?.refreshTheme?.()
    }, [scheme, accent, paletteTone])

    if (!enabled) return null

    return h(
      React.Fragment,
      null,
      h('style', { 'data-facet-pet-stage': '1' }, STAGE_CSS),
      h(
        'div',
        {
          ref: overlayRef,
          className: 'facet-pet-overlay',
          'data-facet-pet-overlay': '1',
          'data-state': state,
        },
        h('div', {
          ref: stageRef,
          className: 'facet-mascot-stage ag-cs-dual-stage',
          'data-facet-scheme': scheme,
          'data-facet-accent': accent,
          'data-facet-palette': paletteTone,
          'aria-label': t('pet.label'),
        }),
      ),
    )
  }

  return function ComposerMascotOverlay({ controller, t }) {
    return h(StageBoundary, null, h(OverlayInner, { controller, t }))
  }
}

/**
 * 零 DOM 会话状态桥接器：挂入 `conversation.input.dock`，将真实 `useSession` / `useChat` /
 * `modelDirectories` 阵营状态转发给持久的 `ComposerMascotOverlay` 四宠舞台。
 */
export function createPetSessionBridge(React) {
  const h = React.createElement

  class BridgeBoundary extends React.Component {
    state = { failed: false }

    static getDerivedStateFromError() {
      return { failed: true }
    }

    render() {
      return this.state.failed ? null : this.props.children
    }
  }

  function BridgeInner({ useSession, useChat, ctx, sessionId }) {
    const sessionState = useSession(selectSessionState) ?? 'idle'
    const liveState = useChat(sessionState === 'running' ? selectLiveState : selectNoLiveState)
    const state = sessionState === 'running' ? (liveState ?? 'waiting') : sessionState
    const [camp, setCamp] = React.useState('deepseek')

    React.useEffect(() => {
      const service = ctx?.get?.('modelDirectories')
      if (!service || sessionId === undefined) {
        setCamp('deepseek')
        return undefined
      }
      let directory
      try {
        directory = service.directoryFor(sessionId)
      } catch {
        setCamp('deepseek')
        return undefined
      }
      const read = () => {
        try {
          setCamp(inferCampFromSnapshot(directory.store.getSnapshot()))
        } catch {
          setCamp('deepseek')
        }
      }
      read()
      const unsub = directory.store.subscribe(read)
      return () => {
        if (typeof unsub === 'function') unsub()
      }
    }, [ctx, sessionId])

    React.useEffect(() => {
      emitFacetEvent('pet-session', { state, camp })
    }, [state, camp])

    React.useEffect(() => () => {
      emitFacetEvent('pet-session', { state: 'idle', camp: 'deepseek' })
    }, [])

    return null
  }

  return function PetSessionBridge({ controller, ctx, sessionId, useSession, useChat }) {
    const visible = React.useSyncExternalStore(controller.subscribe, () => controller.get().showPet)
    const position = React.useSyncExternalStore(controller.subscribe, () => controller.get().petPosition)
    if (!visible || position !== 'composer' || typeof useSession !== 'function') return null
    const hasChat = typeof useChat === 'function'
    return h(
      BridgeBoundary,
      { key: `${sessionId ?? ''}:${hasChat}` },
      h(BridgeInner, { useSession, useChat: hasChat ? useChat : selectNoLiveState, ctx, sessionId }),
    )
  }
}

/** 底栏精简像素精灵按钮（`petPosition === 'dock'` 时挂入 `conversation.composer.dock`）。 */
export function createPet(React) {
  const h = React.createElement

  function pixels(color, runs) {
    return runs.map(([x, y, width, height]) => h('rect', {
      key: `${x},${y}`, x, y, width, height, fill: `var(--facet-pet-${color})`,
    }))
  }

  function DockSprite({ state, label }) {
    const [pat, setPat] = React.useState(0)
    return h(
      React.Fragment,
      null,
      h('style', { 'data-facet-pet': '1' }, DOCK_PET_CSS),
      h(
        'button',
        {
          className: 'facet-pet',
          type: 'button',
          title: label,
          'aria-label': label,
          'data-state': state,
          'data-placement': 'dock',
          'data-petting': pat ? '' : undefined,
          onClick: () => setPat(count => count + 1),
        },
        h('svg', { width: 24, height: 24, viewBox: '0 0 24 24', shapeRendering: 'crispEdges', 'aria-hidden': true },
          h('g', {
            key: pat,
            className: 'facet-pet-motion',
            onAnimationEnd: event => {
              if (event.target === event.currentTarget) setPat(0)
            },
          },
          h('g', { className: 'facet-pet-crystal' },
            CRYSTAL.map(([color, runs]) => h('g', { key: color }, pixels(color, runs))),
            h('g', { className: 'facet-pet-glint' }, pixels('rim', [[7, 7, 1, 2], [6, 8, 3, 1]])),
            pixels('ink', CLOSED_EYES),
            h('g', { className: 'facet-pet-eyes' }, pixels('ink', OPEN_EYES), pixels('rim', [[7, 11, 1, 1], [14, 11, 1, 1]])),
            h('g', { className: 'facet-pet-smile' }, pixels('ink', [[10, 14, 1, 1], [11, 15, 2, 1], [13, 14, 1, 1]])),
            h('g', { className: 'facet-pet-worry' }, pixels('ink', [[11, 15, 2, 1]])),
          )),
          h('g', { className: 'facet-pet-bubble' },
            pixels('accent', [[18, 3, 2, 2], [21, 1, 2, 2]]),
            pixels('rim', [[21, 1, 1, 1]]),
          ),
          h('rect', {
            className: 'facet-pet-warning',
            x: 20, y: 3, width: 2, height: 2,
            fill: 'var(--dsw-alias-state-error-primary, #df616b)',
          }),
        ),
      ),
    )
  }

  class PetBoundary extends React.Component {
    state = { failed: false }

    static getDerivedStateFromError() {
      return { failed: true }
    }

    render() {
      return this.state.failed
        ? h(DockSprite, { state: 'idle', label: this.props.label })
        : this.props.children
    }
  }

  function SessionDockPet({ useSession, useChat, label }) {
    const sessionState = useSession(selectSessionState) ?? 'idle'
    const liveState = useChat(sessionState === 'running' ? selectLiveState : selectNoLiveState)
    const state = sessionState === 'running' ? (liveState ?? 'waiting') : sessionState
    return h(DockSprite, { state, label })
  }

  return function Pet({ controller, sessionId, useSession, useChat, t }) {
    const visible = React.useSyncExternalStore(controller.subscribe, () => controller.get().showPet)
    const position = React.useSyncExternalStore(controller.subscribe, () => controller.get().petPosition)
    if (!visible || position !== 'dock') return null
    const label = t('pet.label')
    if (typeof useSession !== 'function') return h(DockSprite, { state: 'idle', label })
    const hasChat = typeof useChat === 'function'
    return h(
      PetBoundary,
      { key: `${sessionId ?? ''}:${hasChat}:dock`, label },
      h(SessionDockPet, { useSession, useChat: hasChat ? useChat : selectNoLiveState, label }),
    )
  }
}
