import { Styles, Masthead, Index } from '../_garden/Reader'
export const metadata = {
  title: 'Project index — Linda Deng',
  description: 'All projects in Sun Garden, from AI research to architecture.',
}
export default function WorkIndex() {
  return (
    <>
      <Styles names={['detail', 'catalog', 'pages', 'reading']} />
      <Masthead />
      <main>
        <Index />
      </main>
    </>
  )
}
