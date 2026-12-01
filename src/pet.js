// Original 24×24 pixel artwork. Each run is [x, y, width, height].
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

const PET_CSS = `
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
    // Text is visible output even when the same step still contains reasoning or a tool block.
    if (blocks.some(block => block?.kind === 'text')) return 'streaming'
    if (blocks.some(block => block?.kind === 'tool-call')) return 'tool'
    if (blocks.some(block => block?.kind === 'reasoning')) return 'thinking'
  } catch {
    // The live node store may be unavailable while the Conversation binding changes.
  }
  return null
}

const selectNoLiveState = () => null

export function createPet(React) {
  const h = React.createElement

  function pixels(color, runs) {
    return runs.map(([x, y, width, height]) => h('rect', {
      key: `${x},${y}`, x, y, width, height, fill: `var(--facet-pet-${color})`,
    }))
  }

  function Sprite({ state, label }) {
    const [pat, setPat] = React.useState(0)
    return h(React.Fragment, null,
      h('style', null, PET_CSS),
      h('button', {
        className: 'facet-pet',
        type: 'button',
        title: label,
        'aria-label': label,
        'data-state': state,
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
      )),
    )
  }

  // Contain an unexpected host hook failure within this optional dock item.
  class PetBoundary extends React.Component {
    state = { failed: false }

    static getDerivedStateFromError() {
      return { failed: true }
    }

    render() {
      return this.state.failed ? h(Sprite, { state: 'idle', label: this.props.label }) : this.props.children
    }
  }

  function SessionPet({ useSession, useChat, label }) {
    const sessionState = useSession(selectSessionState) ?? 'idle'
    const liveState = useChat(sessionState === 'running' ? selectLiveState : selectNoLiveState)
    const state = sessionState === 'running' ? liveState ?? 'waiting' : sessionState
    return h(Sprite, { state, label })
  }

  return function Pet({ controller, sessionId, useSession, useChat, t }) {
    const visible = React.useSyncExternalStore(controller.subscribe, () => controller.get().showPet)
    if (!visible) return null
    const label = t('pet.label')
    if (typeof useSession !== 'function') return h(Sprite, { state: 'idle', label })
    const hasChat = typeof useChat === 'function'
    return h(PetBoundary, { key: `${sessionId ?? ''}:${hasChat}`, label },
      h(SessionPet, { useSession, useChat: hasChat ? useChat : selectNoLiveState, label }),
    )
  }
}
