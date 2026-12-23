import type { Metadata, Viewport } from 'next'
import { Alfa_Slab_One, Atkinson_Hyperlegible } from 'next/font/google'
import { Providers } from '@/components/providers'
import './globals.css'

const poster = Alfa_Slab_One({ weight: '400', subsets: ['latin'], variable: '--font-poster' })
const body = Atkinson_Hyperlegible({
  weight: ['400', '700'],
  subsets: ['latin'],
  variable: '--font-body',
})

const title = 'Forge OS: coding interview practice, one day at a time'
const description =
  'Tells you which problem to solve today, brings back the ones you would forget, and fits it all in before your interview.'

export const metadata: Metadata = {
  metadataBase: new URL('https://forge-app-sps-exe.vercel.app'),
  title: { default: title, template: '%s | Forge OS' },
  description,
  openGraph: { title, description, type: 'website' },
  twitter: { card: 'summary_large_image' },
}

export const viewport: Viewport = { themeColor: '#23161a' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${poster.variable} ${body.variable}`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
