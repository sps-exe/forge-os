import Link from 'next/link'

export const Logo = ({ href = '/' }: { href?: string }) => (
  <Link href={href} className="font-poster flex min-h-11 items-center gap-2 text-xl">
    <svg viewBox="4 9 24 15" className="h-5" aria-hidden>
      <path fill="currentColor" d="M4 9h24v5h-4c-3 1-4 3-3 5h3v5H9v-5h3c1-3-1-4-3-5-3 0-4-2-5-5z" />
    </svg>
    Forge OS
  </Link>
)
