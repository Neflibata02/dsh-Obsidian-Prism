import { THEMES } from './themes.js'
import { COPY, createController, createFacetRow, translator } from './settings.js'
import { createVialCell } from './vial.js'
import { createEffortSlider } from './reasoning.js'
import { createPet } from './pet.js'

const React = require('react')
const { createPortal } = require('react-dom')

const LOCALE_NS = 'facet-theme'
const DOCK_SLOT = 'conversation.composer.dock'
const FacetRow = createFacetRow(React)
const VialCell = createVialCell(React, createPortal)
const EffortSlider = createEffortSlider(React)
const Pet = createPet(React)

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

    ctx.slots.inject(DOCK_SLOT, () => ctx.slots.register(
      { name: DOCK_SLOT, id: 'facet-pixel-pet', order: 2, locale: LOCALE_NS },
      props => React.createElement(Pet, { ...props, controller, t: typeof props.t === 'function' ? props.t : t }),
    ))

    ctx.slots.inject('settings.general.item', () => ctx.slots.register(
      { name: 'settings.general.item', id: 'facet-theme', order: 13, locale: LOCALE_NS },
      props => React.createElement(FacetRow, { controller, t: typeof props.t === 'function' ? props.t : t }),
    ))
  },
}
