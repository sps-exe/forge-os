/**
 * Blued steel and glowing iron. Steel turns this blue when a smith heats it to about 300 °C, and hot
 * iron goes from pale yellow to red as it cools. The two sit on opposite sides of the colour wheel,
 * so anything hot stands out: warm means "now", blue means "resting".
 */
export const COLORS = {
  blue: '#1d3fa5',
  deep: '#16307f',
  ink: '#0e1c4d',
  chalk: '#fff4de',
  straw: '#ffcb3d',
  flame: '#ff8f2e',
  red: '#cf2e14',
  sky: '#b9ccff',
}

/** From just struck to cold. */
export const HEAT = ['#fff0a3', '#ffcb3d', '#ff8f2e', '#e8431f', '#6f8fe8']

export const heatColor = (heat: number) =>
  heat <= 0 ? HEAT[4]! : HEAT[Math.min(3, Math.floor((1 - heat) * 4))]!
