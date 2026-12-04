import { useRef, useCallback, useEffect } from "react";

/**
 * Animated background hook inspired by Stripe's design.
 * The animated text color (--highlightColor) cycles smoothly through the
 * brand palette taken from the Adobe Color theme.
 */

// Palette from the Adobe Color theme, in the order it should be cycled.
const PALETTE: Array<{ r: number; g: number; b: number }> = [
  { r: 23, g: 38, b: 37 }, // #172625
  { r: 40, g: 64, b: 61 }, // #28403D
  { r: 67, g: 89, b: 87 }, // #435957
  { r: 240, g: 242, b: 242 }, // #F0F2F2
  { r: 47, g: 64, b: 61 }, // #2F403D
];

// 20 steps of 240ms => ~4.8s per color, ~24s for a full palette cycle.
const STEPS_PER_COLOR = 20;

const lerp = (a: number, b: number, t: number) => Math.round(a + (b - a) * t);

/** Color at a given step of the palette cycle, interpolated between swatches. */
export function paletteColor(step: number) {
  const total = PALETTE.length * STEPS_PER_COLOR;
  const t = ((step % total) + total) % total;
  const index = Math.floor(t / STEPS_PER_COLOR);
  const f = (t % STEPS_PER_COLOR) / STEPS_PER_COLOR;
  const from = PALETTE[index];
  const to = PALETTE[(index + 1) % PALETTE.length];
  return `rgb(${lerp(from.r, to.r, f)}, ${lerp(from.g, to.g, f)}, ${lerp(
    from.b,
    to.b,
    f,
  )})`;
}

export function useAnimatedBackground() {
  const counterRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastUpdateRef = useRef(0);

  const animate = useCallback((timestamp: number) => {
    // Update every 240ms
    if (timestamp - lastUpdateRef.current >= 240) {
      counterRef.current += 1;

      // Calculate three hue values offset by 120 degrees
      const hue1 = (0.5 * counterRef.current * 6 + 120) % 360;
      const hue2 = (0.5 * counterRef.current * 6 + 240) % 360;
      const hue3 = (0.5 * counterRef.current * 6 + 360) % 360;

      // Create gradient colors with low saturation and high lightness
      const color1 = `hsl(${hue1}deg, ${40}%, ${96}%)`;
      const color2 = `hsl(${hue2}deg, ${40}%, ${96}%)`;
      const color3 = `hsl(${hue3}deg, ${40}%, ${96}%)`;

      // Create linear gradient
      const gradient = `linear-gradient(20deg, ${color1}, ${color2}, ${color3})`;

      // Animated text color follows the brand palette
      const highlightColor = paletteColor(counterRef.current);
      const fontColor = `hsl(${hue2}deg, 30%, 10%)`;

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
