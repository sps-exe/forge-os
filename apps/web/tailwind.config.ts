import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        page: '#ffc93c',
        dip: '#ffe08a',
        ink: '#23161a',
        soft: '#5c3d12',
        brick: '#8c2f2b',
        soot: '#5a1d1f',
        ember: '#f0562b',
        flame: '#ffb020',
        steel: '#ccd6d9',
      },
      fontFamily: {
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
        poster: ['var(--font-poster)', 'Rockwell', 'serif'],
      },
    },
  },
}

export default config
