import { heatColor } from '@/lib/colors'

/** The palest heat cannot be seen on a light card, so the bar starts one step darker. */
const onLight = (heat: number) => heatColor(Math.min(heat, 0.74))

/** Five blocks that cool from left to right: full means just reviewed, blue means it comes back. */
export function HeatBar({ heat, label }: { heat: number; label: string }) {
  const lit = heat <= 0 ? 0 : Math.max(1, Math.round(heat * 5))
  return (
    <span role="img" aria-label={label} title={label} className="flex shrink-0 gap-1">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className="column border-ink h-7 w-3.5 rounded-md border-[3px]"
          style={
            {
              '--i': i * 3,
              background: i < lit ? onLight(heat) : lit ? 'transparent' : heatColor(0),
            } as React.CSSProperties
          }
        />
      ))}
    </span>
  )
}
