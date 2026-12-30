;(() => {
  const $ = (q) => document.querySelector(q)
  const photo = document.createElement('img')
  $('#model').replaceWith(photo)
  $('#paper .row p').textContent = 'Move between three stills from the folding demonstration.'
  $('.actions').remove()
  const range = $('.track input')
  range.max = 2
  range.step = 1
  const explain = [
    ['Flat', 'A sheet of separate notes.'],
    ['Halfway', 'The left section rises while a second section folds across it.'],
    ['Folded', 'Two paper prisms meet. The projected question falls on the upright face.'],
  ]
  function update() {
    const n = +range.value,
      [name, note] = explain[n]
    photo.src = '/garden/media/portraits/Fold' + n * 500 + '.jpg'
    photo.alt = note
    $('#phase').textContent = 'Fold study · 0' + (n + 1)
    $('#phrase').textContent = name
    $('#response').textContent = note
    $('#playFold').textContent = n === 2 ? 'Reset' : 'Next'
    range.setAttribute('aria-valuetext', name)
  }
  range.oninput = update
  $('#playFold').onclick = () => {
    range.value = (Number(range.value) + 1) % 3
    update()
  }
  update()
})()
