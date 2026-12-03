import { emitFacetEvent } from './bus.js'

/** 推理档位的分段按钮样式（模型点击栏的菜单行，GPT 风格）。 */
const EFFORT_CSS = [
  '.facet-effort{display:flex;align-items:center;gap:10px;padding:8px 12px;border-top:.5px solid var(--dsw-alias-border-l2)}',
  '.facet-effort-key{flex:none;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}',
  '.facet-effort-chips{display:flex;flex:1;flex-wrap:wrap;justify-content:flex-end;gap:6px}',
  '.facet-effort-chip{box-sizing:border-box;padding:2px 10px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:transparent;font:inherit;font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);cursor:pointer}',
  '.facet-effort-chip:hover:not([aria-pressed="true"]):not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}',
  '.facet-effort-chip[aria-pressed="true"]{border-color:transparent;background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary-foreground,#fff)}',
  '.facet-effort-chip:disabled{opacity:.45;cursor:default}',
].join('')

export function createEffortSlider(React) {
  /**
   * 推理档位分段按钮：放进模型点击栏（conversation.input.model.options），
   * 一点即切，不必再进「推理等级」二级页；样式对齐 GPT 的档位选择器。
   * @param props - 菜单行 props（locked / dismiss / reportFailure / sessionId）与手动传入的 ctx / t。
   * @returns 分段行；当前模型没有档位时渲染空。
   */
  return function EffortSlider(props) {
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

    const currentProvider = state?.current?.provider
    const currentModel = state?.current?.model
    const currentEffort = state?.current?.reasoningEffort

    // 外部通过 /model、原生二级页或切换会话更新档位后，同步清空乐观草稿态。
    React.useEffect(() => {
      setDraft(null)
    }, [sessionId, currentProvider, currentModel, currentEffort])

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
      const norm = String(effort.id || '').trim().toLowerCase()
      if (/^(xhigh|extra|max|ultra|deep)$/.test(norm)) emitFacetEvent('effort-tier', { tier: 'xhigh' })
      else if (norm === 'high') emitFacetEvent('effort-tier', { tier: 'high' })
      directory.select({ provider: current.provider, model: current.model, reasoningEffort: effort.id })
        .then(result => {
          setDraft(null)
          if (!result?.ok && typeof props.reportFailure === 'function') {
            props.reportFailure(result?.error?.message || String(result?.error || 'Failed to update reasoning effort'))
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
}
