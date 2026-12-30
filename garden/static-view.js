// Keep the entrance and its preview controls available even if the 3D
// module itself could not be fetched. Only a visitor action opens List.
export function staticView(reason) {
  if (document.body.dataset.status === 'static') return
  console.warn('Garden rendering unavailable', reason)
  const portrait = document.getElementById('conservatory')?.dataset.portrait
  if (portrait && self !== parent) return parent.postMessage('poster', location.origin)
  const status = document.getElementById('opening')
  if (!status) return
  document.body.classList.remove('garden-ready')
  document.body.dataset.status = 'static'
  const retry = document.createElement('button')
  retry.textContent = 'Retry 3D'
  retry.onclick = () => location.reload()
  status.replaceChildren('Still view · ', retry)
  document.querySelector('[data-waiting]')?.removeAttribute('data-waiting')
  document.querySelectorAll('#steps button').forEach((button, i) => {
    button.onclick = () => location.assign('/work#' + ['physical', 'digital', 'architecture'][i])
  })
}
