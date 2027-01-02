import { mix, smooth } from "@/components/layout/mode-sky/easing";
import {
  applied,
  aroundX,
  aroundY,
  aroundZ,
  combined,
  RADIANS,
  type Mat3,
  type Vec3,
} from "@/components/layout/mode-sky/rotation";
import type { Mode } from "@/domain/content/types";

/**
 * The three galaxies behind the mode heroes (UX3 8.3, DEC-105): what each is
 * made of, how it is turned towards us, and where it stands on the page.
 *
 * Their shapes follow what is known about them. Lengths are in radii of the
 * galaxy's disc, angles in degrees.
 *
 * - **The Milky Way** is a spiral with a bar: arms leave the ends of the bar,
 *   two of them strong. We are inside it and only know it from the side, which
 *   is how it stands at first. Seen from above it is a model: nobody has.
 * - **Andromeda** is tilted 77 degrees from face-on, its north-western side
 *   nearer to us (arXiv 2407.05737), with a ring of young stars half way out
 *   and the companions M32, in front, and M110, behind.
 * - **The Whirlpool** is almost face-on, 21 degrees (arXiv 2502.14989). One of
 *   its two open arms goes on to its companion, NGC 5195, which lies behind it.
 *
 * How far the companions are in front or behind is scaled to fit the page.
 */
export interface Galaxy {
  /** `fade`: over how far the stars thin out. `thickness`: how flat it is. */
  readonly disc: { readonly fade: number; readonly thickness: number };
  /**
   * How crowded the stars are where there are two arms, and where there are
   * four; how narrow the arms are; how tightly they wind; how far from the
   * middle they begin, and in which direction.
   */
  readonly arms: {
    readonly two: number;
    readonly four: number;
    readonly narrow: number;
    readonly winding: number;
    readonly from: number;
    readonly towards: number;
  };
  readonly dust: number;
  readonly ring: { readonly at: number; readonly strength: number; readonly width: number };
  /** `bar` is half its length, or 0 without one. */
  readonly core: {
    readonly size: number;
    readonly flatness: number;
    readonly strength: number;
    readonly bar: number;
  };
  readonly companions: readonly { readonly at: Vec3; readonly size: number }[];
  /** One arm goes on beyond the disc. */
  readonly longArm: boolean;
  /** How it is turned: away from face-on, and then on the page. */
  readonly lean: number;
  readonly roll: number;
  /** How fast its stars go round, and how bright they are. */
  readonly pace: number;
  readonly brightness: number;
}

const NO_RING = { at: 0.5, strength: 0, width: 0.1 };

export const GALAXIES: Record<Mode, Galaxy> = {
  overall: {
    disc: { fade: 0.52, thickness: 0.02 },
    arms: { two: 0.7, four: 0.42, narrow: 1.5, winding: 4.4, from: 0.3, towards: 2.2 },
    dust: 1.3,
    ring: NO_RING,
    core: { size: 0.1, flatness: 0.66, strength: 0.8, bar: 0.31 },
    companions: [],
    longArm: false,
    lean: 88.3,
    roll: 13.5,
    pace: 0.0075,
    brightness: 1.45,
  },
  backend: {
    disc: { fade: 0.36, thickness: 0.019 },
    arms: { two: 0.46, four: 0.16, narrow: 1.3, winding: 7.4, from: 0.2, towards: 0.6 },
    dust: 1.75,
    ring: { at: 0.53, strength: 0.36, width: 0.075 },
    core: { size: 0.1, flatness: 0.72, strength: 0.95, bar: 0 },
    companions: [
      { at: [0.2, 0.209, -0.205], size: 0.016 },
      { at: [-0.035, -0.43, 0.486], size: 0.04 },
    ],
    longArm: false,
    lean: -77,
    roll: -37,
    pace: 0.0075,
    brightness: 1,
  },
  infrastructure: {
    disc: { fade: 0.42, thickness: 0.018 },
    arms: { two: 0.84, four: 0.08, narrow: 1.8, winding: 2.67, from: 0.15, towards: 0.852 },
    dust: 1.7,
    ring: NO_RING,
    core: { size: 0.07, flatness: 0.8, strength: 0.75, bar: 0 },
    companions: [{ at: [0.479, 1.514, 0.276], size: 0.085 }],
    longArm: true,
    lean: 21,
    roll: -12,
    pace: 0.0085,
    brightness: 1,
  },
};

/**
 * The direction in which the arms are, this far from the middle: a spiral that
 * turns by the same angle every time the distance doubles.
 */
export function armAt({ arms }: Galaxy, radius: number): number {
  return arms.towards - arms.winding * Math.log(Math.max(radius, 0.03) / arms.from);
}

/** The Whirlpool's long arm: how far it goes, and how much it opens on the way. */
export const LONG_ARM = { end: 1.52, opens: 0.76 };

export function longArmAt(galaxy: Galaxy, radius: number): number {
  if (radius < 1) return armAt(galaxy, radius);
  const along = Math.min(1, (radius - 1) / (LONG_ARM.end - 1));
  return armAt(galaxy, 1) - LONG_ARM.opens * (1 - (1 - along) ** 1.6);
}

/** How far away the eye is, in radii of the disc. */
export const EYE = 4.2;

/** How far the visitor has turned it: to the side, and up or down. */
export interface Turn {
  readonly x: number;
  readonly y: number;
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Standing {
  readonly face: Mat3;
  /** The middle on the page and the radius of the disc, in pixels. */
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly thickness: number;
  /** 1 seen from above, 0 from the side. */
  readonly open: number;
  /** 0 as it was, 1 once it has been turned well. */
  readonly turned: number;
}

/* Turned, a galaxy takes a little less room, so that all of it stays on the page. */
const PLACES: Record<Mode, (page: Size, turned: number) => { x: number; y: number; size: number }> =
  {
    overall: ({ width, height }, turned) => ({
      x: 0.285 * width,
      y: mix(0.345, 0.4, turned) * height,
      size: mix(0.42, 0.245, turned) * width,
    }),
    backend: ({ width, height }, turned) => ({
      x: 0.745 * width,
      y: 0.47 * height,
      size: mix(0.4, 0.26, turned) * width,
    }),
    infrastructure: ({ width, height }, turned) => ({
      x: mix(0.765, 0.735, turned) * width,
      y: mix(0.6, 0.57, turned) * height,
      size: Math.min(width * 0.215, height * 0.35) * mix(1, 0.8, turned),
    }),
  };

/** How the galaxy of a mode stands on the page, turned this far by the visitor. */
export function standing(mode: Mode, turn: Turn, page: Size): Standing {
  const galaxy = GALAXIES[mode];
  // From the side, a turn to the left or right shows little. It opens the Milky Way as well.
  const pitch = mode === "overall" ? turn.y + Math.abs(turn.x) * 0.8 : turn.y;
  const own = combined(aroundZ(galaxy.roll * RADIANS), aroundX(galaxy.lean * RADIANS));
  // Its near side follows the hand.
  const face = combined(combined(aroundX(-pitch), aroundY(-turn.x)), own);
  const open = Math.abs(face[8]);
  const turned = smooth((Math.hypot(turn.x, pitch) - 0.05) / 0.9);

  return {
    face,
    ...PLACES[mode](page, turned),
    // From the side the Milky Way is drawn thicker than it is, or it would be a line.
    thickness:
      mode === "overall"
        ? mix(0.07, galaxy.disc.thickness, smooth((open - 0.05) / 0.45))
        : galaxy.disc.thickness,
    open,
    turned,
  };
}

/**
 * The Sun: about 26,000 light-years from the middle, of the disc's 50,000, and
 * 28 degrees from the near end of the bar.
 */
const SUN = { radius: 0.53, angle: -28 * RADIANS };

/** Where the Sun is on the page, and how well it can be pointed at: only from above. */
export function sunOnPage(turn: Turn, page: Size): { x: number; y: number; shown: number } {
  const { face, x, y, size, open, turned } = standing("overall", turn, page);
  const angle = GALAXIES.overall.arms.towards + SUN.angle;
  const at = applied(face, [Math.cos(angle) * SUN.radius, Math.sin(angle) * SUN.radius, 0]);
  const near = EYE / (EYE + at[2]);

  return {
    x: x + at[0] * near * size,
    y: y - at[1] * near * size,
    shown: smooth((open - 0.3) / 0.25) * turned,
  };
}
