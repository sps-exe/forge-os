import type { Config } from 'tailwindcss'
import { COLORS } from './lib/colors'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: COLORS,
      fontFamily: {
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
        poster: ['var(--font-poster)', 'Impact', 'sans-serif'],
      },
    },
  },
}

export default config
