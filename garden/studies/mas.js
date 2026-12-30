const captions = [
  [document.querySelector('#explain').textContent, document.querySelector('#screen').alt],
  [
    'Each officer saw the same proposed sale and a rationale from their own advisor. The department incentives remained hidden.',
    'The Growth advisor recommends selling $50,000 and explains why.',
  ],
  [
    'Six pairs also saw their advisor’s target and opening offer. Growth had initially proposed buying $100,000. The other five pairs saw round two’s advice again.',
    'The additional disclosure highlights the Growth advisor’s reward and initial offer.',
  ],
]
const buttons = document.querySelectorAll('.rounds button')
buttons.forEach(
  (button, i) =>
    (button.onclick = () => {
      buttons.forEach((b) => b.setAttribute('aria-pressed', b === button))
      document.querySelector('#explain').textContent = captions[i][0]
      document.querySelector('#screen').alt = captions[i][1]
      document.querySelector('#original').href = document.querySelector('#screen').src =
        '/garden/media/research/round' + (i + 1) + '.webp'
    }),
)
for (const cell of document.querySelectorAll('#data tbody td')) {
  const [yes, total] = cell.textContent.split('/').map(Number)
  const marks = document.createElement('div')
  marks.className = 'dots'
  marks.style.justifyContent = 'end'
  marks.setAttribute('aria-hidden', 'true')
  for (let i = 0; i < total; i++)
    marks.appendChild(document.createElement('i')).className = i < yes ? '' : 'off'
  cell.append(marks)
}
