import mascotRig from './vendor/dual-mascot-rig.cjs'
import { emitFacetEvent, onFacetEvent } from './bus.js'

const STAGE_CSS = `
.facet-pet-overlay {
  position: absolute;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  z-index: 22;
  visibility: hidden;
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
  pointer-events: none;
  user-select: none;
  overflow: visible;
}
/* Keep sprite effects and hit areas out of the queue, including during a drag. */
.facet-pet-overlay[data-facet-above-queue] {
  clip-path: inset(-100vh -100vw 0);
}
.facet-pet-overlay[data-facet-above-queue] .facet-mascot-stage {
  bottom: 6px;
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
  corner-shape: round;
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
    if (Array.isArray(blocks)) {
      if (blocks.some(block => block?.kind === 'text')) return 'streaming'
      if (blocks.some(block => block?.kind === 'tool-call')) return 'tool'
      if (blocks.some(block => block?.kind === 'reasoning')) return 'thinking'
    }
    // DSH 0.3+ renders running tool executions as standalone tool-call nodes after assistant-step settles.
    if (nodes.some(node => node?.kind === 'tool-call' && node.data?.root && !('kind' in node.data.root))) {
      return 'tool'
    }
    if (Array.isArray(chat?.legacy?.runningCalls) && chat.legacy.runningCalls.length > 0) {
      return 'tool'
    }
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

/** 测量 Hero 首页紧邻输入框上方的工作区行左侧占据宽度与右侧选项（如 conversation.hero.options），避免像素伙伴重叠。 */
function measureHeroWorkspaceRow(chatEl, cardRect) {
  if (!chatEl || !cardRect || cardRect.width < 220) return { leftReserve: 0, rightOptionsTop: null }
  if (chatEl.getAttribute('data-content-phase') !== 'hero') return { leftReserve: 0, rightOptionsTop: null }
  const bar = chatEl.querySelector('[data-slot="conversation.composer.bar"]')
  const stack = bar?.parentElement
  if (!stack) return { leftReserve: 0, rightOptionsTop: null }

  let rightMost = cardRect.left
  let rightOptionsTop = null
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
      if (cr.left - cardRect.left > cardRect.width * 0.62) {
        rightOptionsTop = rightOptionsTop === null ? r.top : Math.min(rightOptionsTop, r.top)
        continue
      }
      if (cr.right > rightMost) rightMost = cr.right
    }
  }
  const raw = rightMost > cardRect.left ? Math.ceil(rightMost - cardRect.left + 16) : 0
  const maxAllowed = Math.max(0, Math.floor(cardRect.width - 230))
  return { leftReserve: Math.max(0, Math.min(raw, maxAllowed)), rightOptionsTop }
}

/**
 * 挂载于 `conversation.hero.frame` 内的四宠物理舞台覆盖层：
 * - 无论首页是否已选择工作区，以及从首页过渡到活跃对话，舞台均持续存在并精准贴合 `[data-composer-card]` 上缘；
 * - 有排队消息时，舞台改栖在排队面板及待办面板上方，保留宿主布局和舞台状态。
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
    const enabled = React.useSyncExternalStore(controller.subscribe, () => controller.get().showPet)
    const roster = React.useSyncExternalStore(controller.subscribe, () => controller.get().petRoster)
    const scheme = React.useSyncExternalStore(controller.subscribe, () => controller.getColorScheme())
    const accent = React.useSyncExternalStore(controller.subscribe, () => controller.get().accent)
    const resolvedPalette = React.useSyncExternalStore(controller.subscribe, () => controller.getResolvedPalette())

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
      // DSH 0.3+ 可在侧栏/分屏中复用 conversation.content（variant="embedded"）；像素伙伴仅挂载在主对话区。
      if (chatEl?.getAttribute('data-conversation-variant') === 'embedded') return undefined
      let disposed = false
      let syncRaf = 0
      let observedScroller = null
      let observedLayout = []

      const observeLayout = (...elements) => {
        if (!ro) return
        const nextLayout = elements.filter(Boolean)
        for (const element of observedLayout) {
          if (!nextLayout.includes(element)) ro.unobserve(element)
        }
        for (const element of nextLayout) {
          if (!observedLayout.includes(element)) ro.observe(element)
        }
        observedLayout = nextLayout
      }

      const alignToCard = () => {
        syncRaf = 0
        if (disposed || !overlayEl.isConnected) return 0
        const card = chatEl?.querySelector('[data-composer-card]')
        const seat = card?.closest('[data-composer-seat]')
        const queue = seat?.querySelector('[data-queue-dock]')
        const todo = queue && seat.querySelector('[data-testid="todo-panel"]')
        observeLayout(seat, card, queue, todo)

        const parent = overlayEl.offsetParent
        if (!card || !parent) {
          overlayEl.style.visibility = 'hidden'
          return 0
        }
        const cr = card.getBoundingClientRect()
        if (cr.width < 120 || cr.height < 24) {
          overlayEl.style.visibility = 'hidden'
          return 0
        }
        const pr = parent.getBoundingClientRect()
        const qr = queue?.getBoundingClientRect()
        const aboveQueue = !!qr && qr.width > 0 && qr.height > 0
        const heroRow = measureHeroWorkspaceRow(chatEl, cr)
        const aboveRightOptions = heroRow.rightOptionsTop !== null
        const lifted = aboveQueue || aboveRightOptions
        let anchorTop = cr.top
        if (aboveQueue) {
          anchorTop = Math.min(anchorTop, qr.top)
          const tr = todo?.getBoundingClientRect()
          if (tr && tr.width > 0 && tr.height > 0) anchorTop = Math.min(anchorTop, tr.top)
        }
        if (aboveRightOptions) {
          anchorTop = Math.min(anchorTop, heroRow.rightOptionsTop)
        }
        const nextReserve = aboveRightOptions ? 0 : heroRow.leftReserve

        overlayEl.style.visibility = 'visible'
        overlayEl.style.left = `${(cr.left - pr.left).toFixed(1)}px`
        overlayEl.style.top = `${(anchorTop - pr.top).toFixed(1)}px`
        overlayEl.style.width = `${cr.width.toFixed(1)}px`
        overlayEl.toggleAttribute('data-facet-above-queue', lifted)

        rigRef.current?.setState?.({ leftReserveWidth: nextReserve })
        return nextReserve
      }

      const scheduleAlign = () => {
        if (!disposed && !syncRaf) {
          syncRaf = window.requestAnimationFrame(alignToCard)
        }
      }

      const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(scheduleAlign) : null
      if (chatEl) ro?.observe(chatEl)

      // 先做一次几何对齐，让 dual-mascot-rig 初始化时就能读到真实舞台宽度与 leftReserveWidth。
      const initialReserve = alignToCard()
      const rig = mascotRig.mountDualMascotStage(hostEl, {
        mascot: initialRef.current.roster || 'quad',
        camp: initialRef.current.camp || 'deepseek',
        streaming: false,
        hasError: false,
        leftReserveWidth: initialReserve,
      })
      rigRef.current = rig
      scheduleAlign()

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

      const matchesSession = payload => {
        const incoming = payload?.sessionId
        if (incoming === undefined || incoming === null || incoming === '') return true
        const current = chatEl?.getAttribute('data-conversation-session')
        return !current || incoming === current
      }

      const unsubs = [
        onFacetEvent('pet-session', payload => {
          if (!payload || !matchesSession(payload)) return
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
        onFacetEvent('effort-tier', payload => {
          if (!matchesSession(payload)) return
          rigRef.current?.notify?.('effort-tier', payload)
        }),
        onFacetEvent('model-shift', payload => {
          if (!matchesSession(payload)) return
          rigRef.current?.notify?.('model-shift')
        }),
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
      emitFacetEvent('pet-session', { sessionId, state, camp })
    }, [sessionId, state, camp])

    React.useEffect(() => () => {
      emitFacetEvent('pet-session', { sessionId, state: 'idle', camp: 'deepseek' })
    }, [sessionId])

    return null
  }

  return function PetSessionBridge({ controller, ctx, sessionId, useSession, useChat }) {
    const visible = React.useSyncExternalStore(controller.subscribe, () => controller.get().showPet)
    if (!visible || typeof useSession !== 'function') return null
    const hasChat = typeof useChat === 'function'
    return h(
      BridgeBoundary,
      { key: `${sessionId ?? ''}:${hasChat}` },
      h(BridgeInner, { useSession, useChat: hasChat ? useChat : selectNoLiveState, ctx, sessionId }),
    )
  }
}
