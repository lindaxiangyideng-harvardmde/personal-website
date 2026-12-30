import type { Metadata } from 'next'

const title = 'Linda Deng — AI Product Manager & Designer'
const description =
  'Explore AI products, tangible interfaces, research and architecture in Linda Deng’s Sun Garden.'
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' }
export const metadata: Metadata = {
  title,
  description,
  metadataBase: new URL('https://lindaxiangyideng.com'),
  openGraph: { title, description, images: ['/garden/scene/wide.webp'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/garden/scene/wide.webp'] },
  icons: { icon: '/favicon.svg', shortcut: '/favicon.svg' },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body id="top" data-type="C">
        {children}
      </body>
    </html>
  )
}
