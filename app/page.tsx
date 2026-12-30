import { revision } from '../garden/runtime-version.json'
import { Index, Styles } from './_garden/Reader'
import Runtime from './_garden/Runtime'
import entry from './_garden/templates/entry.html?raw'
import study from './_garden/templates/arrival.html?raw'
import dock from './_garden/templates/compare.html?raw'
import { bySlug } from '../garden/catalog'

export default async function Garden({
  searchParams,
}: {
  searchParams: Promise<{ portrait?: string; arrival?: string }>
}) {
  const { portrait, arrival } = await searchParams
  const closeUp = portrait ? bySlug(portrait)?.[0] : undefined
  // Use Dew at the local entrance, leaving portraits and explicit controls untouched.
  const preview = !portrait && arrival === 'compare'
  const mode = ['dew', 'drawing', 'ink'].find((name) => name === arrival)
  const effect = !portrait && (preview || !arrival ? 'dew' : mode)
  const stills = effect ? '/garden/arrivals/stills/' : '/garden/scene/'
  const html = effect
    ? entry.replace(
        '</canvas>',
        '</canvas>' + study.replace('__STUDY__', effect).replace('__VERSION__', revision),
      ) + (preview ? dock : '')
    : entry
  return (
    <>
      <Styles
        revision={revision}
        names={['garden', 'catalog', 'mobile', ...(effect ? ['arrival'] : [])]}
      />
      <link rel="modulepreload" href={'/garden/runtime/entry.js' + revision} />
      {!closeUp && (
        <picture className="entryStill" data-bay={effect === 'dew' ? '' : undefined}>
          {effect === 'dew' && (
            <source
              media="(min-width:640px) and (aspect-ratio > 11/10)"
              srcSet={stills + 'bay.webp'}
            />
          )}
          <source
            media="(max-width: 600px) and (orientation:portrait)"
            srcSet={stills + 'tall.webp?court=3'}
          />
          <source media="(max-aspect-ratio:11/10)" srcSet={stills + 'tablet.webp?court=3'} />

          <img fetchPriority="high" src={stills + 'wide.webp?court=3'} alt="" />
        </picture>
      )}
      {/* The trusted template is part of this source tree. No query or user data enters it. */}
      <div id="conservatory" data-portrait={closeUp} dangerouslySetInnerHTML={{ __html: html }} />
      <dialog id="guide" className="library" aria-labelledby="garden-index">
        <Index embedded />
      </dialog>
      {effect && <script async src={'/garden/runtime/arrival.js' + revision} />}
      <Runtime revision={revision} entry="entry" />
    </>
  )
}
