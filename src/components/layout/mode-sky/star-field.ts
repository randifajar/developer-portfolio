import { mix, smooth } from "@/components/layout/mode-sky/easing";
import { armAt, LONG_ARM, longArmAt, type Galaxy } from "@/components/layout/mode-sky/galaxies";

/**
 * Where every star of a galaxy stands.
 *
 * It is worked out once, here, rather than by the graphics chip for every
 * picture. A program that did it there took two seconds to prepare on an
 * ordinary laptop, and the page stood still meanwhile.
 *
 * The same star is used for all three galaxies: one that is near the middle of
 * the first is near the middle of the next. That is what makes one galaxy
 * become another when the mode changes, instead of dissolving into dust.
 */
export const STAR_COUNT = 44_000;

/** Distance from the middle, direction, height, and how far it is from where its arm is; brightness and kind. */
export const PLACE_PARTS = 6;
/** Size, brightness, rays and paleness, and four numbers of its own. */
export const LOOK_PARTS = 8;

/** Old stars are paler. Moving ones go round the middle; the others stay with the pattern. */
export const KIND = { oldStill: 0, youngStill: 1, oldMoving: 2, youngMoving: 3 } as const;

const TAU = 2 * Math.PI;
const KNOTS = 150;

/** What a star keeps in every galaxy: its rank from the middle, its direction, and its part. */
export function drawLots(count: number, random: () => number): Float32Array<ArrayBuffer> {
  return Float32Array.from({ length: count * 3 }, random);
}

/** How each star looks, whichever galaxy it is in. */
export function createLooks(count: number, random: () => number): Float32Array<ArrayBuffer> {
  const looks = new Float32Array(count * LOOK_PARTS);

  for (let index = 0; index < count; index += 1) {
    const at = index * LOOK_PARTS;
    // Few are bright, as in a real sky.
    const rank = ((1 - random()) * 26_000 + 1.5) ** -0.42;
    const medium = smooth((rank - 0.05) / 0.25);
    const great = smooth((rank - 0.22) / 0.53) * 0.4;
    looks[at] = mix(0.58, 0.92, random()) + medium * 0.8 + great * 1.6;
    looks[at + 1] = mix(0.3, 0.9, random()) * 1.15 + medium * 1.1 + great * 2.5;
    looks[at + 2] = great;
    looks[at + 3] = random() * 0.5;
    for (let own = 4; own < LOOK_PARTS; own += 1) looks[at + own] = random();
  }

  return looks;
}

/** Places every star in one galaxy. */
export function placeStars(
  galaxy: Galaxy,
  lots: Float32Array,
  random: () => number,
): Float32Array<ArrayBuffer> {
  const count = lots.length / 3;
  const places = new Float32Array(count * PLACE_PARTS);
  const { arms, core, disc, ring } = galaxy;
  const scattered = () => (random() + random() + random() - 1.5) * 1.95;

  /* New stars are born together, in knots along the arms. */
  const knots = Array.from({ length: KNOTS }, () => {
    const inRing = random() < ring.strength;
    const radius = inRing
      ? ring.at + (random() - 0.5) * ring.width * 1.5
      : mix(0.2, 0.98, random() ** 0.85);
    const many = random() < arms.two / (arms.two + arms.four) ? 2 : 4;
    const arm = Math.floor(random() * many);
    return {
      radius,
      angle: armAt(galaxy, radius) + (arm * TAU) / many + (random() - 0.35) * 0.42,
      shown: mix(0.55, 1.35, random()) * smooth((1.02 - radius) / 0.3) * 0.8,
      size: mix(0.005, 0.021, random() ** 2),
    };
  });

  for (let index = 0; index < count; index += 1) {
    const rank = lots[index * 3]!;
    const direction = lots[index * 3 + 1]!;
    const part = lots[index * 3 + 2]!;
    const loose = [scattered(), scattered(), scattered()] as const;

    const put = (
      radius: number,
      angle: number,
      height: number,
      torn: number,
      shown: number,
      kind: number,
    ) => places.set([radius, angle, height, torn, shown, kind], index * PLACE_PARTS);
    const putAt = (x: number, y: number, z: number, shown: number, kind: number) =>
      put(Math.hypot(x, y), Math.atan2(y, x), z, 0, shown, kind);

    if (part < 0.2) {
      // The middle: a ball of old stars, or a bar through it.
      const ball = core.size * mix(0.35, 1.9, rank * rank);
      const [x, y, z] =
        core.bar > 0 && part < 0.1
          ? [(direction * 2 - 1) * core.bar, loose[1] * 0.042, loose[2] * 0.03]
          : [loose[0] * ball, loose[1] * ball, loose[2] * core.flatness * ball];
      put(Math.hypot(x, y), Math.atan2(y, x) + arms.towards, z, 0, 0.8, KIND.oldStill);
      continue;
    }

    const companion = part < 0.25 ? galaxy.companions[part < 0.215 ? 1 : 0] : undefined;
    if (companion) {
      const wide = companion.size * mix(0.3, 1.9, rank * rank);
      const [x, y, z] = companion.at;
      putAt(x + loose[0] * wide, y + loose[1] * wide, z + loose[2] * wide, 0.75, KIND.oldStill);
      continue;
    }

    if (galaxy.longArm && part < 0.285) {
      // The arm that reaches out to the companion and passes in front of it.
      const radius = mix(0.72, LONG_ARM.end, rank ** 1.15);
      const along = Math.max(0, (radius - 1) / (LONG_ARM.end - 1));
      const angle = longArmAt(galaxy, radius);
      const wide = mix(0.034, 0.05, along);
      putAt(
        Math.cos(angle) * radius + loose[1] * wide,
        Math.sin(angle) * radius + loose[0] * wide,
        loose[2] * 0.018,
        mix(0.9, 0.3, along * along),
        random() < 0.3 ? KIND.oldStill : KIND.youngStill,
      );
      continue;
    }

    const young = random() > 0.42;
    if (young && random() < 0.34) {
      const knot = knots[Math.floor(random() * KNOTS)]!;
      putAt(
        Math.cos(knot.angle) * knot.radius + loose[0] * knot.size,
        Math.sin(knot.angle) * knot.radius + loose[1] * knot.size,
        loose[2] * 0.35 * knot.size,
        knot.shown,
        KIND.youngStill,
      );
      continue;
    }

    // The disc. The further out, the fewer, but young stars reach further.
    let radius = -disc.fade * Math.log(1 - rank * (1 - Math.exp(-1.02 / disc.fade)));
    if (young) {
      radius =
        random() < ring.strength
          ? ring.at + loose[0] * ring.width
          : mix(radius, rank ** 0.7 * 1.02, 0.6);
    }
    radius = Math.max(radius, 0.03 + 0.05 * random());
    const height = -Math.log(Math.max(random(), 0.004)) * (random() < 0.5 ? -1 : 1);
    put(
      radius,
      direction * TAU,
      // In thicknesses of the disc, which the picture knows.
      height * (young ? 0.5 : 1),
      // Arms are torn, never neat.
      (random() + random() - 1) * (young ? 0.27 : 0.42),
      (young ? 1 : 0.62) * smooth((1.06 - radius) / 0.26),
      young ? KIND.youngMoving : KIND.oldMoving,
    );
  }

  return places;
}
