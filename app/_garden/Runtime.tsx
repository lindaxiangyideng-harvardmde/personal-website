'use client'
import { staticView } from '../../garden/static-view.js'
import { useEffect } from 'react'

/** Start the exhibit after hydration. Normal anchor navigation gives each
 * page a fresh document and keeps long-lived GPU objects out of React. */
export default function Runtime({
  entry,
  revision = '',
}: {
  entry: 'entry' | 'reader'
  revision?: string
}) {
  useEffect(() => {
    if (document.querySelector('script[data-garden-runtime]')) return
    const script = document.createElement('script')
    script.type = 'module'
    script.src = '/garden/runtime/' + entry + '.js' + revision
    script.dataset.gardenRuntime = entry
    if (entry === 'entry') script.onerror = () => staticView('Entrance script failed to load')
    document.body.appendChild(script)
  }, [entry, revision])
  return null
}
