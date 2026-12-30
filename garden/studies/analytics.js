const weeks = [
  [1200, 930, 'The remaining 270 is 22.5% of revenue.'],
  [900, 972, 'Payments exceed revenue by 72. A monthly total could hide this loss.'],
  [0, 60, 'With zero revenue there is no denominator. Showing 0% would suggest a break-even week.'],
]
const choices = document.querySelectorAll('.ledger button')
choices.forEach(
  (button, i) =>
    (button.onclick = () => {
      choices.forEach((b) => b.setAttribute('aria-pressed', b === button))
      const [revenue, payment, note] = weeks[i],
        profit = revenue - payment
      document
        .querySelectorAll('.ledger dd')
        .forEach((el, k) => (el.textContent = [revenue, payment, profit][k].toLocaleString('en-US')))
      document.querySelector('.margin strong').textContent = revenue
        ? ((100 * profit) / revenue).toFixed(1) + '%'
        : 'Unavailable'
      document.querySelector('#why').textContent = note
    }),
)
choices[0].click()
