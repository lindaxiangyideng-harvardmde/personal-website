/* eslint-disable @next/next/no-html-link-for-pages -- Full document visits release the WebGL runtime. The in-place reader intercepts its own links. */
import { sections, route, exhibits, type Project } from '../../garden/catalog'

export function Fonts() {
  return (
    <>
      {['dm-sans-latin-wght-normal', 'cormorant-garamond-latin-wght-normal'].map((name) => (
        <link
          key={name}
          rel="preload"
          href={'/garden/fonts/' + name + '.woff2'}
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      ))}
    </>
  )
}

export function Styles({ names, revision = '' }: { names: string[]; revision?: string }) {
  return (
    <>
      <Fonts />
      {names.map((name) => (
        <link
          key={name}
          rel="stylesheet"
          href={'/garden/runtime/' + name + '.css' + revision}
          precedence="folio"
        />
      ))}
    </>
  )
}

export function Masthead() {
  return (
    <header>
      <nav>
        <a className="brand garden" href="/" aria-label="Linda Deng — Sun Garden">
          <svg
            viewBox="0 0 32 32"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            aria-hidden="true"
          >
            <path d="M2 30V2H30V30M8 30V8H24V30M14 30V14H18V30" />
          </svg>
          Linda Deng
        </a>
        <a href="/" className="garden">
          ← Garden
        </a>
      </nav>
      <nav>
        <a href="/work" className="list">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <path d="M3 6h1m5 0h12M3 12h1m5 0h12M3 18h1m5 0h12" />
          </svg>
          List
        </a>
        <a href="/resume" target="_blank" rel="noopener">
          Résumé
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          >
            <path d="M4 16 16 4H5m11 0v11" />
          </svg>
        </a>
      </nav>
    </header>
  )
}

export function Index({ embedded = false }: { embedded?: boolean }) {
  const Heading = embedded ? 'h2' : 'h1'
  function shelf(i: number) {
    const { id, label, items } = sections[i]
    return (
      <section className="shelf" id={id}>
        <h3>{label}</h3>
        {items.map(([key, slug, title, year, note]) => (
          <a key={slug} href={'/work/' + slug} data-project={key}>
            <span>{title}</span>
            <time>{year}</time>
            <em>{note}</em>
          </a>
        ))}
      </section>
    )
  }
  return (
    <div className="catalog">
      <div className="catalogHead">
        <Heading id="garden-index">Project index</Heading>
        {embedded ? (
          <form method="dialog">
            <button aria-label="Close project index">Garden&#x2002;×</button>
          </form>
        ) : (
          <a className="enterGarden" href="/">
            Enter the garden&#x2002;↗
          </a>
        )}
      </div>
      <div className="columns">
        <div>
          {shelf(0)}
          {shelf(1)}
        </div>
        <div>
          {shelf(2)}
          <section className="shelf">
            <h3>Professional architecture</h3>
            <a className="standOnly" href="/?stand=lucas">
              <span>Lucas Museum of Narrative Art</span>
              <em>View the study model in the garden →</em>
            </a>
          </section>
        </div>
      </div>
    </div>
  )
}
export function Footer({ item }: { item: Project }) {
  const next = exhibits[(exhibits.indexOf(item) + 1) % exhibits.length]
  return (
    <footer>
      <a className="garden" href="/">
        ← Garden
      </a>
      <a href="#top">Top ↑</a>
      <a id="following" href={route(next[0])} data-project={next[0]}>
        <small>Next</small> {next[2]}&#x2002;→
      </a>
    </footer>
  )
}
