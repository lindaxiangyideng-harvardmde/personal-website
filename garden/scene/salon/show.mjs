import { queueDetail, fetchBird } from '../resources.js'
import { groups, pages, route, bySlug } from '../../catalog.ts'
import { maquette } from './maquettes.mjs'
import { dissolve } from './dissolve.mjs'
import { categoriesUI } from './categories.mjs'
import { mountPaper } from './physical.mjs'
import { plinth } from './plinth.mjs'

import * as T from 'three'
import { halo, orrery, nightGlobe, illuminate } from './light.mjs'
import { group, bird } from './pieces.mjs'
const categories = [
  'Physical AI Products',
  'Digital & Data Products',
  'Student Architecture',
  'Professional Architecture',
]
const list = [...groups.map((row) => row.map((rec) => rec[2])), ['Lucas Museum of Narrative Art']]
const pos = [
  [-2.79, 1.404, 4.4, 0.375],
  [1.1, 0.4, 1.84, 0],
  [-2.73, 0.98, -7.12, 0.32],
  [3.42, 0.75 + 0.98 * 0.82, -0.71, -0.09],
]
export function install(scene, renderer, refresh, focusEast) {
  let active = -1,
    playing = false
  let folding = 1,
    lastTick = 0,
    poses,
    hoverStart = 0,
    manual = null
  const picks = [0, 0, 1, 0],
    bases = [],
    parts = []
  let mounted
  const items = pos.map(([x, y, z, a], i) => {
    const root = group(scene, x, y, z)
    root.rotation.y = a
    if (i === 3) root.scale.setScalar(0.82)
    if (i === 0) {
      const base = group(root)
      bases.push(base)
      halo(base)
    } else if (i === 1) {
      root.scale.setScalar(0.68)
      root.userData.deck = group(root)
      orrery(root.userData.deck, root.scale.y)
    } else plinth(root, i === 3)
    parts[i] = list[i].map((name, j) => {
      const pivot = group(root),
        p = group(pivot)
      if (i === 1 && j === 0) nightGlobe(p)
      else if (i) maquette(p, i, j)
      else if (j) {
        poses = mountPaper(p)
        poses(1, 0, 0)
      } else
        mounted = bird(p)
          .then(() => {
            illuminate(p)
            queueDetail(
              async () => {
                const bytes = await fetchBird(true)
                return async () => {
                  const fine = new T.Group()
                  await bird(fine, bytes)
                  illuminate(fine)
                  fine.userData.signal.copy(p.userData.signal)
                  pivot.remove(p)
                  pivot.add(fine)
                  p.traverse((o) => {
                    if (o.isMesh) {
                      o.geometry.dispose()
                      o.material.dispose()
                    }
                  })
                  p.clear()
                }
              },
              4,
              true,
            )
            document.body.dataset.bird = 'ready'
            paint()
          })
          .catch((e) => console.error(e))
      return pivot
    })
    return root
  })
  const $ = (s) => document.querySelector(s)
  const bar = document.createElement('aside')
  bar.id = 'salon'
  bar.innerHTML = '<button id="play" type="button"></button>'
  document.body.append(bar)
  const nav = $('.archive')
  nav.replaceChildren()
  const names = ['Entrance', 'Physical AI', 'Digital & Data', 'Architecture']
  names.forEach((n, i) => {
    const b = document.createElement('button')
    b.textContent = n
    b.onclick = () => (i ? $('#steps [data-stop="' + i + '"]').click() : $('.brand').click())
    nav.append(b)
  })
  const guide = $('#guide')
  $('.tools>a').onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    guide.showModal()
  }
  const direct = pages.map((row) => row.indexOf($('#conservatory').dataset.portrait))
  const category = direct.findIndex((j) => j >= 0)
  const solo = category >= 0
  let portrait = solo,
    begin = 0,
    project = solo ? category : 0
  if (solo) picks[project] = direct[project]
  if (solo) document.body.classList.add('portrait')
  const homeTitle = document.title
  // Bookend these same-document visits so the outer app router does not
  // replace the live canvas during hero / list / back / forward transitions.
  const startProject = bySlug(location.hash.match(/^#work\/([a-z0-9-]+)$/)?.[1])?.[0]
  const initialURL = location.pathname + location.search + (startProject ? '' : location.hash)
  if (!solo)
    history.replaceState({ ...history.state, sunGarden: true, gardenProject: null }, '', initialURL)
  let current = null
  function leaveCase() {
    if (!current) return
    const { modal, receive, i, previous } = current
    current = null
    window.removeEventListener('message', receive)
    modal.oncancel = null
    modal.close()
    modal.remove()
    manual = null
    hoverStart = 0
    portrait = false
    document.body.classList.remove('portrait')
    document.title = homeTitle
    picks[i] = previous
    resetCycle()
    paint()
  }
  function openCase(i, j = 0, historyMode = 'pushState') {
    if (!pages[i]?.[j] || solo) return
    leaveCase()
    resetCycle()
    hoverStart = 0
    manual = null
    project = i
    if (guide.open) guide.close()
    if (menu.dialog.open) menu.dialog.close()
    const previous = picks[i],
      key = pages[i][j]
    picks[i] = j
    portrait = true
    begin = performance.now()
    document.body.classList.add('portrait')
    paint()
    const modal = document.createElement('dialog')
    modal.id = 'haven-page'
    modal.setAttribute('aria-label', list[i][j])
    const frame = document.createElement('iframe')
    frame.title = list[i][j] + ' case study'
    frame.src = route(key) + '?exhibit=1'
    modal.append(frame)
    if (historyMode)
      history[historyMode](
        { ...history.state, gardenProject: key },
        '',
        initialURL.split('#')[0] + '#' + route(key).slice(1),
      )
    document.title = list[i][j] + ' — Linda Deng'
    document.body.append(modal)
    const receive = (e) => {
      if (e.origin !== location.origin || e.source !== frame.contentWindow) return
      if (e.data?.project) {
        const key = e.data.project,
          section = pages.findIndex((row) => row.includes(key))
        if (section >= 0) openCase(section, pages[section].indexOf(key), 'replaceState')
      } else if (e.data === 'garden' || e.data === 'index') {
        closeCase()
        if (e.data === 'index') guide.showModal()
      }
    }
    function closeCase() {
      leaveCase()
      if (history.state?.gardenProject) history.back()
    }
    current = { modal, receive, i, previous }
    window.addEventListener('message', receive)
    modal.oncancel = (e) => {
      e.preventDefault()
      closeCase()
    }
    modal.showModal()
    frame.focus()
  }
  window.addEventListener('popstate', (e) => {
    if (!e.state?.sunGarden || solo || !$('#conservatory')) return
    const key = e.state?.gardenProject,
      section = pages.findIndex((row) => row.includes(key))
    if (section >= 0) openCase(section, pages[section].indexOf(key), null)
    else leaveCase()
  })
  if (startProject && !solo) {
    const section = pages.findIndex((row) => row.includes(startProject))
    if (section >= 0)
      window.addEventListener(
        'gardenready',
        () => openCase(section, pages[section].indexOf(startProject)),
        { once: true },
      )
    else location.replace(route(startProject))
  }
  {
    const stand = guide.querySelector('.standOnly')
    stand.onclick = (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      guide.close()
      document.querySelectorAll('.view-category')[3].click()
      document.querySelector('#category-menu>button').click()
    }
    if (new URLSearchParams(location.search).get('stand') === 'lucas')
      window.addEventListener('gardenready', () => stand.click(), { once: true })
    guide.querySelectorAll('a[data-project]').forEach((a) => {
      const key = a.dataset.project
      const i = pages.findIndex((row) => row.includes(key))
      if (i < 0) return
      a.onclick = (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
        e.preventDefault()
        openCase(i, pages[i].indexOf(key))
      }
    })
    if (location.hash === '#list') guide.showModal()
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const blend = dissolve(renderer)
  let elapsedOnStand = 0,
    transition = null,
    inspecting = false
  function swap(incoming) {
    for (const [i, a] of parts.entries()) {
      if (a.length === 1) continue
      const j = transition.from[i]
      a[j].visible = !incoming
      a[(j + 1) % a.length].visible = incoming
    }
  }
  update.render = (draw) => {
    if (!transition || portrait) return draw()
    blend(draw, swap, transition.t)
  }
  playing = !reduce.matches
  const menu = categoriesUI({
    items,
    categories,
    list,
    openCase,
    preview(i, j) {
      resetCycle()
      picks[i] = j
      if (i === 3) focusEast()
      else document.querySelector('#steps [data-stop="' + Math.min(3, i + 1) + '"]').click()
      paint()
    },
  })
  function resetCycle() {
    transition = null
    elapsedOnStand = 0
  }
  function rotate(dt) {
    if (!transition) {
      const held =
        inspecting ||
        hoverStart ||
        document.querySelector(
          '#links:hover,#links:focus-within,.haven-title:hover,.haven-title:focus-visible',
        )
      if (
        !playing ||
        held ||
        guide.open ||
        menu.dialog.open ||
        document.hidden ||
        !document.body.dataset.bird
      )
        return
      elapsedOnStand += dt
      if (elapsedOnStand < 3000) return
      transition = { from: [...picks], t: 0 }
      elapsedOnStand = 0
    }
    const previous = transition.t
    transition.t = reduce.matches ? 1 : Math.min(1, previous + dt / 1100)
    if (previous < 0.5 && transition.t >= 0.5) {
      parts.forEach((a, i) => {
        picks[i] = (transition.from[i] + 1) % a.length
      })
      dirty = true
    }
    if (transition.t === 1) {
      swap(true)
      transition = null
      renderer.shadowMap.needsUpdate = true
    } else refresh()
  }
  function hover(on) {
    if (on && !hoverStart) hoverStart = performance.now()
    if (!on) hoverStart = 0
    refresh()
  }
  {
    const sphere = new T.Sphere(new T.Vector3(-2.79, 1.89, 4.52), 0.55)
    const otherItems = items
      .slice(1)
      .map(
        (item, i) =>
          new T.Sphere(
            item.position.clone().add(new T.Vector3(0, i === 0 ? 0.42 : 0.26, 0)),
            i === 0 ? 0.48 : 0.56,
          ),
      )
    update.hover = (ray) => {
      const visible = ray && !portrait && !guide.open && !menu.dialog.open
      inspecting = visible && otherItems.some((s) => ray.ray.intersectsSphere(s))
      hover(visible && ray.ray.intersectsSphere(sphere))
    }
    window.addEventListener('message', (e) => {
      if (e.origin !== location.origin || !portrait || !picks[0] || project !== 0) return
      if (solo ? e.source !== parent : e.source !== $('#haven-page iframe')?.contentWindow) return
      const msg = e.data
      if (msg?.type !== 'crease' || !Number.isFinite(msg.value)) return
      manual = { value: T.MathUtils.clamp(msg.value, 0, 1), beam: msg.beam === 1 ? 1 : 0 }
      refresh()
    })
  }
  const modelLights = items.slice(2).map((item) => {
    const lamp = new T.PointLight(0xffdcaa, 0, 3.25, 1.6)
    lamp.position.copy(item.position).add(new T.Vector3(0.15, 1.2, 0.9))
    scene.add(lamp)
    return lamp
  })
  // Keep the existing exhibit lights legible as the skylight recedes.
  const accents = []
  mounted?.then(() => {
    for (const item of items)
      item.traverse((o) => {
        if (o.isPointLight) accents.push([o, o.intensity])
      })
  })
  function animate(night, twilight) {
    const lamps = 0.35 * twilight + 0.65 * night
    for (const lamp of modelLights) lamp.intensity = 2.8 * lamps
    for (const [lamp, level] of accents) lamp.intensity = level * (1 + 1.5 * lamps)
    const dusk = 0.54 + 0.46 * night
    const now = performance.now(),
      still = reduce.matches || portrait
    const frameTime = lastTick ? now - lastTick : 0
    const delta = Math.min(0.22, frameTime * 0.001)
    lastTick = now
    const elapsed = hoverStart ? (now - hoverStart) / 1000 : 0
    const ease = T.MathUtils.smootherstep
    const signal = parts[0][0].children[0].userData.signal
    if (signal) {
      const t = elapsed % 7.25
      const white = ease(t, 0, 0.55) - ease(t, 1.36, 2.08)
      const red = ease(t, 2.95, 3.65) - ease(t, 5.97, 6.85)
      if (reduce.matches) signal.set(hoverStart ? 1 : 0, 0)
      else signal.lerp(new T.Vector2(white, red), 1 - Math.exp(-delta * 11))
    }
    if (picks[0] || transition) {
      const t = elapsed % 7
      const fold = reduce.matches ? 1 : 1 - ease(t, 0, 2.65) + ease(t, 2.85, 5.7)
      folding = hoverStart ? fold : Math.min(1, folding + delta * 1.15)
      poses(manual?.value ?? (portrait ? 1 : folding), manual?.beam ?? 0, dusk)
    }

    for (const [i, arr] of parts.entries()) {
      const p = arr[picks[i]],
        phase = now * 0.0012 + i * 1.75
      p.position.y = still ? 0 : (i === 1 ? 0.027 : i === 0 ? 0.011 : 0.005) * (1 + Math.sin(phase))
      p.rotation.y = still ? 0 : (i === 1 ? 0.105 : i === 0 ? 0.036 : 0.014) * Math.sin(0.63 * phase)
    }
    if (!portrait) rotate(frameTime)
  }
  setInterval(() => {
    if (
      !document.hidden &&
      !portrait &&
      (!reduce.matches || playing) &&
      !guide.open &&
      !menu.dialog.open
    )
      refresh()
  }, 50)
  document.addEventListener('visibilitychange', () => {
    lastTick = performance.now()
  })
  let dirty = true
  function paint() {
    parts.forEach((arr, i) => arr.forEach((m, j) => (m.visible = picks[i] === j)))
    $('#play').textContent = playing ? 'Pause' : 'Play'
    $('#play').dataset.playing = String(playing)
    $('#play').title = playing ? 'Pause rotation' : 'Play rotation'
    $('#play').setAttribute('aria-label', playing ? 'Pause rotation' : 'Play rotation')
    renderer.shadowMap.needsUpdate = true
    dirty = true
    refresh()
  }
  $('#play').onclick = () => {
    playing = !playing
    paint()
  }
  paint()
  function update(stop, cam, start, margin, span, height, night, twilight) {
    animate(night, twilight)
    let id = -1,
      score = Infinity
    cam.updateMatrixWorld()
    if (!start)
      items.forEach((o, i) => {
        const p = o.position.clone()
        p.y += 0.32
        const d = p.distanceTo(cam.position)
        p.project(cam)
        const s =
          d +
          1.8 * Math.abs(p.x) -
          (active === i ? 0.25 : 0) +
          (i === 3 && cam.position.x < 1.32 ? 1.18 : 0)
        if (p.z < 1 && p.z > 0 && Math.abs(p.x) < 0.96 && Math.abs(p.y) < 1 && d < 6.95 && s < score) {
          score = s
          id = i
        }
      })
    menu?.place(cam, margin, span, height, portrait, id)
    const links = $('#links'),
      key = id + '-' + stop + '-' + picks[id]
    if (!dirty && links.dataset.state === key) return
    active = id
    dirty = false
    links.dataset.state = key
    document.body.classList.toggle('atPhysical', id === 0)
    document.body.classList.toggle('atGlobe', id === 1 && picks[1] === 0)
    document.body.dataset.place = id < 0 ? stop : Math.min(id + 1, 3)
    $('#enter').hidden = true
    $('.back').hidden = id < 0 && !stop
    $('#kicker').textContent =
      id < 0 ? (stop ? 'Sun Garden' : 'AI Product Manager & Designer') : categories[id]
    $('h1').innerHTML =
      id < 0
        ? stop
          ? ['', 'Rose walk', 'Water court', 'Lake terrace'][stop]
          : 'Designing AI <br>people can <br><i>see into.</i>'
        : list[id][picks[id]]
    links.innerHTML = ''
    if (id >= 0) {
      if (id < pages.length) {
        $('h1').innerHTML = '<button class="haven-title">' + list[id][picks[id]] + '</button>'
        $('h1 button').onclick = () => openCase(id, picks[id])
        const read = document.createElement('button')
        read.className = id === 0 && picks[id] ? 'read-crease' : 'read-haven'
        read.textContent = 'View project  ↗'
        read.onclick = () => openCase(id, picks[id])
        links.append(read)
      }
      if (id === 1 && picks[1] === 0)
        links.insertAdjacentHTML(
          'afterbegin',
          '<p class="source">Artificial Light at Night<br><small>VIIRS　 /　 2025</small></p>',
        )
      {
        if (!reduce.matches)
          $('h1').animate(
            [
              { opacity: 0.12, transform: 'translateY(5px)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 390 },
          )
        if (id === 3)
          links.insertAdjacentHTML('beforeend', '<p class="source">Los Angeles · Massing study</p>')
        return
      }
    }
  }
  // Compose the case-study view after the walker tick. The stored walk pose stays untouched.
  update.portrait = (cam, now) => {
    if (!portrait) return
    const compact = matchMedia('(max-width:639px),(max-aspect-ratio:11/10)').matches
    const elapsed = Math.max(0, now - begin)
    const t = matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 1
      : T.MathUtils.smootherstep(elapsed, 0, 960)
    if (project === 2) {
      // Detail portrait only. Keep both the free camera and the garden path untouched.
      const distance = T.MathUtils.lerp(3.8, compact ? 1.68 : 1.81, t)
      cam.position.set(-2.73 + 0.35 * distance, 1.85 + 0.14 * t, -7.12 + distance)
      cam.lookAt(-2.73, 1.25, -7.12)
      cam.fov = T.MathUtils.lerp(
        cam.fov,
        Math.max(43, (2 * Math.atan(0.47 / cam.aspect) * 180) / Math.PI),
        t,
      )
    } else if (project === 1) {
      const d = T.MathUtils.lerp(4.13, compact ? 1.56 : 1.83, t)
      cam.position.set(1.1 - d * (0.254 + 0.056 * t), 1.63 - 0.45 * t, 1.84 + d)
      cam.lookAt(1.1, 0.5 + 0.4 * t, 1.84)
      cam.fov = T.MathUtils.lerp(
        cam.fov,
        Math.max(51, (2 * Math.atan(0.46 / cam.aspect) * 180) / Math.PI),
        t,
      )
    } else {
      const distance = 2.42 - 0.35 * t
      cam.position.set(-2.79 + distance * (0.318 + 0.062 * t), 1.63 + 0.23 * t, 4.4 + distance)
      cam.lookAt(-2.79, 1.74 + 0.14 * t, 4.4)
      cam.fov = T.MathUtils.lerp(
        cam.fov,
        Math.max(49, (2 * Math.atan(0.44 / cam.aspect) * 180) / Math.PI),
        t,
      )
    }
    cam.updateProjectionMatrix()
    if (compact) cam.projectionMatrix.elements[9] = -0.235 * t
    if (t < 1) refresh()
  }
  update.openExhibit = (ray) => {
    if (guide.open || portrait || menu.dialog.open) return false
    const targets = []
    targets.push(parts[0][picks[0]], bases[0])
    targets.push(parts[1][picks[1]], items[1].userData.deck)
    targets.push(parts[2][picks[2]])
    const hit = ray
      .intersectObjects(targets, true)
      .find((h) => !h.object.isSprite && h.object.visible && h.object.material.opacity !== 0)
    if (!hit) return false
    let root = hit.object
    while (root.parent && root.parent !== scene) root = root.parent
    const blocker = ray
      .intersectObjects(
        scene.children.filter((o) => o !== root && o.isGroup),
        true,
      )
      .find(
        (h) => h.object.visible && !h.object.material.transparent && h.object.name !== 'Envelope/Glass',
      )
    if (blocker && blocker.distance < hit.distance - 0.02) return false
    const i = items.indexOf(root)
    if (!pages[i]) return false
    openCase(i, picks[i])
    return true
  }
  update.nextModels = () => {
    const next = new T.Scene()
    for (const [i, row] of parts.entries()) {
      if (row.length < 2) continue
      row[(picks[i] + 1) % row.length].traverse((mesh) => {
        if (mesh.isMesh) next.children.push(mesh)
      })
    }
    return next
  }
  update.free = ({ x, z }) => items.every((o) => Math.hypot(x - o.position.x, z - o.position.z) > 0.89)
  update.mounted = mounted
  update.blending = () => !!transition
  return update
}
