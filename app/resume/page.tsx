/* eslint-disable @next/next/no-html-link-for-pages -- Full document visits release the WebGL runtime. The in-place reader intercepts its own links. */
import { Styles, Masthead } from '../_garden/Reader'
export const metadata = { title: 'Résumé & contact — Linda Deng' }
export default function Contact() {
  return (
    <>
      <Styles names={['detail', 'pages', 'reading']} />
      <Masthead />
      <main className="contact">
        <div className="eyebrow">Harvard&#x2002; /&#x2002; Master in Design Engineering</div>
        <h1>Linda Deng</h1>
        <p className="question">
          I design AI products, tangible interfaces and experiments that help people see how a system
          works.
        </p>
        <p>For a current résumé, please get in touch.</p>
        <a className="cta" href="mailto:linda_deng@mde.harvard.edu?subject=R%C3%A9sum%C3%A9%20request">
          linda_deng@mde.harvard.edu&#x2002;↗
        </a>
      </main>
      <footer>
        <a href="/work">← Project index</a>
        <a href="/">Sun Garden ↗</a>
      </footer>
    </>
  )
}
