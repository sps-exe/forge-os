import type { Metadata, Viewport } from 'next'
import { Atkinson_Hyperlegible, Big_Shoulders } from 'next/font/google'
import { Providers } from '@/components/providers'
import './globals.css'

const poster = Big_Shoulders({
  weight: '900',
  subsets: ['latin'],
  variable: '--font-poster',
  adjustFontFallback: false,
})
const body = Atkinson_Hyperlegible({
  weight: ['400', '700'],
  subsets: ['latin'],
  variable: '--font-body',
})

const title = 'Forge OS: coding interview practice, one link a day'
const description =
  'One coding problem to solve today, brought back just before you forget it, until your interview.'

export const metadata: Metadata = {
  metadataBase: new URL('https://forge-app-sps-exe.vercel.app'),
  title: { default: title, template: '%s | Forge OS' },
  description,
  openGraph: { title, description, type: 'website' },
  twitter: { card: 'summary_large_image' },
}

export const viewport: Viewport = { themeColor: '#0e1c4d' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${poster.variable} ${body.variable}`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
