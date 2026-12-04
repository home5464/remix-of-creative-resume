import { useRef, useCallback, useEffect } from "react";

/**
 * Animated background hook inspired by Stripe's design.
 * The animated text color (--highlightColor) blends continuously through the
 * four dark swatches of the brand palette taken from the Adobe Color theme.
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

// Seconds spent on each swatch => a full text cycle takes ~19s.
const COLOR_SECONDS = 4.8;

// The background drifts so slowly that updating it a few times per second is
// plenty; the text color is refreshed on every animation frame instead.
const BACKGROUND_UPDATE_MS = 90;

type RGB = { r: number; g: number; b: number };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Ease in/out so the color rests on a swatch before blending into the next.
const smoothstep = (t: number) => t * t * (3 - 2 * t);

const mix = (a: RGB, b: RGB, t: number): RGB => ({
  r: Math.round(lerp(a.r, b.r, t)),
  g: Math.round(lerp(a.g, b.g, t)),
  b: Math.round(lerp(a.b, b.b, t)),
});

const toRgb = (c: RGB) => `rgb(${c.r}, ${c.g}, ${c.b})`;

/** Fractional position in the palette cycle, 0 .. PALETTE.length. */
function palettePosition(elapsed: number) {
  const total = PALETTE.length * COLOR_SECONDS;
  return (((elapsed % total) + total) % total) / COLOR_SECONDS;
}

/** Color at a fractional position of the palette cycle, eased between swatches. */
export function paletteColorAt(position: number): RGB {
  const index = Math.floor(position) % PALETTE.length;
  const next = (index + 1) % PALETTE.length;
  return mix(PALETTE[index], PALETTE[next], smoothstep(position - index));
}

/**
 * Background gradient stop: the near-white swatch tinted toward a palette
 * color. Both the tint strength and the tinted color drift continuously.
 */
function backgroundStop(position: number, elapsed: number, index: number) {
  const phase = elapsed * 0.12 + (index * 2 * Math.PI) / 3;
  // Keep the tint very light so #F0F2F2 stays clearly visible as the base tone.
  const weight = 0.07 * (0.5 + 0.5 * Math.sin(phase));
  const base = Math.floor(position) % PALETTE.length;
  const tint = mix(
    PALETTE[(base + index) % PALETTE.length],
    PALETTE[(base + index + 1) % PALETTE.length],
    smoothstep(position - Math.floor(position)),
  );
  return toRgb(mix(LIGHT, tint, weight));
}

export function useAnimatedBackground() {
  const startRef = useRef<number | null>(null);
  const lastBackgroundRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  const animate = useCallback((timestamp: number) => {
    if (startRef.current === null) {
      startRef.current = timestamp;
      document.body.style.setProperty("--fontColor", "hsl(190deg, 30%, 10%)");
    }

    const elapsed = (timestamp - startRef.current) / 1000;
    const position = palettePosition(elapsed);
    const { body } = document;

    // Animated text color: blended on every frame, so there are no visible steps.
    body.style.setProperty("--highlightColor", toRgb(paletteColorAt(position)));

    // Background gradient: refreshed a few times per second.
    if (timestamp - lastBackgroundRef.current >= BACKGROUND_UPDATE_MS) {
      const color1 = backgroundStop(position, elapsed, 0);
      const color2 = backgroundStop(position, elapsed, 1);
      const color3 = backgroundStop(position, elapsed, 2);

      body.style.backgroundImage = `linear-gradient(20deg, ${color1}, ${color2}, ${color3})`;
      body.style.setProperty("--artForeground", color2);
      lastBackgroundRef.current = timestamp;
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
