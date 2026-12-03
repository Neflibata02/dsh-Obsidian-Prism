import { THEMES } from './themes.js'
import { COPY, createController, createFacetRow, translator } from './settings.js'
import { createVialCell } from './vial.js'
import { createEffortSlider } from './reasoning.js'
import { CRYSTAL_CSS, createCrystalModelLabel } from './crystal.js'
import { createComposerMascotOverlay, createPet, createPetSessionBridge } from './pet.js'
import { createHeroSweep } from './hero-gl.js'
import { createHeroHeatmap } from './heatmap.js'
import { createComposerRim } from './rim.js'

const React = require('react')
const { createPortal } = require('react-dom')

const LOCALE_NS = 'facet-theme'
const DOCK_SLOT = 'conversation.composer.dock'
const INPUT_DOCK_SLOT = 'conversation.input.dock'
const MODEL_LABEL_SLOT = 'conversation.input.model.label'
const HERO_FRAME_SLOT = 'conversation.hero.frame'
const SHELL_OVERLAY_SLOT = 'shell.overlay'
const INTERACTIVE_SELECTOR = 'button,a,input,textarea,select,label,[contenteditable],[role="button"],[role="dialog"],[role="menu"],[role="listbox"],[data-composer-card],[data-facet-heatmap],.ag-v2-mascot-actor,.ag-v2-mini-crab-canvas,.facet-pet-overlay'

const SQUIRCLE_CSS = `
@supports (corner-shape: squircle) {
  /* Enforce one shape even on controls that opt out of the host's default curve. */
  *, *::before, *::after, ::backdrop, ::file-selector-button {
    corner-shape: squircle !important;
  }
  ::-webkit-scrollbar-thumb {
    corner-shape: squircle !important;
  }
}
`

const FacetRow = createFacetRow(React)
const VialCell = createVialCell(React, createPortal)
const EffortSlider = createEffortSlider(React)
const CrystalModelLabel = createCrystalModelLabel(React)
const Pet = createPet(React)
const ComposerMascotOverlay = createComposerMascotOverlay(React)
const PetSessionBridge = createPetSessionBridge(React)
const HeroSweep = createHeroSweep(React)
const HeroHeatmap = createHeroHeatmap(React)
const ComposerRim = createComposerRim(React)

function HeroStage({ hero, children, useSessions, useWorkspaces, controller, t }) {
  const heroSweep = React.useSyncExternalStore(controller.subscribe, () => controller.get().heroSweep)
  const showHeatmap = React.useSyncExternalStore(controller.subscribe, () => controller.get().showHeatmap)
  const heatmapCollapsed = React.useSyncExternalStore(controller.subscribe, () => controller.get().heatmapCollapsed)
  const palette = React.useSyncExternalStore(controller.subscribe, () => controller.getResolvedPalette())
  const accent = React.useSyncExternalStore(controller.subscribe, () => controller.get().accent)
  const glass = React.useSyncExternalStore(controller.subscribe, () => controller.get().glass)
  const radius = React.useSyncExternalStore(controller.subscribe, () => controller.get().radius)
  const scheme = React.useSyncExternalStore(controller.subscribe, () => controller.getColorScheme())
  const stageHandleRef = React.useRef(null)

  const onPointerEnter = React.useCallback(event => {
    if (!hero || !heroSweep) return
    stageHandleRef.current?.onPointerEnter(event.clientX, event.clientY)
  }, [hero, heroSweep])

  const onPointerMove = React.useCallback(event => {
    if (!hero || !heroSweep) return
    stageHandleRef.current?.onPointerMove(event.clientX, event.clientY)
  }, [hero, heroSweep])

  const onPointerLeave = React.useCallback(() => {
    if (!hero || !heroSweep) return
    stageHandleRef.current?.onPointerLeave()
  }, [hero, heroSweep])

  const onPointerDown = React.useCallback(event => {
    if (!hero || !heroSweep) return
    if (event.button !== 0) {
      stageHandleRef.current?.onInteraction()
      return
    }
    const target = event.target
    if (target instanceof Element && target.closest(INTERACTIVE_SELECTOR)) {
      stageHandleRef.current?.onInteraction()
      return
    }
    stageHandleRef.current?.onPointerDown(event.clientX, event.clientY)
  }, [hero, heroSweep])

  // Keep the host content in its own fixed position in the React tree.
  return React.createElement(
    'div',
    {
      className: 'facet-hero-stage',
      'data-facet-studio': hero && showHeatmap ? '1' : undefined,
      style: { display: 'var(--facet-hero-display, contents)' },
      onPointerEnter,
      onPointerMove,
      onPointerLeave,
      onPointerDown,
    },
    hero && heroSweep
      ? React.createElement(HeroSweep, { palette, accent, scheme, glass, handleRef: stageHandleRef })
      : null,
    hero && showHeatmap
      ? React.createElement(HeroHeatmap, {
          useSessions,
          useWorkspaces,
          collapsePreference: heatmapCollapsed,
          onToggleCollapse: controller.setHeatmapCollapsed,
          scheme,
          glass,
          radius,
          t,
        })
      : null,
    React.createElement(ComposerRim, { controller }),
    React.createElement(ComposerMascotOverlay, { controller, t }),
    children,
  )
}

const plugin = {
  inject: ['theme', 'slots', 'locale'],
  apply(ctx) {
    let controller
    ctx.effect(() => {
      const unregister = []
      const dispose = () => {
        // 先清覆盖层并还原宿主偏好，再移除主题注册。
        try {
          controller?.dispose()
        } finally {
          unregister.reverse().forEach(remove => remove())
        }
      }
      try {
        for (const theme of THEMES) unregister.push(ctx.theme.register(theme))
        controller = createController(ctx)
        controller.sync()
        return dispose
      } catch (error) {
        dispose()
        throw error
      }
    })
    const t = translator(ctx)

    ctx.effect(() => ctx.locale.register(LOCALE_NS, COPY))
    // The frame-wide slot keeps the stylesheet mounted across panels and portals.
    ctx.slots.inject(SHELL_OVERLAY_SLOT, () => {
      const disposeSquircle = ctx.slots.register(
        { name: SHELL_OVERLAY_SLOT, id: 'facet-squircle' },
        () => React.createElement('style', { 'data-facet-squircle': '' }, SQUIRCLE_CSS),
      )
      let disposeCrystalStyle
      const syncCrystalStyle = () => {
        if (controller.isFacetActive()) {
          disposeCrystalStyle ??= ctx.slots.register(
            { name: SHELL_OVERLAY_SLOT, id: 'facet-crystal-style' },
            () => React.createElement('style', { 'data-facet-crystal': '1' }, CRYSTAL_CSS),
          )
        } else {
          disposeCrystalStyle?.()
          disposeCrystalStyle = undefined
        }
      }
      syncCrystalStyle()
      const unsubscribe = controller.subscribe(syncCrystalStyle)
      return () => {
        unsubscribe()
        disposeCrystalStyle?.()
        disposeSquircle()
      }
    })

    ctx.slots.inject(DOCK_SLOT, () => {
      let unregister
      const syncVial = () => {
        if (controller.get().vialEnabled) {
          unregister ??= ctx.slots.register({
            name: DOCK_SLOT, id: 'usage', order: 1, priority: -1, locale: LOCALE_NS,
          }, props => React.createElement(VialCell, { ...props, t: typeof props.t === 'function' ? props.t : t }))
        } else {
          // 移除遮蔽条目后，由宿主 slot 重新选中原生 usage 药丸。
          unregister?.()
          unregister = undefined
        }
      }
      syncVial()
      const unsubscribe = controller.subscribe(syncVial)
      return () => {
        unsubscribe()
        unregister?.()
      }
    })

    // ---- 推理分段按钮：放进模型菜单底部（模型/推理等级两行之后）。
    // 无档位或只有一档时整行隐藏。
    ctx.slots.inject('conversation.input.model.options', () => ctx.slots.register({
      name: 'conversation.input.model.options',
      id: 'facet-effort',
      order: 50,
      locale: LOCALE_NS,
    }, props => React.createElement(EffortSlider, Object.assign({}, props, {
      ctx,
      t: typeof props.t === 'function' ? props.t : t,
    }))))

    // ---- 切工水晶模型胶囊：仅激活 Facet 配色时挂入官方模型标签单槽，
    // 严格只美化 trigger 胶囊，menu / option 保持宿主原生，切回「跟随宿主」或热卸载时彻底清除。
    ctx.slots.inject(MODEL_LABEL_SLOT, () => {
      let unregister
      const syncCrystal = () => {
        if (controller.isFacetActive()) {
          unregister ??= ctx.slots.register({
            name: MODEL_LABEL_SLOT,
          }, props => React.createElement(CrystalModelLabel, { ...props, ctx, controller }))
        } else {
          unregister?.()
          unregister = undefined
        }
      }
      syncCrystal()
      const unsubscribe = controller.subscribe(syncCrystal)
      return () => {
        unsubscribe()
        unregister?.()
      }
    })

    // ---- 像素伙伴会话桥接：在已选工作区或活跃对话时将 useSession/useChat/模型阵营实时同步至四宠舞台，
    // 零 DOM 占位，不影响 .composerStack 间距；底栏模式切换时仍动态挂载于 conversation.composer.dock。
    ctx.slots.inject(INPUT_DOCK_SLOT, () => {
      let unregister
      const syncPetBridge = () => {
        const current = controller.get()
        if (current.showPet && current.petPosition === 'composer') {
          unregister ??= ctx.slots.register(
            { name: INPUT_DOCK_SLOT, id: 'facet-pixel-pet', order: 50, locale: LOCALE_NS },
            props => React.createElement(PetSessionBridge, { ...props, ctx, controller }),
          )
        } else {
          unregister?.()
          unregister = undefined
        }
      }
      syncPetBridge()
      const unsubscribe = controller.subscribe(syncPetBridge)
      return () => {
        unsubscribe()
        unregister?.()
      }
    })

    ctx.slots.inject(DOCK_SLOT, () => {
      let unregister
      const syncDockPet = () => {
        const current = controller.get()
        if (current.showPet && current.petPosition === 'dock') {
          unregister ??= ctx.slots.register(
            { name: DOCK_SLOT, id: 'facet-pixel-pet', order: 2, locale: LOCALE_NS },
            props => React.createElement(Pet, {
              ...props, controller, placement: 'dock', t: typeof props.t === 'function' ? props.t : t,
            }),
          )
        } else {
          unregister?.()
          unregister = undefined
        }
      }
      syncDockPet()
      const unsubscribe = controller.subscribe(syncDockPet)
      return () => {
        unsubscribe()
        unregister?.()
      }
    })

    ctx.slots.inject(HERO_FRAME_SLOT, () => ctx.slots.register(
      // Keep the official whale's blank-click handler around the whole home stack.
      { name: HERO_FRAME_SLOT, id: 'facet-hero-stage', locale: LOCALE_NS, order: 10 },
      props => React.createElement(HeroStage, { ...props, controller, t: typeof props.t === 'function' ? props.t : t }),
    ))

    ctx.slots.inject('settings.general.item', () => ctx.slots.register(
      { name: 'settings.general.item', id: 'facet-theme', order: 13, locale: LOCALE_NS },
      props => React.createElement(FacetRow, { controller, t: typeof props.t === 'function' ? props.t : t }),
    ))
  },
}
