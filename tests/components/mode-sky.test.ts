import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SKY_CAPTIONS, SKY_QUERY } from "@/components/layout/mode-sky/captions";
import { createDisturbance } from "@/components/layout/mode-sky/disturbance";
import { createRandom } from "@/components/layout/mode-sky/easing";
import { GALAXIES, standing, sunOnPage } from "@/components/layout/mode-sky/galaxies";
import {
  createGesture,
  HOLD_AFTER,
  TURN_AFTER,
  type GestureActions,
} from "@/components/layout/mode-sky/gesture";
import { siderealTime, skyOnPage, unpackRealStars } from "@/components/layout/mode-sky/night-sky";
import { applied, RADIANS, type Mat3, type Vec3 } from "@/components/layout/mode-sky/rotation";
import { drawLots, KIND, PLACE_PARTS, placeStars } from "@/components/layout/mode-sky/star-field";
import { MODES } from "@/domain/content/types";

/**
 * The sky behind the mode heroes, in the parts that can be calculated without a
 * browser (UX3 8.3, DEC-105). e2e/mode-sky.spec.ts looks at it on a real page.
 */

const PAGE = { width: 1440, height: 900 };
const AT_REST = { x: 0, y: 0 };

/** The other way round: what is turned into this direction? */
const unapplied = (m: Mat3, [x, y, z]: Vec3): Vec3 => [
  m[0] * x + m[1] * y + m[2] * z,
  m[3] * x + m[4] * y + m[5] * z,
  m[6] * x + m[7] * y + m[8] * z,
];

describe("where the sky can show", () => {
  it("is the same for the scripts as for the stylesheet", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const variant = css.match(/@custom-variant sky \{\s*@media ([^{]+?)\s*\{/);

    expect(variant?.[1]).toBe(SKY_QUERY);
  });

  it("has a caption for every mode", () => {
    for (const mode of MODES) expect(SKY_CAPTIONS[mode].length).toBeGreaterThan(10);
  });
});

describe("the real stars", () => {
  const stars = unpackRealStars();

  // Right ascension and declination (J2000) in degrees, and visual magnitude.
  const KNOWN = [
    ["Sirius", 101.287, -16.716, -1.46],
    ["Canopus", 95.988, -52.696, -0.74],
    ["Vega", 279.235, 38.784, 0.03],
    ["Rigel", 78.634, -8.202, 0.13],
    ["Acrux", 186.65, -63.099, 0.77],
    ["Polaris", 37.955, 89.264, 1.98],
  ] as const;

  it("are all there", () => {
    expect(stars.length / 4).toBe(8034);
    expect(stars.every(Number.isFinite)).toBe(true);
  });

  it.each(KNOWN)(
    "have %s where it is, and as bright",
    (_name, ascension, declination, magnitude) => {
      const [a, d] = [ascension * RADIANS, declination * RADIANS];
      const direction = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
      let nearest = { apart: Infinity, magnitude: NaN };

      for (let at = 0; at < stars.length; at += 4) {
        const cosine = direction.reduce((sum, part, axis) => sum + part * stars[at + axis]!, 0);
        const apart = Math.acos(Math.min(1, cosine)) / RADIANS;
        if (apart < nearest.apart) nearest = { apart, magnitude: stars[at + 3]! };
      }

      expect(nearest.apart).toBeLessThan(0.1);
      expect(Math.abs(nearest.magnitude - magnitude)).toBeLessThan(0.3);
    },
  );
});

describe("the sky over Yogyakarta", () => {
  it("keeps sidereal time", () => {
    // 280.46 degrees in Greenwich at noon on 1 January 2000, by definition.
    const noon = siderealTime(new Date("2000-01-01T12:00:00Z"));
    expect(noon).toBeCloseTo((280.46062 + 110.36) % 360, 2);

    // A sidereal day later the same stars are back.
    const later = new Date(Date.parse("2000-01-01T12:00:00Z") + 86164.0905 * 1000);
    expect(siderealTime(later)).toBeCloseTo(noon, 2);
  });

  it("turns around the south pole, which stands as high as the city is south", () => {
    for (const sidereal of [0, 90, 200]) {
      const [x, y, z] = applied(skyOnPage(sidereal), [0, 0, -1]);
      // The page looks south, 27 degrees up, and the pole is 7.8 degrees up.
      expect(x).toBeCloseTo(0, 6);
      expect(Math.atan2(y, z) / RADIANS).toBeCloseTo(7.8 - 27, 4);
    }
  });

  it("carries the stars from east to west", () => {
    const due = applied(skyOnPage(40), [Math.cos(40 * RADIANS), Math.sin(40 * RADIANS), 0]);
    const later = applied(skyOnPage(50), [Math.cos(40 * RADIANS), Math.sin(40 * RADIANS), 0]);

    // Looking south, the west is on the right.
    expect(due[0]).toBeCloseTo(0, 6);
    expect(later[0]).toBeGreaterThan(0.1);
  });
});

describe("how a galaxy stands", () => {
  it.each(MODES)("is turned without being bent: %s", (mode) => {
    const { face } = standing(mode, { x: 0.7, y: -0.4 }, PAGE);
    const axes: Vec3[] = [
      [face[0], face[1], face[2]],
      [face[3], face[4], face[5]],
      [face[6], face[7], face[8]],
    ];

    axes.forEach((axis, index) => {
      const next = axes[(index + 1) % 3]!;
      expect(Math.hypot(...axis)).toBeCloseTo(1, 6);
      expect(axis[0] * next[0] + axis[1] * next[1] + axis[2] * next[2]).toBeCloseTo(0, 6);
    });
  });

  it.each(MODES)("follows the hand with its near side: %s", (mode) => {
    // The place that is nearest to the eye at rest. Away from the eye is z.
    const nearest = unapplied(standing(mode, AT_REST, PAGE).face, [0, 0, -1]);

    const right = applied(standing(mode, { x: 0.3, y: 0 }, PAGE).face, nearest);
    const down = applied(standing(mode, { x: 0, y: 0.3 }, PAGE).face, nearest);

    expect(right[0]).toBeGreaterThan(0.2);
    expect(down[1]).toBeLessThan(-0.2);
  });

  it("shows the Milky Way from the side, and from above once it is turned", () => {
    expect(standing("overall", AT_REST, PAGE).open).toBeLessThan(0.05);
    expect(standing("overall", { x: 0, y: 0.9 }, PAGE).open).toBeGreaterThan(0.7);
    // To the side as well.
    expect(standing("overall", { x: 1, y: 0 }, PAGE).open).toBeGreaterThan(0.6);
  });

  it("points at the Sun only from above, and on the page", () => {
    expect(sunOnPage(AT_REST, PAGE).shown).toBe(0);

    const turned = sunOnPage({ x: 0.1, y: 0.9 }, PAGE);
    expect(turned.shown).toBeGreaterThan(0.9);
    expect(turned.x).toBeGreaterThan(0);
    expect(turned.x).toBeLessThan(PAGE.width * 0.54);
    expect(turned.y).toBeGreaterThan(0);
    expect(turned.y).toBeLessThan(PAGE.height);
  });
});

describe("the stars of a galaxy", () => {
  const COUNT = 6000;
  const lots = drawLots(COUNT, createRandom(1));
  const placesOf = (mode: (typeof MODES)[number]) =>
    placeStars(GALAXIES[mode], lots, createRandom(3));
  const each = (places: Float32Array) =>
    Array.from({ length: COUNT }, (_, index) => {
      const [radius = 0, angle = 0, height = 0, torn = 0, shown = 0, kind = 0] = places.subarray(
        index * PLACE_PARTS,
        (index + 1) * PLACE_PARTS,
      );
      return { radius, angle, height, torn, shown, kind };
    });

  it.each(MODES)("all have a place and a brightness: %s", (mode) => {
    const places = placesOf(mode);

    expect(places.every(Number.isFinite)).toBe(true);
    expect(each(places).every(({ radius, shown }) => radius >= 0 && shown >= 0)).toBe(true);
    // The same sky for everybody.
    expect(placesOf(mode)).toEqual(places);
  });

  it("gather in Andromeda's ring", () => {
    const moving = each(placesOf("backend")).filter(({ kind }) => kind === KIND.youngMoving);
    const around = (radius: number) =>
      moving.filter((star) => Math.abs(star.radius - radius) < 0.05).length;

    expect(around(0.53)).toBeGreaterThan(around(0.35) * 1.3);
    expect(around(0.53)).toBeGreaterThan(around(0.75) * 1.3);
  });

  it("make up the Whirlpool's companion, away from its disc", () => {
    const [companion] = GALAXIES.infrastructure.companions;
    const near = each(placesOf("infrastructure")).filter(({ radius, angle, height }) => {
      const [x, y, z] = companion!.at;
      const apart = Math.hypot(
        Math.cos(angle) * radius - x,
        Math.sin(angle) * radius - y,
        height - z,
      );
      return apart < companion!.size * 3;
    });

    expect(near.length).toBeGreaterThan(COUNT * 0.02);
  });
});

describe("what the pointer does to the stars", () => {
  const frames = (seconds: number) => Math.round(seconds * 60);
  let disturbance: ReturnType<typeof createDisturbance>;

  beforeEach(() => {
    disturbance = createDisturbance();
    disturbance.resize(600, 400);
  });

  const slide = (felt: boolean) => {
    disturbance.point(100, 200);
    disturbance.advance(1 / 60, felt);
    for (let frame = 1; frame <= frames(0.4); frame += 1) {
      disturbance.point(100 + frame * 16, 200);
      disturbance.advance(1 / 60, felt);
    }
  };

  it("is nothing while it rests", () => {
    disturbance.point(300, 200);
    for (let frame = 0; frame < 60; frame += 1) disturbance.advance(1 / 60, true);

    expect(disturbance.most).toBe(0);
  });

  it("is a gap that opens slowly and closes by itself", () => {
    // A place beside the path that the pointer has only just gone by.
    const [column, row] = [18, 9];
    const movedThere = () => {
      const at = (row * disturbance.columns + column) * 2;
      return Math.hypot(disturbance.moved[at]!, disturbance.moved[at + 1]!);
    };
    const goOn = (seconds: number) => {
      for (let frame = 0; frame < frames(seconds); frame += 1) disturbance.advance(1 / 60, true);
    };

    slide(true);
    const passing = movedThere();
    goOn(0.6);
    const later = movedThere();
    goOn(10);

    expect(later).toBeGreaterThan(passing * 2);
    expect(later).toBeGreaterThan(8);
    expect(movedThere()).toBeLessThan(0.5);
    expect(disturbance.most).toBeLessThan(0.5);
  });

  it("is nothing while a galaxy is turned or the black hole is open", () => {
    slide(false);

    expect(disturbance.most).toBe(0);
  });
});

describe("telling a turn from a hold", () => {
  /** As long as a browser waits before the next picture. */
  const PICTURE = 17;
  let actions: { [Name in keyof GestureActions]: ReturnType<typeof vi.fn> };
  let gesture: ReturnType<typeof createGesture>;

  beforeEach(() => {
    vi.useFakeTimers();
    actions = {
      tap: vi.fn(),
      turn: vi.fn(),
      letTurn: vi.fn(),
      hold: vi.fn(() => true),
      letGo: vi.fn(),
    };
    gesture = createGesture(actions as unknown as GestureActions);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("moving makes it a turn, for as long as the button is down", () => {
    gesture.press(100, 100);
    gesture.move(100 + TURN_AFTER + 1, 100, true);
    gesture.move(160, 90, true);
    // Staying still afterwards opens nothing.
    vi.advanceTimersByTime(HOLD_AFTER * 4);

    expect(gesture.state).toBe("turning");
    expect(actions.turn).toHaveBeenLastCalledWith(60, -10);
    expect(actions.hold).not.toHaveBeenCalled();

    gesture.release();
    expect(actions.letTurn).toHaveBeenCalledOnce();
    expect(gesture.state).toBe("idle");
  });

  it("staying makes it a hold, also with a hand that trembles", () => {
    gesture.press(100, 100);
    gesture.move(103, 98, true);
    vi.advanceTimersByTime(HOLD_AFTER - 1);
    expect(actions.hold).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1 + PICTURE);
    expect(gesture.state).toBe("holding");

    // Once it holds, moving moves the black hole and turns nothing.
    gesture.move(400, 300, true);
    expect(actions.turn).not.toHaveBeenCalled();

    gesture.release();
    expect(actions.letGo).toHaveBeenCalledOnce();
    expect(actions.tap).not.toHaveBeenCalled();
  });

  it("a movement that arrives late still makes it a turn", () => {
    gesture.press(100, 100);
    // The time is up, but the browser was busy, and the movement comes only now.
    vi.advanceTimersByTime(HOLD_AFTER);
    gesture.move(140, 100, true);
    vi.advanceTimersByTime(PICTURE);

    expect(gesture.state).toBe("turning");
    expect(actions.hold).not.toHaveBeenCalled();
  });

  it("letting go at once is a tap", () => {
    gesture.press(100, 100);
    gesture.release();
    vi.advanceTimersByTime(HOLD_AFTER * 2);

    expect(actions.tap).toHaveBeenCalledOnce();
    expect(actions.hold).not.toHaveBeenCalled();
  });

  it("opens nothing while the black hole is not ready", () => {
    actions.hold.mockReturnValue(false);
    gesture.press(100, 100);
    vi.advanceTimersByTime(HOLD_AFTER + PICTURE);

    expect(actions.hold).toHaveBeenCalledOnce();
    expect(gesture.state).toBe("pressed");
    gesture.release();
    expect(actions.letGo).not.toHaveBeenCalled();
  });

  it("ends when the button came up somewhere else, or the page moved on", () => {
    gesture.press(100, 100);
    vi.advanceTimersByTime(HOLD_AFTER + PICTURE);
    gesture.move(120, 120, false);
    expect(actions.letGo).toHaveBeenCalledOnce();

    gesture.press(100, 100);
    gesture.cancel();
    vi.advanceTimersByTime(HOLD_AFTER * 2);
    expect(gesture.state).toBe("idle");
    expect(actions.tap).not.toHaveBeenCalled();
    expect(actions.hold).toHaveBeenCalledOnce();
  });
});
