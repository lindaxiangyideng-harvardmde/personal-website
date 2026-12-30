const walk = document.querySelector('#walk'),
  tour = document.querySelector('#tour')
function trace() {
  const length = tour.getTotalLength(),
    distance = (walk.value * length) / 100
  const { x, y } = tour.getPointAtLength(distance)
  tour.style.strokeDasharray = distance + ' ' + (length + 1)
  document.querySelector('#walker').setAttribute('transform', 'translate(' + x + ' ' + y + ')')
  walk.setAttribute('aria-valuetext', walk.value + '% of the route')
}
walk.oninput = trace
trace()
const variants = [
  ['H 0.4', 233, '3,054.40', '116.44', '69.24'],
  ['H 0.5', 474, '3,253.68', '108.42', '66.19'],
  ['H 0.65', 713, '2,998.36', '135.41', '68.53'],
  ['H 0.85', 943, '2,716.70', '86.25', '59.62'],
  ['V 0.5', 1191, '3,152.67', '97.67', '62.10'],
  ['V 0.8', 1422, '3,515.73', '116.92', '68.88'],
]
const chooser = document.querySelector('.chooser')
for (const [title, center, ...values] of variants) {
  const button = document.createElement('button')
  button.innerHTML =
    '<svg aria-hidden="true" viewBox="' +
    (center - 85) +
    ' 52 170 170"><image href="/portfolio/museum/comparison-table.webp" width="1540" height="1032" preserveAspectRatio="none"/></svg>' +
    title
  button.onclick = () => {
    for (const b of chooser.children) b.setAttribute('aria-pressed', button === b)
    const extra = Math.round(Number(values[0].replace(',', '')) - 2716.7)
    document.querySelector('#delta').textContent = extra
      ? title +
        ' adds ' +
        extra +
        ' feet and ' +
        (Number(values[1]) - 86.25).toFixed(2) +
        ' visibility units over H 0.85.'
      : 'H 0.85 gave the shortest total walk and the least open views.'
    document.querySelectorAll('#readout b').forEach((el, i) => (el.textContent = values[i]))
  }
  chooser.append(button)
}
chooser.children[3].click()
