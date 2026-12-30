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
/* 窄窗或开启右侧边栏时，会话面板切换为浮层（z-index: 9）；让出层叠高度以免像素伙伴遮挡或抢占面板底部行点击。 */
[data-conversation-region="chat"]:has([data-session-panel="overlay"]) .facet-pet-overlay {
  z-index: 8;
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
.facet-mascot-stage[data-pet-size="sm"] .ag-v2-mascot-canvas {
  transform: scale(0.84);
  transform-origin: 50% 92%;
}
.facet-mascot-stage[data-pet-size="sm"] .ag-v2-mascot-actor::after {
  transform: translateX(-50%) scale(0.84);
}
.facet-mascot-stage[data-pet-size="sm"] .ag-v2-mini-pile {
  transform: scale(0.84);
  transform-origin: left bottom;
}
.facet-mascot-stage .facet-pet-flake {
  position: absolute;
  bottom: 0;
  width: 3px;
  height: 3px;
  border-radius: 1px;
  background: rgba(235, 245, 255, 0.92);
  box-shadow: 0 0 4px rgba(190, 220, 255, 0.55);
  pointer-events: none;
  z-index: 25;
}
.facet-mascot-stage[data-facet-scheme="light"] .facet-pet-flake {
  background: rgba(120, 170, 240, 0.88);
  box-shadow: 0 0 4px rgba(100, 150, 230, 0.35);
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
    // DSH 0.4+ removed ChatSnapshot.legacy; retain optional fallback for 0.2.x–0.3.x hosts.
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

const HERO_ROW_CONTROLS_SELECTOR = 'button, [role="button"], a, label, input:not([type="hidden"]), select, [role="checkbox"], [role="switch"]'
const SELF_MUTATION_SELECTOR = '.facet-pet-overlay, .facet-rim-frame, .facet-hero-bg, .facet-heatmap-dock'
// Each main actor box is 96px wide with a ~44px body centered inside (+26px transparent margin per side).
const ACTOR_EDGE_PAD = 28

/** 穿透 display:contents 插槽包裹层，收集实际有布局盒体的可见元素。 */
function collectVisibleBoxes(root, out = [], depth = 0) {
  if (!root || depth > 5) return out
  for (const child of Array.from(root.children)) {
    if (!(child instanceof Element)) continue
    const r = child.getBoundingClientRect()
    if (r.width > 0 && r.height > 0) {
      out.push({ el: child, rect: r })
      continue
    }
    if (child.childElementCount > 0) {
      const style = window.getComputedStyle(child)
      if (style.display === 'contents' || child.hasAttribute('data-slot') || child.hasAttribute('data-slot-item')) {
        collectVisibleBoxes(child, out, depth + 1)
      }
    }
  }
  return out
}

/**
 * 测量紧邻 `[data-composer-card]` 上方的全部 Dock / 提示面板（排队消息、待办面板、目标栏、
 * 工作树进度卡、Timeline TaskDock、InputBar notice 及任意第三方 `conversation.input.dock` 面板）。
 */
function measureAboveCardDocks(seat, card, cardRect) {
  if (!seat || !card || !cardRect) return { top: null, elements: [] }
  const seen = new Set()
  const boxes = []
  const addBox = (el, rect) => {
    if (!el || seen.has(el) || !rect || rect.width <= 0 || rect.height <= 0) return
    if (rect.bottom > cardRect.top + 12) return
    if (el.closest(SELF_MUTATION_SELECTOR)) return
    seen.add(el)
    boxes.push({ el, rect })
  }

  // 1. DSH 0.3+ 官方 conversation.input.dock 槽位（覆盖 QueueDock / TodoPanel / GoalBar / WorktreeProgress / TaskDock 等）。
  for (const slotHost of Array.from(seat.querySelectorAll('[data-slot="conversation.input.dock"]'))) {
    for (const item of collectVisibleBoxes(slotHost)) {
      addBox(item.el, item.rect)
    }
  }

  // 2. InputBar 内位于 [data-composer-card] 之前的同级提示条（如 .notice[role="status"]）。
  const cardParent = card.parentElement
  if (cardParent) {
    for (const sibling of Array.from(cardParent.children)) {
      if (sibling === card) break
      if (!(sibling instanceof Element)) continue
      const r = sibling.getBoundingClientRect()
      addBox(sibling, r)
    }
  }

  // 3. 兼容旧版未包裹 data-slot="conversation.input.dock" 的宿主。
  for (const fallback of Array.from(seat.querySelectorAll('[data-queue-dock], [data-testid="todo-panel"]'))) {
    addBox(fallback, fallback.getBoundingClientRect())
  }

  let top = null
  const elements = []
  for (const { el, rect } of boxes) {
    top = top === null ? rect.top : Math.min(top, rect.top)
    elements.push(el)
  }
  return { top, elements }
}

/**
 * 测量 Hero 首页紧邻输入框（或上方 Dock）的工作区行左右控件占据范围：
 * - 优先直接识别 DSH 0.3+ `[data-slot="conversation.hero.options"]`（如新建工作树、分支按钮、远程执行主机等）；
 * - 同步覆盖 checkbox / label / switch / button 等全部可交互控件，避免透明点击区或视觉重叠。
 */
function measureHeroWorkspaceRow(chatEl, cardRect, baseTop) {
  const empty = { rowEl: null, rowTop: null, leftReserve: 0, rightReserve: 0, hasRightOptions: false }
  if (!chatEl || !cardRect || cardRect.width < 220) return empty
  if (chatEl.getAttribute('data-content-phase') !== 'hero') return empty
  const bar = chatEl.querySelector('[data-slot="conversation.composer.bar"]')
  const stack = bar?.parentElement
  if (!stack) return empty

  let rowEl = null
  let rowRect = null
  for (const child of Array.from(stack.children)) {
    if (child === bar) continue
    if (child.getAttribute?.('data-slot') === 'conversation.input.dock') continue
    if (child.querySelector?.('[data-slot="conversation.hero.brand.mark"]')) continue
    const r = child.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0 || r.height > 96) continue
    const verticalGap = baseTop - r.bottom
    if (verticalGap < -16 || verticalGap > 56) continue
    rowEl = child
    rowRect = r
    break
  }
  if (!rowEl || !rowRect) return empty

  const inRowBand = rect => rect.width > 0 && rect.height > 0 && rect.top >= rowRect.top - 10 && rect.bottom <= rowRect.bottom + 10
  let leftRightMost = cardRect.left
  let rightLeftMost = null
  let rightOptionsTop = null

  // 1. 直接读取右侧官方插槽 conversation.hero.options（兼容 checkbox/label/button/自定义组件）。
  const optionsSlot = rowEl.querySelector('[data-slot="conversation.hero.options"]')
  if (optionsSlot) {
    for (const { rect } of collectVisibleBoxes(optionsSlot)) {
      if (!inRowBand(rect)) continue
      rightLeftMost = rightLeftMost === null ? rect.left : Math.min(rightLeftMost, rect.left)
      rightOptionsTop = rightOptionsTop === null ? rect.top : Math.min(rightOptionsTop, rect.top)
    }
  }

  // 1b. 显式识别左侧官方插槽 conversation.hero.agentPreset（DSH 0.4+ 默认挂载于工作区按钮右侧），
  //     避免长工作区名称把预设芯片推过卡片 62% 位置时被启发式规则误判为右侧控件。
  const agentPresetSlot = rowEl.querySelector('[data-slot="conversation.hero.agentPreset"]')
  if (agentPresetSlot) {
    for (const { rect } of collectVisibleBoxes(agentPresetSlot)) {
      if (!inRowBand(rect)) continue
      if (rect.right > leftRightMost) leftRightMost = rect.right
    }
  }

  // 2. 扫描行内其余交互控件（左侧工作区/模式选择，以及旧版宿主可能不在 hero.options 内的右侧控件）。
  for (const ctrl of Array.from(rowEl.querySelectorAll(HERO_ROW_CONTROLS_SELECTOR))) {
    if (optionsSlot && optionsSlot.contains(ctrl)) continue
    if (agentPresetSlot && agentPresetSlot.contains(ctrl)) continue
    const cr = ctrl.getBoundingClientRect()
    if (!inRowBand(cr)) continue
    if (cr.left - cardRect.left > cardRect.width * 0.62) {
      rightLeftMost = rightLeftMost === null ? cr.left : Math.min(rightLeftMost, cr.left)
      rightOptionsTop = rightOptionsTop === null ? cr.top : Math.min(rightOptionsTop, cr.top)
      continue
    }
    if (cr.right > leftRightMost) leftRightMost = cr.right
  }

  const leftReserve = leftRightMost > cardRect.left
    ? Math.max(0, Math.ceil(leftRightMost - cardRect.left + ACTOR_EDGE_PAD))
    : 0
  const rightReserve = rightLeftMost !== null && rightLeftMost < cardRect.right
    ? Math.max(0, Math.ceil(cardRect.right - rightLeftMost + ACTOR_EDGE_PAD))
    : 0

  return {
    rowEl,
    rowTop: rightOptionsTop !== null ? Math.min(rowRect.top, rightOptionsTop) : rowRect.top,
    leftReserve,
    rightReserve,
    hasRightOptions: rightLeftMost !== null,
  }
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
    const squadKey = React.useSyncExternalStore(controller.subscribe, () => (controller.get().petSquad || []).join(','))
    const minisEnabled = React.useSyncExternalStore(controller.subscribe, () => Boolean(controller.get().petMinis))
    const snowEnabled = React.useSyncExternalStore(controller.subscribe, () => Boolean(controller.get().petSnow))
    const petSize = React.useSyncExternalStore(controller.subscribe, () => controller.get().petSize || 'md')
    const sleepOnIdle = React.useSyncExternalStore(controller.subscribe, () => controller.get().petSleepOnIdle !== false)
    const petHabitat = React.useSyncExternalStore(controller.subscribe, () => controller.get().petHabitat || 'auto')
    const winterKey = React.useSyncExternalStore(controller.subscribe, () => {
      const p = controller.get()
      if (!p.petWinterEnabled) return '0000'
      const wp = p.petWinterPets || {}
      return `${wp.whale ? 1 : 0}${wp.clawd ? 1 : 0}${wp.dragon ? 1 : 0}${wp.cat ? 1 : 0}`
    })
    const scheme = React.useSyncExternalStore(controller.subscribe, () => controller.getColorScheme())
    const accent = React.useSyncExternalStore(controller.subscribe, () => controller.get().accent)
    const resolvedPalette = React.useSyncExternalStore(controller.subscribe, () => controller.getResolvedPalette())

    const squadOrder = React.useMemo(
      () => (squadKey ? squadKey.split(',').filter(Boolean) : ['whale', 'clawd', 'dragon', 'cat']),
      [squadKey],
    )
    const winterMap = React.useMemo(() => ({
      whale: winterKey[0] === '1',
      clawd: winterKey[1] === '1',
      dragon: winterKey[2] === '1',
      cat: winterKey[3] === '1',
    }), [winterKey])

    const [sessionInfo, setSessionInfo] = React.useState({ state: 'idle', camp: 'deepseek' })
    const overlayRef = React.useRef(null)
    const stageRef = React.useRef(null)
    const rigRef = React.useRef(null)
    const alignRef = React.useRef(null)
    const prevRunningRef = React.useRef(false)
    const initialRef = React.useRef({ squadOrder, minisEnabled, snowEnabled, sleepOnIdle, petHabitat, winterMap, camp: 'deepseek' })
    initialRef.current.squadOrder = squadOrder
    initialRef.current.minisEnabled = minisEnabled
    initialRef.current.snowEnabled = snowEnabled
    initialRef.current.sleepOnIdle = sleepOnIdle
    initialRef.current.petHabitat = petHabitat
    initialRef.current.winterMap = winterMap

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
        if (disposed || !overlayEl.isConnected) return { leftReserve: 0, rightReserve: 0 }
        const card = chatEl?.querySelector('[data-composer-card]')
        const seat = card?.closest('[data-composer-seat]')

        const parent = overlayEl.offsetParent
        const settling = chatEl?.getAttribute('data-content-phase') === 'settling'
        const cardHidden = !card || window.getComputedStyle(card).visibility === 'hidden'
        if (!card || !parent || settling || cardHidden) {
          observeLayout(seat, card)
          overlayEl.style.visibility = 'hidden'
          return { leftReserve: 0, rightReserve: 0 }
        }
        const cr = card.getBoundingClientRect()
        if (cr.width < 120 || cr.height < 24) {
          observeLayout(seat, card)
          overlayEl.style.visibility = 'hidden'
          return { leftReserve: 0, rightReserve: 0 }
        }
        const pr = parent.getBoundingClientRect()
        const dockInfo = measureAboveCardDocks(seat, card, cr)
        const aboveDock = dockInfo.top !== null
        const baseTop = aboveDock ? Math.min(cr.top, dockInfo.top) : cr.top
        const heroRow = measureHeroWorkspaceRow(chatEl, cr, baseTop)
        observeLayout(seat, card, heroRow.rowEl, ...dockInfo.elements)

        const squadCount = initialRef.current.squadOrder?.length || 4
        const minFreeSpan = squadCount <= 1 ? 120 : squadCount === 2 ? 176 : squadCount === 3 ? 216 : 248
        const freeSpan = cr.width - heroRow.leftReserve - heroRow.rightReserve
        let anchorTop = baseTop
        let lifted = aboveDock
        let leftReserve = 0
        let rightReserve = 0

        if (heroRow.rowEl) {
          if (aboveDock && heroRow.rowTop !== null && baseTop - heroRow.rowTop < 64 && freeSpan < minFreeSpan) {
            anchorTop = Math.min(anchorTop, heroRow.rowTop)
            lifted = true
          } else if (heroRow.hasRightOptions && freeSpan < minFreeSpan) {
            anchorTop = Math.min(anchorTop, heroRow.rowTop)
            lifted = true
          } else if (!heroRow.hasRightOptions && heroRow.leftReserve > 0 && cr.width - heroRow.leftReserve < minFreeSpan) {
            anchorTop = Math.min(anchorTop, heroRow.rowTop)
            lifted = true
          } else {
            leftReserve = heroRow.leftReserve
            rightReserve = heroRow.rightReserve
          }
        }

        overlayEl.style.visibility = 'visible'
        overlayEl.style.left = `${(cr.left - pr.left).toFixed(1)}px`
        overlayEl.style.top = `${(anchorTop - pr.top).toFixed(1)}px`
        overlayEl.style.width = `${cr.width.toFixed(1)}px`
        overlayEl.toggleAttribute('data-facet-above-queue', lifted)

        rigRef.current?.setState?.({ leftReserveWidth: leftReserve, rightReserveWidth: rightReserve })
        return { leftReserve, rightReserve }
      }

      const scheduleAlign = () => {
        if (!disposed && !syncRaf) {
          syncRaf = window.requestAnimationFrame(alignToCard)
        }
      }
      alignRef.current = scheduleAlign

      const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(scheduleAlign) : null
      if (chatEl) ro?.observe(chatEl)

      // 先做一次几何对齐，让 dual-mascot-rig 初始化时就能读到真实舞台宽度与左右避让宽度。
      const initialLayout = alignToCard()
      const rig = mascotRig.mountDualMascotStage(hostEl, {
        squadOrder: initialRef.current.squadOrder,
        miniPileEnabled: initialRef.current.minisEnabled,
        winter: initialRef.current.winterMap,
        sleepOnIdle: initialRef.current.sleepOnIdle,
        camp: initialRef.current.camp || 'deepseek',
        streaming: false,
        hasError: false,
        leftReserveWidth: initialLayout.leftReserve,
        rightReserveWidth: initialLayout.rightReserve,
      })
      if (initialRef.current.petHabitat && initialRef.current.petHabitat !== 'auto') {
        rig?.setHabitatPreview?.(initialRef.current.petHabitat)
      }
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
        mo = new MutationObserver(records => {
          const relevant = records.some(rec => {
            const target = rec.target instanceof Element ? rec.target : rec.target?.parentElement
            return !target || !target.closest(SELF_MUTATION_SELECTOR)
          })
          if (!relevant) return
          bindScroller()
          scheduleAlign()
        })
        mo.observe(chatEl, {
          attributes: true,
          attributeFilter: ['data-content-phase', 'hidden', 'style'],
          childList: true,
          subtree: true,
        })
      }

      let lastSnowAt = 0
      const spawnTypingSnow = () => {
        if (!initialRef.current.snowEnabled || !hostEl.isConnected) return
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return
        const now = performance.now()
        if (now - lastSnowAt < 56) return
        lastSnowAt = now
        if (hostEl.querySelectorAll('.facet-pet-flake').length >= 26) return
        const stageRect = hostEl.getBoundingClientRect()
        if (stageRect.width < 40) return
        let x = null
        try {
          const sel = window.getSelection()
          if (sel && sel.rangeCount > 0) {
            const r = sel.getRangeAt(0).getBoundingClientRect()
            if (r && r.left > 0) x = r.left - stageRect.left
          }
        } catch {
          /* textarea 下走桌宠区域兜底 */
        }
        const right = stageRect.width - 12
        if (x === null || x < 8 || x > right) {
          // 无有效选区坐标时落在右侧活跃桌宠栖息区上方
          x = Math.max(16, right - 24 - Math.random() * Math.min(220, stageRect.width * 0.45))
        }
        for (let i = 0; i < 3; i++) {
          const dot = document.createElement('i')
          dot.className = 'facet-pet-flake'
          dot.setAttribute('aria-hidden', 'true')
          const startX = Math.max(10, Math.min(right, x + (Math.random() * 36 - 18)))
          const drift = Math.round(Math.random() * 32 - 16)
          dot.style.left = `${startX.toFixed(1)}px`
          hostEl.appendChild(dot)
          if (typeof dot.animate === 'function') {
            const anim = dot.animate([
              { transform: 'translate(0px, -46px)', opacity: 0 },
              { opacity: 0.95, offset: 0.28 },
              { transform: `translate(${drift}px, 2px)`, opacity: 0 },
            ], {
              duration: 480 + Math.random() * 440,
              easing: 'ease-in',
            })
            anim.oncancel = anim.onfinish = () => dot.remove()
          } else {
            dot.remove()
          }
        }
      }

      let pendingInputRaf = 0
      let lastInputHandledAt = 0
      const handleComposerTyping = target => {
        if (disposed || !target?.isConnected) return
        const editor = target.closest('[data-composer-input]') || target
        const text = typeof editor.value === 'string' ? editor.value : (editor.textContent || '')
        rigRef.current?.onUserType?.(text)
        spawnTypingSnow()
      }
      const onInput = event => {
        if (event.isComposing) return
        const target = event.target
        if (!(target instanceof Element) || !target.closest('[data-composer-card]')) return
        if (event.type === 'beforeinput') {
          const inputType = typeof event.inputType === 'string' ? event.inputType : ''
          if (inputType === 'insertCompositionText' || inputType === 'insertFromComposition') return
          if (inputType && !/^(insert|delete|history)/i.test(inputType)) return
          // DSH 0.4+ 的 Lexical 编辑器会 preventDefault() 拦截 beforeinput 并自行更新 DOM，
          // 导致普通键入不再触发 input 事件；延至下一帧读取提交后的文本与选区坐标。
          lastInputHandledAt = performance.now()
          if (pendingInputRaf) window.cancelAnimationFrame(pendingInputRaf)
          pendingInputRaf = window.requestAnimationFrame(() => {
            pendingInputRaf = 0
            handleComposerTyping(target)
          })
          return
        }
        if (event.type === 'input' && performance.now() - lastInputHandledAt < 32) return
        lastInputHandledAt = performance.now()
        handleComposerTyping(target)
      }
      const onKeyDown = event => {
        if (event.key !== 'Enter' || event.shiftKey || event.altKey || event.isComposing || event.keyCode === 229) return
        if (event.metaKey && event.ctrlKey) return
        const target = event.target
        if (!(target instanceof Element) || !target.closest('[data-composer-card]')) return
        const editor = target.closest('[data-composer-input]') || target
        const text = (typeof editor.value === 'string' ? editor.value : (editor.textContent || '')).trim()
        if (!text) return
        if (text.startsWith('/')) {
          const cmd = text.slice(1).split(/\s+/)[0]
          rigRef.current?.notify?.('slash-cmd', { cmd })
        } else {
          rigRef.current?.notify?.('send')
        }
      }
      chatEl?.addEventListener('beforeinput', onInput, true)
      chatEl?.addEventListener('input', onInput, true)
      chatEl?.addEventListener('compositionend', onInput, true)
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
        if (pendingInputRaf) window.cancelAnimationFrame(pendingInputRaf)
        ro?.disconnect()
        mo?.disconnect()
        observedScroller?.removeEventListener('scroll', onScroll)
        chatEl?.removeEventListener('beforeinput', onInput, true)
        chatEl?.removeEventListener('input', onInput, true)
        chatEl?.removeEventListener('compositionend', onInput, true)
        chatEl?.removeEventListener('keydown', onKeyDown, true)
        chatEl?.removeEventListener('transitionend', scheduleAlign, true)
        window.removeEventListener('resize', scheduleAlign)
        hostEl.querySelectorAll('.facet-pet-flake').forEach(dot => dot.remove())
        unsubs.forEach(off => off())
        alignRef.current = null
        rigRef.current = null
        rig?.dispose?.()
      }
    }, [enabled])

    React.useEffect(() => {
      const rig = rigRef.current
      if (!rig) return
      rig.setState({
        squadOrder,
        miniPileEnabled: minisEnabled,
        winter: winterMap,
        sleepOnIdle,
        camp: camp || 'deepseek',
        streaming: isRunning,
        streamTier,
        hasError: isError,
      })
      alignRef.current?.()
      if (prevRunningRef.current && !isRunning) {
        rig.notify('streamDone', { error: isError })
      }
      prevRunningRef.current = isRunning
    }, [squadOrder, minisEnabled, winterMap, sleepOnIdle, camp, isRunning, streamTier, isError])

    React.useEffect(() => {
      rigRef.current?.setHabitatPreview?.(petHabitat || 'auto')
    }, [petHabitat])

    React.useEffect(() => {
      if (!snowEnabled && stageRef.current) {
        stageRef.current.querySelectorAll('.facet-pet-flake').forEach(dot => dot.remove())
      }
    }, [snowEnabled])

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
          'data-pet-size': petSize,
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
