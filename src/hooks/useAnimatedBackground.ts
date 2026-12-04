import { useRef, useCallback, useEffect } from "react";

/**
 * Animated background hook inspired by Stripe's design.
 * The animated text color (--highlightColor) cycles smoothly through the four
 * dark swatches of the brand palette taken from the Adobe Color theme.
 * The near-white swatch (#F0F2F2) is reserved for the background gradient.
 */

// Text palette: the four dark swatches of the Adobe Color theme, in cycle order.
const PALETTE: Array<{ r: number; g: number; b: number }> = [
  { r: 23, g: 38, b: 37 }, // #172625
  { r: 40, g: 64, b: 61 }, // #28403D
  { r: 67, g: 89, b: 87 }, // #435957
  { r: 47, g: 64, b: 61 }, // #2F403D
];

// The near-white swatch, used only as the base tone of the background gradient.
const LIGHT = { r: 240, g: 242, b: 242 }; // #F0F2F2

// 20 steps of 240ms => ~4.8s per color, ~19.2s for a full text cycle.
const STEPS_PER_COLOR = 20;

const lerp = (a: number, b: number, t: number) => Math.round(a + (b - a) * t);

const mix = (
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number },
  t: number,
) => ({
  r: lerp(a.r, b.r, t),
  g: lerp(a.g, b.g, t),
  b: lerp(a.b, b.b, t),
});

const toRgb = (c: { r: number; g: number; b: number }) =>
  `rgb(${c.r}, ${c.g}, ${c.b})`;

/** Color at a given step of the text cycle, interpolated between swatches. */
export function paletteColor(step: number) {
  const total = PALETTE.length * STEPS_PER_COLOR;
  const t = ((step % total) + total) % total;
  const index = Math.floor(t / STEPS_PER_COLOR);
  const f = (t % STEPS_PER_COLOR) / STEPS_PER_COLOR;
  const from = PALETTE[index];
  const to = PALETTE[(index + 1) % PALETTE.length];
  return toRgb(mix(from, to, f));
}

/**
 * Background gradient stop: the near-white swatch tinted toward a palette
 * color. The tint strength drifts slowly so the background keeps breathing.
 */
function backgroundStop(step: number, index: number) {
  const phase = step * 0.02 + (index * 2 * Math.PI) / 3;
  const weight = 0.08 + 0.14 * (0.5 + 0.5 * Math.sin(phase)); // 8%..22%
  const color = PALETTE[(Math.floor(step / STEPS_PER_COLOR) + index) % PALETTE.length];
  return toRgb(mix(LIGHT, color, weight));
}

export function useAnimatedBackground() {
  const counterRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastUpdateRef = useRef(0);

  const animate = useCallback((timestamp: number) => {
    // Update every 240ms
    if (timestamp - lastUpdateRef.current >= 240) {
      counterRef.current += 1;
      const step = counterRef.current;

      // Background: the light swatch, tinted toward the dark palette colors
      const color1 = backgroundStop(step, 0);
      const color2 = backgroundStop(step, 1);
      const color3 = backgroundStop(step, 2);
      const gradient = `linear-gradient(20deg, ${color1}, ${color2}, ${color3})`;

      // Animated text color follows the four dark swatches
      const highlightColor = paletteColor(step);
      const fontColor = `hsl(190deg, 30%, 10%)`;

      // Update CSS variables on body
      const { body } = document;
      body.style.backgroundImage = gradient;
      body.style.setProperty("--fontColor", fontColor);
      body.style.setProperty("--artForeground", color2);
      body.style.setProperty("--highlightColor", highlightColor);

      lastUpdateRef.current = timestamp;
    }

    rafRef.current = requestAnimationFrame(animate);
  }, []);

  useEffect(() => {
    // Start animation
    rafRef.current = requestAnimationFrame(animate);

    // Cleanup on unmount
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [animate]);
}
