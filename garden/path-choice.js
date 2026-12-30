// The optional arrival script can receive the very first tap, before the
// scene module has downloaded. Both bundles attach the same listener once.
export function allowPathChoice(status) {
  if (status.hasAttribute('data-listening') || document.body.classList.contains('garden-ready')) return
  status.setAttribute('data-listening', '')
  // The path signs and category shortcuts are already in the server-rendered
  // entrance. A second tap can change the destination while the scene warms.
  let pending
  function select(event) {
    if (document.body.dataset.status === 'static') return
    const target = event.target.closest?.('#junction button, #steps button, .brand')
    if (!target) return
    event.preventDefault()
    event.stopImmediatePropagation()
    pending?.removeAttribute('data-waiting')
    pending = target.matches('.brand') || target === pending ? null : target
    pending?.setAttribute('data-waiting', '')
    const title = pending?.textContent.replace(/[↖↗]/g, '').trim()
    status.textContent = title ? 'Opening ' + title + '…' : 'Opening garden…'
  }

  document.addEventListener('click', select, true)
  window.addEventListener(
    'gardenready',
    () => {
      document.removeEventListener('click', select, true)
      status.removeAttribute('data-listening')
      if (!pending) return
      pending.removeAttribute('data-waiting')
      pending.click()
      pending = null
    },
    { once: true },
  )
}
