import { notFound, redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { bySlug, route, type Key } from '../../../garden/catalog'
import { Footer, Masthead, Styles } from '../../_garden/Reader'
import Runtime from '../../_garden/Runtime'
import Haven from '../../_garden/cases/haven.html?raw'
import Crease from '../../_garden/cases/crease.html?raw'
import ALAN from '../../_garden/cases/alan.html?raw'
import MAS from '../../_garden/cases/mas.html?raw'
import Museum from '../../_garden/cases/museum.html?raw'
import Analytics from '../../_garden/cases/analytics.html?raw'
import Mycelium from '../../_garden/cases/mycelium.html?raw'
import Biochar from '../../_garden/cases/biochar.html?raw'
import Proxy from '../../_garden/cases/proxy.html?raw'
import Lens from '../../_garden/cases/lens.html?raw'
import Conflict from '../../_garden/cases/conflict.html?raw'
import Intertwined from '../../_garden/cases/intertwined.html?raw'
import Hope from '../../_garden/cases/hope.html?raw'

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ exhibit?: string }> }
const content: Record<Key, string> = {
  Haven,
  Crease,
  ALAN,
  MAS,
  Museum,
  Analytics,
  Mycelium,
  Biochar,
  Proxy,
  Lens,
  Conflict,
  Intertwined,
  Hope,
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = bySlug((await params).slug)
  if (!project) return {}
  const [key, , name, year, description] = project
  const title = name + ' — Linda Deng'
  const canonical = route(key)
  return {
    title,
    description: description + ' · ' + year,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      images: [key === 'Analytics' ? '/og.png' : '/garden/media/portraits/' + key + '.webp'],
    },
  }
}
export default async function CaseStudy({ params, searchParams }: Props) {
  const { slug } = await params
  if (slug === 'second-world') redirect('/work')
  const project = bySlug(slug)
  if (!project) notFound()
  const [key, , , , , theme] = project
  const embedded = (await searchParams).exhibit === '1'
  const classes = key === 'Intertwined' ? 'truck-stop' : theme === 'archive' ? key.toLowerCase() : key
  const names = ['detail', ...(theme === 'haven' ? [] : [theme]), 'reading']
  return (
    <>
      <Styles names={names} />
      <div
        id="case"
        data-project={key}
        data-style={theme}
        data-embedded={embedded ? 'true' : 'false'}
        className={classes}
      >
        {!embedded && key !== 'Analytics' && (
          <picture id="portrait">
            <source
              media="(max-aspect-ratio:11/10),(max-width:639px)"
              srcSet={'/garden/media/portraits/' + key + '-phone.webp'}
            />

            <img fetchPriority="high" src={'/garden/media/portraits/' + key + '.webp'} alt="" />
          </picture>
        )}
        <Masthead />
        {/* Only curated local HTML fragments. Scripts and user input never enter these templates. */}
        <main dangerouslySetInnerHTML={{ __html: content[key] }} />
        <Footer item={project} />
      </div>
      <Runtime entry="reader" />
    </>
  )
}
