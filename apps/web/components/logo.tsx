import Link from 'next/link'

/** An anvil with a hot bar on it, stamped on a red plate. The same drawing is in app/icon.svg. */
export const Mark = ({ className = 'size-9' }: { className?: string }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden>
    <rect width="48" height="48" rx="11" fill="#cf2e14" />
    <path fill="#ffcb3d" d="M14 9h26v7H14z" />
    <path fill="#fff4de" d="M5 19h37v8h-6c-5 1-7 5-5 8h5v5H14v-5h5c2-5-1-7-6-8-4-1-7-4-8-8z" />
  </svg>
)

export const Logo = ({ href = '/' }: { href?: string }) => (
  <Link href={href} className="flex min-h-11 items-center gap-2.5" aria-label="Forge OS">
    <Mark />
    <span className="font-poster whitespace-nowrap text-[1.45rem] font-black uppercase leading-none tracking-wide min-[360px]:text-[1.7rem]">
      Forge<span className="text-straw"> OS</span>
    </span>
  </Link>
)
