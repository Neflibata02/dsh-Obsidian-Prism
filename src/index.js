import { THEMES } from './themes.js'
import { COPY, createController, createFacetRow, translator } from './settings.js'
import { createVialCell } from './vial.js'
import { createEffortSlider } from './reasoning.js'
import { createPet } from './pet.js'

const React = require('react')
const { createPortal } = require('react-dom')

const LOCALE_NS = 'facet-theme'
const FacetRow = createFacetRow(React)
const VialCell = createVialCell(React, createPortal)
const EffortSlider = createEffortSlider(React)
const Pet = createPet(React)

const plugin = {
  inject: ['theme', 'slots', 'locale'],
  apply(ctx) {
    // 四个主题随插件装卸：ctx.effect 把 disposer 交给插件上下文。
    for (const theme of THEMES) {
      ctx.effect(() => ctx.theme.register(theme))
    }

    const controller = createController(ctx)
    const t = translator(ctx)
    ctx.effect(() => () => controller.dispose())
    ctx.effect(() => {
      controller.sync()
      return () => {}
    })

    // ---- 试管已按用户要求停用（2026-12-01 16:50）：恢复原生 usage 药丸。
    // 实现保留在 vial.js；要恢复接管，取消下面注释并保留 priority: -1。
    // 合并进原生圆环不可行：ContextMeter 是 InputBar 硬编码组件，面板无插槽（见 NOTES 第九节）。
    ctx.effect(() => ctx.locale.register(LOCALE_NS, COPY))
    // ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
    //   name: 'conversation.composer.dock', id: 'usage', order: 1, priority: -1, locale: LOCALE_NS,
    // }, props => React.createElement(VialCell, Object.assign({}, props, { t: typeof props.t === 'function' ? props.t : t }))))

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

    ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register(
      { name: 'conversation.composer.dock', id: 'facet-pixel-pet', order: 2 },
      props => React.createElement(Pet, { ...props, controller, t }),
    ))

    ctx.slots.inject('settings.general.item', () => ctx.slots.register(
      { name: 'settings.general.item', id: 'facet-theme', order: 13 },
      () => React.createElement(FacetRow, { controller, t }),
    ))
  },
}
