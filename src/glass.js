export const GLASS_LEVELS = ['off', 'standard', 'strong']

const MATERIALS = {
  standard: {
    menuOpacity: 93,
    menuFilter: 'blur(28px) saturate(125%)',
    inputOpacity: 96,
    tintOpacity: 78,
    edge: 4,
    highlight: 0.12,
    glow: 4,
  },
  strong: {
    menuOpacity: 84,
    menuFilter: 'blur(44px) saturate(148%)',
    inputOpacity: 90,
    tintOpacity: 64,
    edge: 8,
    highlight: 0.22,
    glow: 7,
  },
}

function mix(color, weight, withColor) {
  return `color-mix(in srgb, ${color} ${weight}%, ${withColor})`
}

function litSurface(fill, { highlight, glow }) {
  const light = `rgb(255 255 255 / ${highlight})`
  const reflection = `linear-gradient(90deg, transparent, ${light} 36%, ${light} 64%, transparent)`
  const ambient = mix('var(--dsw-alias-brand-primary)', glow, 'transparent')
  return `${reflection} top / 100% 1px no-repeat, radial-gradient(ellipse at 50% 0%, ${ambient}, transparent 72%), ${fill}`
}

/** Compose the optical material through the host's existing theme token channels. */
export function glassTokens(theme, level) {
  if (level === 'off') return {}
  const material = MATERIALS[level]
  const base = theme.tokens
  const menu = mix(base['--dsw-specific-menu'], material.menuOpacity, 'transparent')
  const input = mix(base['--dsw-specific-input-major'], material.inputOpacity, 'transparent')
  const edgeTint = theme.colorScheme === 'dark' ? '#FFFFFF' : base['--dsw-alias-label-primary']
  const values = {
    // The specific menu value also serves as a gradient stop, which requires a color.
    '--dsw-specific-menu': menu,
    '--dsw-menu-surface-fill': litSurface(menu, material),
    '--dsw-menu-backdrop-filter': material.menuFilter,
    // The composer consumes a background shorthand and retains its own elevation.
    '--dsw-specific-input-major': litSurface(input, material),
    // The host applies these tint and wash colors over native macOS sidebar vibrancy.
    '--dsw-specific-sidebar-tint': mix(base['--dsw-specific-sidebar-tint'], material.tintOpacity, 'transparent'),
    '--dsw-specific-sidebar-wash-top': mix('var(--dsw-alias-brand-primary)', material.glow + 3, 'transparent'),
    '--dsw-specific-sidebar-wash-bottom': mix('var(--dsw-alias-brand-primary)', material.glow, 'transparent'),
    // Keep the colors usable in native borders as well as the host's per-element elevation.
    '--dsw-alias-border-l1': mix(base['--dsw-alias-border-l1'], 100 - material.edge, edgeTint),
    '--dsw-alias-border-l2': mix(base['--dsw-alias-border-l2'], 100 - material.edge, edgeTint),
    '--dsw-alias-border-l3': mix(base['--dsw-alias-border-l3'], 100 - material.edge, edgeTint),
    '--dsw-alias-border-l4': mix(base['--dsw-alias-border-l3'], 91 - material.edge, edgeTint),
  }
  // The controller only installs these palette-specific values while that palette is active.
  return Object.fromEntries(Object.entries(values).map(([name, value]) => [name, { light: value, dark: value }]))
}
