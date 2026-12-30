// The signs follow the floor in the WebGL viewport, including when the
// left text panel disappears. They don't take over the drag surface.
export function junction(stage, walk, launch) {
  const nav = stage.querySelector('#junction')
  const buttons = nav.querySelectorAll('button')
  buttons.forEach((b) => (b.onclick = () => launch(b.dataset.side === '1')))
  let intent = null
  function aim(x, margin) {
    if (!walk.start()) return
    intent = x >= margin + (stage.clientWidth - margin) * 0.5
    buttons.forEach((b, i) => b.toggleAttribute('data-over', i === Number(intent)))
  }
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || e.buttons || nav.hidden) return
    if (e.target.closest('#junction')) {
      buttons.forEach((b) => b.removeAttribute('data-over'))
      return
    }
    if (e.target.matches('canvas')) {
      const w = stage.clientWidth
      aim(e.clientX, parseFloat(getComputedStyle(document.body).getPropertyValue('--panel')) * w * 0.01)
    }
  })
  return {
    pick(x, margin) {
      if (!walk.start()) return
      if (x != null) aim(x, margin)
      walk.choose(intent ?? false)
    },
    update(inMotion) {
      nav.hidden = inMotion || !walk.start()
      if (nav.hidden) {
        if (intent !== null) buttons.forEach((b) => b.removeAttribute('data-over'))
        intent = null
      }
    },
  }
}
