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
 * 紧凑 token 数：K / M 一位小数。
 * @param value - token 数。
 * @returns 展示文本。
 */
function compactTokens(value) {
  if (value >= 1000000) return (Math.round(value / 100000) / 10) + 'M'
  if (value >= 1000) return (Math.round(value / 100) / 10) + 'K'
  return String(value)
}

export function createVialCell(React, createPortal) {
  /**
   * 上下文试管：dock 里的一枚小玻璃管（水位 + 分片），点击打开 token 明细弹层。
   * 挂在 dock 的 shipped 'usage' 格位上（同 id + 更低 priority 遮蔽原生药丸）。
   * @param props - dock 标准 props（useProjection）与手动传入的 t。
   * @returns 试管；无上下文容量时退回原生式用量药丸；无任何数据时渲染空。
   */
  return function VialCell(props) {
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
}
