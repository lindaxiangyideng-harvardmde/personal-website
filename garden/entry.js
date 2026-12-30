import { staticView } from './static-view.js'
import { allowPathChoice } from './path-choice.js'
import { prepare } from './scene/resources.js'
const portrait = document.getElementById('conservatory').dataset.portrait
const status = document.getElementById('opening')
document.body.dataset.status = 'loading'
if (portrait) document.body.classList.add('portrait')
else allowPathChoice(status)

const canvas = document.querySelector('#conservatory canvas')
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault()
  staticView('Graphics context lost')
})
try {
  if (
    !window.WebGL2RenderingContext ||
    !canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' })
  )
    throw Error('WebGL unavailable')
  await Promise.all([import('./scene/viewer.js'), prepare()])
} catch (error) {
  staticView(error)
}
