import { createDisturbance } from "@/components/layout/mode-sky/disturbance";
import { createRandom, smooth } from "@/components/layout/mode-sky/easing";
import {
  GALAXIES,
  standing,
  sunOnPage,
  type Size,
  type Standing,
  type Turn,
} from "@/components/layout/mode-sky/galaxies";
import {
  closeGraphics,
  createPicture,
  createTable,
  finished,
  openGraphics,
  pause,
  preparePrograms,
  show,
  shrink,
  unitOf,
  type Program,
} from "@/components/layout/mode-sky/graphics";
import {
  siderealTime,
  skyOnPage,
  skyScale,
  turnedOn,
  unpackRealStars,
} from "@/components/layout/mode-sky/night-sky";
import { createNoise, NOISE_SIZE } from "@/components/layout/mode-sky/noise";
import {
  BLACK_HOLE_PROGRAMS,
  DISC,
  LOOPS,
  SKY_PROGRAMS,
  WORDS,
} from "@/components/layout/mode-sky/shaders";
import {
  createLooks,
  drawLots,
  LOOK_PARTS,
  PLACE_PARTS,
  placeStars,
  STAR_COUNT,
} from "@/components/layout/mode-sky/star-field";
import { MODES, type Mode } from "@/domain/content/types";

/**
 * The sky behind the mode heroes (UX3 8.3, DEC-105): what is going on in it, and
 * how a picture of it is drawn. It knows nothing about the page apart from its
 * size and where its words are; `sky.ts` connects the two.
 *
 * Time only passes in `advance`, and only `draw` draws. So the sky can stand
 * still, and a test can go through it step by step.
 */
export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface Scene {
  /** Nothing is going on but the slow movement of the stars. */
  readonly resting: boolean;
  /** `sharpness`: how many pixels are drawn for each of the page's. */
  resize(width: number, height: number, sharpness: number): void;
  /** Changes to the galaxy of another mode, slowly or at once. */
  change(mode: Mode, atOnce: boolean): void;
  /** Where the page has words. The sky stays calm behind them. */
  setWords(boxes: readonly Box[]): void;
  point(x: number, y: number): void;
  leave(): void;
  tap(): void;
  turn(dx: number, dy: number): void;
  letTurn(): void;
  /** Opens the black hole at the pointer. False while it is not ready yet. */
  hold(): boolean;
  letGo(): void;
  /** Back to how it stands when nobody touches it, at once. */
  settle(): void;
  /** Where the Sun is on the page, and how well it can be pointed at, from 0 to 1. */
  sun(): { readonly x: number; readonly y: number; readonly shown: number };
  /** Does a little of what will be needed later. Meant for quiet moments. */
  prepare(): void;
  advance(seconds: number): void;
  draw(): void;
  close(): void;
}

/** The black hole at its largest in a window of 1440 by 900: its Schwarzschild radius, in pixels. */
const HOLE = 52;

/* In seconds. */
const CHANGE = 2.6;
const OPENING = 2.9;
const CLOSING = 0.8;
const FILLING = 2.8;
const HOMECOMING = 3.8;

/** How far a drag of one pixel turns a galaxy, and how far it can be turned, in radians. */
const PER_PIXEL = 0.0048;
const FURTHEST = 2.6;

/** The glow is soft, so it is drawn smaller and stretched. */
const GLOW_SIZE = 0.4;

/** The map of a galaxy: its size in pixels, and the strips it is drawn in, one at a time. */
const PLAN_SIZE = 768;
const STRIPS = 8;
const extentOf = (mode: Mode) => (GALAXIES[mode].longArm ? 1.6 : 1.12);

/** A graphics chip that needs longer than this for one strip is too slow for the rest, in milliseconds. */
const TOO_SLOW = 60;

const AT_REST: Turn = { x: 0, y: 0 };

/**
 * The sky, ready for its first picture, or null where it cannot be drawn well.
 * It gives up as soon as `wanted` turns false. `settled`: when the page itself
 * has stopped moving.
 */
export async function createScene(
  canvas: HTMLCanvasElement,
  firstMode: Mode,
  wanted: () => boolean,
  settled?: Promise<unknown>,
): Promise<Scene | null> {
  const gl = openGraphics(canvas);
  if (!gl) return null;

  const programs = await preparePrograms(gl, SKY_PROGRAMS, LOOPS, wanted, settled);
  if (!programs) {
    closeGraphics(gl);
    return null;
  }

  // ---- What is drawn ----

  const bufferOf = (data: Float32Array<ArrayBuffer>) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  };
  const read = (place: number, size: number, parts: number, from: number, each: boolean) => {
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, size, gl.FLOAT, false, parts * 4, from * 4);
    gl.vertexAttribDivisor(place, each ? 1 : 0);
  };

  // One triangle that covers the whole picture.
  const whole = gl.createVertexArray();
  gl.bindVertexArray(whole);
  bufferOf(new Float32Array([-1, -1, 3, -1, -1, 3]));
  read(0, 2, 2, 0, false);

  const corners = bufferOf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  const square = () => {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    read(0, 2, 2, 0, false);
    return array;
  };

  const realStars = unpackRealStars();
  const nightSky = square();
  bufferOf(realStars);
  read(1, 4, 4, 0, true);

  const lots = drawLots(STAR_COUNT, createRandom(1));
  const galaxyStars = square();
  bufferOf(createLooks(STAR_COUNT, createRandom(2)));
  read(1, 4, LOOK_PARTS, 0, true);
  read(2, 4, LOOK_PARTS, 4, true);

  // One galaxy at a time, so that the page can do something else in between.
  const places = {} as Record<Mode, WebGLBuffer>;
  for (const mode of MODES) {
    await pause(0);
    places[mode] = bufferOf(placeStars(GALAXIES[mode], lots, createRandom(3)));
  }
  await pause(0);

  const readPlaces = (from: Mode, to: Mode) => {
    gl.bindVertexArray(galaxyStars);
    [places[from], places[to]].forEach((buffer, index) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      read(3 + index * 2, 4, PLACE_PARTS, 0, true);
      read(4 + index * 2, 2, PLACE_PARTS, 4, true);
    });
  };

  const sky = createPicture(gl, { light: true });
  const bentSky = createPicture(gl, { light: true });
  const small = createPicture(gl, { light: true, levels: true });
  const mist = createPicture(gl, { light: true });
  const haze = createPicture(gl);
  const glow = createPicture(gl);
  const disc = createPicture(gl);
  disc.resize(DISC.width, DISC.height);

  const plans = Object.fromEntries(
    MODES.map((mode) => [mode, { picture: createPicture(gl, { levels: true }), strips: 0 }]),
  ) as Record<Mode, { readonly picture: ReturnType<typeof createPicture>; strips: number }>;

  createTable(gl, unitOf("uNoise"), true);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R8,
    NOISE_SIZE,
    NOISE_SIZE,
    0,
    gl.RED,
    gl.UNSIGNED_BYTE,
    createNoise(),
  );
  const pushTable = createTable(gl, unitOf("uPush"), false);

  const fill = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  /** Tells a program what a galaxy is made of. */
  const describe = (program: Program, mode: Mode, thickness: number) => {
    const { disc: body, arms, dust, core, ring, longArm } = GALAXIES[mode];
    gl.uniform4f(program.at("uDisc"), body.fade, thickness, arms.winding, arms.from);
    gl.uniform4f(program.at("uArms"), arms.two, arms.four, arms.narrow, dust);
    gl.uniform4f(program.at("uCore"), core.size, core.flatness, core.strength, core.bar);
    gl.uniform4f(program.at("uRing"), ring.at, ring.strength, ring.width, longArm ? 1 : 0);
  };

  /** Draws the next strips of a galaxy's map. */
  const survey = (mode: Mode, strips: number) => {
    const plan = plans[mode];
    const until = Math.min(STRIPS, plan.strips + strips);
    if (plan.strips === until) return;

    plan.picture.resize(PLAN_SIZE, PLAN_SIZE);
    plan.picture.target();
    gl.disable(gl.BLEND);
    gl.bindVertexArray(whole);
    programs.plan.use();
    describe(programs.plan, mode, GALAXIES[mode].disc.thickness);
    gl.uniform1f(programs.plan.at("uExtent"), extentOf(mode));
    gl.uniform1f(programs.plan.at("uPlanSize"), PLAN_SIZE);
    const high = PLAN_SIZE / STRIPS;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, plan.strips * high, PLAN_SIZE, (until - plan.strips) * high);
    fill();
    gl.disable(gl.SCISSOR_TEST);
    plan.strips = until;
    if (until === STRIPS) shrink(gl, plan.picture);
  };

  // The first map, strip by strip. How long a strip takes also tells whether
  // this graphics chip is fast enough. The first one is not counted: it waits
  // for the program to arrive.
  let fastest = Infinity;
  for (let strip = 0; strip < STRIPS; strip += 1) {
    const from = performance.now();
    survey(firstMode, 1);
    await finished(gl);
    if (strip > 0) fastest = Math.min(fastest, performance.now() - from);
    if (!wanted() || gl.isContextLost() || (strip === 2 && fastest > TOO_SLOW)) {
      closeGraphics(gl);
      return null;
    }
  }

  // ---- What is going on ----

  let page: Size = { width: 1, height: 1 };
  let time = 20;
  let sidereal = siderealTime(new Date());

  // From one galaxy to another: 0 is the old one, 1 the new one.
  let leaving: Mode = firstMode;
  let current: Mode = firstMode;
  let changed = 1;
  let leavingTurn = AT_REST;

  const disturbance = createDisturbance();
  const pointer = { x: 0, y: 0 };
  const turning = { x: 0, y: 0, toX: 0, toY: 0, speedX: 0, speedY: 0, held: false };

  let blackHole: Record<keyof typeof BLACK_HOLE_PROGRAMS, Program> | null = null;
  let holding = false;
  /** How far the black hole is open, from 0 to 1. */
  let opened = 0;
  const hole = { x: 0, y: 0 };
  /** After it: seconds since it was let go, or -1, and how far it was open then. */
  const after = { x: 0, y: 0, age: -1, opened: 0 };

  const words = new Float32Array(WORDS * 4).fill(-1e4);
  /** How calm the sky is behind the words. It gives way as they leave, and is back before they are. */
  let calm = 1;

  /** What the glow shows now, so that it is only drawn again when that changes. */
  let glowShows = "";

  const unturn = () =>
    Object.assign(turning, { x: 0, y: 0, toX: 0, toY: 0, speedX: 0, speedY: 0, held: false });

  readPlaces(current, current);
  void preparePrograms(gl, BLACK_HOLE_PROGRAMS, LOOPS, wanted).then((ready) => {
    blackHole = ready;
  });

  const scene: Scene = {
    get resting() {
      return (
        changed === 1 &&
        !holding &&
        after.age < 0 &&
        calm === 1 &&
        !turning.held &&
        Math.abs(turning.x) + Math.abs(turning.y) < 0.002 &&
        disturbance.most < 0.5
      );
    },

    resize(width, height, sharpness) {
      if (width !== page.width || height !== page.height) disturbance.resize(width, height);
      page = { width, height };
      canvas.width = Math.round(width * sharpness);
      canvas.height = Math.round(height * sharpness);
      sky.resize(canvas.width, canvas.height);
      bentSky.resize(canvas.width, canvas.height);
      small.resize(Math.ceil(canvas.width / 4), Math.ceil(canvas.height / 4));
      haze.resize(small.width, small.height);
      glow.resize(Math.round(width * GLOW_SIZE), Math.round(height * GLOW_SIZE));
      mist.resize(Math.round(width / 3), Math.round(height / 3));
      glowShows = "";

      gl.disable(gl.BLEND);
      gl.bindVertexArray(whole);
      mist.target();
      programs.clouds.use();
      gl.uniform2f(programs.clouds.at("uScreen"), mist.width, mist.height);
      fill();
    },

    change(mode, atOnce) {
      if (mode !== current) {
        const left = current;
        current = mode;
        if (mode === leaving) {
          // Back to the one that was leaving, from wherever the stars are.
          leaving = left;
          changed = 1 - changed;
          leavingTurn = { x: turning.x, y: turning.y };
        } else if (changed > 0.5) {
          leaving = left;
          changed = 0;
          leavingTurn = { x: turning.x, y: turning.y };
        }
        // Otherwise they have hardly left the first one, and go to the third from there.
        unturn();
      }
      if (atOnce) {
        leaving = current;
        changed = 1;
      }
      readPlaces(leaving, current);
    },

    setWords(boxes) {
      words.fill(-1e4);
      boxes.slice(0, WORDS).forEach(({ left, top, right, bottom }, index) => {
        words.set([left, top, right, bottom], index * 4);
      });
    },

    point(x, y) {
      Object.assign(pointer, { x, y });
      disturbance.point(x, y);
    },

    leave: () => disturbance.leave(),
    tap: () => disturbance.push(pointer.x, pointer.y, 130, 45, 60),

    turn(dx, dy) {
      const within = (angle: number) => Math.max(-FURTHEST, Math.min(FURTHEST, angle));
      turning.held = true;
      turning.toX = within(dx * PER_PIXEL);
      turning.toY = within(dy * PER_PIXEL);
    },

    letTurn: () => Object.assign(turning, { held: false, toX: 0, toY: 0 }),

    hold() {
      if (!blackHole) return false;
      holding = true;
      opened = 0;
      after.age = -1;
      Object.assign(hole, pointer);
      scene.letTurn();
      return true;
    },

    letGo() {
      if (!holding) return;
      holding = false;
      Object.assign(after, { x: hole.x, y: hole.y, age: 0, opened });
      disturbance.push(hole.x, hole.y, 120 * opened, 160, 220);
      opened = 0;
    },

    settle() {
      scene.change(current, true);
      unturn();
      holding = false;
      opened = 0;
      after.age = -1;
      calm = 1;
      disturbance.clear();
    },

    sun() {
      const alone = current === "overall" && changed === 1 && !holding && after.age < 0;
      const at = sunOnPage(turning, page);
      return alone ? at : { ...at, shown: 0 };
    },

    prepare() {
      const next = MODES.find((mode) => plans[mode].strips < STRIPS);
      if (next) survey(next, 1);
    },

    advance(seconds) {
      time += seconds;
      sidereal = turnedOn(sidereal, seconds);
      changed = Math.min(1, changed + seconds / CHANGE);
      disturbance.advance(seconds, !turning.held && !holding);

      // Quick to follow the hand, slow to swing back.
      const [pull, drag] = turning.held ? [130, 20] : [4.4, 3.9];
      turning.speedX += ((turning.toX - turning.x) * pull - turning.speedX * drag) * seconds;
      turning.speedY += ((turning.toY - turning.y) * pull - turning.speedY * drag) * seconds;
      turning.x += turning.speedX * seconds;
      turning.y += turning.speedY * seconds;

      if (holding) {
        opened = Math.min(1, opened + seconds / OPENING);
        const follow = Math.min(1, seconds * 3);
        hole.x += (pointer.x - hole.x) * follow;
        hole.y += (pointer.y - hole.y) * follow;
      }
      calm = Math.min(1, Math.max(0, calm + (holding ? -seconds / 0.9 : seconds / 0.4)));
      if (after.age >= 0) {
        after.age += seconds;
        if (after.age > HOMECOMING) after.age = -1;
      }
    },

    draw() {
      const { width, height } = page;
      const returning = after.age >= 0;
      const share = holding ? opened : returning ? after.opened : 0;
      const closing = returning ? 1 - smooth(after.age / CLOSING) : 1;
      const largest = HOLE * Math.min(1.5, Math.max(0.7, Math.min(width / 1440, height / 900)));
      const grown = largest * (0.07 * smooth(share * 11) + 0.93 * smooth(share * 1.02) ** 1.15);
      const holeSize = share > 0 ? grown * closing : 0;
      const at = holding ? hole : after;
      const open = blackHole !== null && holeSize > 0.6;
      /** How much of everything is in the black hole. */
      const swallowed = holding
        ? opened
        : returning
          ? after.opened * (1 - smooth(after.age / FILLING))
          : 0;

      // Halfway from one galaxy to the other the glow of the old one has gone,
      // and that of the new one begins.
      const halfway = smooth(changed);
      const glowing = halfway < 0.5 ? leaving : current;
      const shown = changed < 1 ? Math.abs(2 * halfway - 1) ** 1.4 : 1;
      const old = standing(leaving, leaving === current ? turning : leavingTurn, page);
      const now = standing(current, turning, page);

      show(gl, unitOf("uPush"), pushTable);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RG16F,
        disturbance.columns,
        disturbance.rows,
        0,
        gl.RG,
        gl.FLOAT,
        disturbance.moved,
      );
      const { covered } = disturbance;

      survey(glowing, STRIPS);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(whole);

      const shows = [glowing, shown, turning.x, turning.y]
        .map((part) => (typeof part === "number" ? part.toFixed(3) : part))
        .join();
      if (shows !== glowShows && swallowed < 0.97) {
        glowShows = shows;
        drawGlow(glowing, glowing === current ? now : old, shown);
      }

      // The soft layers.
      const { soft } = programs;
      sky.target();
      soft.use();
      show(gl, unitOf("uGlow"), glow.texture);
      show(gl, unitOf("uMist"), mist.texture);
      gl.uniform2f(soft.at("uScreen"), canvas.width, canvas.height);
      gl.uniform2f(soft.at("uSize"), width, height);
      gl.uniform2f(soft.at("uPushSize"), covered.width, covered.height);
      gl.uniform2f(soft.at("uGrid"), glow.width, glow.height);
      gl.uniform3f(soft.at("uHole"), at.x, at.y, swallowed);
      fill();

      // The stars. Their light adds up.
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      programs.nightSky.use();
      gl.bindVertexArray(nightSky);
      gl.uniform2f(programs.nightSky.at("uSize"), width, height);
      gl.uniform2f(programs.nightSky.at("uPushSize"), covered.width, covered.height);
      gl.uniform1f(programs.nightSky.at("uTime"), time);
      gl.uniform1f(programs.nightSky.at("uDim"), 1 - 0.6 * swallowed);
      gl.uniform1f(programs.nightSky.at("uScale"), skyScale(width));
      gl.uniformMatrix3fv(programs.nightSky.at("uSky"), false, [...skyOnPage(sidereal)]);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, realStars.length / 4);

      const falls = blackHole !== null && (holding || returning);
      const stars = falls ? blackHole!.fallingStars : programs.stars;
      stars.use();
      gl.bindVertexArray(galaxyStars);
      tellStars(stars, old, now);
      gl.uniform2f(stars.at("uSize"), width, height);
      gl.uniform2f(stars.at("uPushSize"), covered.width, covered.height);
      gl.uniform1f(stars.at("uTime"), time);
      gl.uniform1f(stars.at("uMorph"), changed);
      gl.uniform1f(stars.at("uDust"), shown * (1 - swallowed));
      if (falls) {
        gl.uniform1f(stars.at("uReach"), largest * 13 * (0.42 + 0.58 * smooth(share)));
        gl.uniform3f(stars.at("uHold"), hole.x, hole.y, opened);
        gl.uniform4f(stars.at("uRelease"), after.x, after.y, after.age, after.opened);
      }
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, STAR_COUNT);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(whole);

      let result = sky;
      if (open) {
        const bright = smooth(share * 2.4) * (holding ? 1 : 0.35 + 0.65 * closing);
        drawBlackHole(blackHole!, at, holeSize, bright);
        result = bentSky;
      }

      // Light that spreads, and calm behind the words.
      small.target();
      programs.small.use();
      show(gl, unitOf("uLight"), result.texture);
      gl.uniform2f(programs.small.at("uScreen"), small.width, small.height);
      gl.uniform2f(programs.small.at("uFull"), canvas.width, canvas.height);
      fill();
      shrink(gl, small);
      haze.target();
      programs.haze.use();
      gl.uniform2f(programs.haze.at("uSize"), width, height);
      gl.uniform2f(programs.haze.at("uScreen"), small.width, small.height);
      gl.uniform4f(programs.haze.at("uHole"), at.x, at.y, open ? holeSize : 0, 0);
      gl.uniform4fv(programs.haze.at("uWords"), words);
      gl.uniform1f(programs.haze.at("uCalm"), smooth(calm));
      fill();

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      programs.photo.use();
      show(gl, unitOf("uHaze"), haze.texture);
      show(gl, unitOf("uLight"), result.texture);
      gl.uniform2f(programs.photo.at("uScreen"), canvas.width, canvas.height);
      gl.uniform1f(programs.photo.at("uGround"), 1 - smooth(swallowed * 2.2));
      fill();
    },

    close: () => closeGraphics(gl),
  };

  function drawGlow(mode: Mode, stand: Standing, shown: number) {
    const program = programs!.glow;
    const { companions, arms } = GALAXIES[mode];
    const mates = [0, 1].flatMap((index) => {
      const mate = companions[index];
      return mate ? [...mate.at, mate.size] : [0, 0, 0, 0];
    });
    glow.target();
    program.use();
    show(gl!, unitOf("uPlan"), plans[mode].picture.texture);
    describe(program, mode, stand.thickness);
    gl!.uniform4f(program.at("uSpot"), stand.x, stand.y, stand.size, arms.towards);
    gl!.uniform4fv(program.at("uMates"), mates);
    gl!.uniformMatrix3fv(program.at("uFace"), false, [...stand.face]);
    gl!.uniform2f(program.at("uSize"), page.width, page.height);
    gl!.uniform2f(program.at("uScreen"), glow.width, glow.height);
    gl!.uniform1f(program.at("uShown"), shown);
    gl!.uniform1f(program.at("uExtent"), extentOf(mode));
    fill();
  }

  /** How both galaxies stand: first the one that is leaving, then the one that is here. */
  function tellStars(program: Program, old: Standing, now: Standing) {
    const both = [
      { stand: old, ...GALAXIES[leaving] },
      { stand: now, ...GALAXIES[current] },
    ];
    const list = (values: (one: (typeof both)[number]) => readonly number[]) =>
      both.flatMap((one) => [...values(one)]);
    gl!.uniform4fv(
      program.at("uWind"),
      list(({ arms }) => [arms.two, arms.four, arms.winding, arms.from]),
    );
    gl!.uniform4fv(
      program.at("uSpot"),
      list(({ stand, arms }) => [stand.x, stand.y, stand.size, arms.towards]),
    );
    gl!.uniform3fv(
      program.at("uKeep"),
      list(({ stand, pace, brightness }) => [stand.thickness, pace, brightness]),
    );
    gl!.uniformMatrix3fv(
      program.at("uFace"),
      false,
      list(({ stand }) => stand.face),
    );
  }

  function drawBlackHole(
    { ring, bend }: NonNullable<typeof blackHole>,
    at: { readonly x: number; readonly y: number },
    size: number,
    bright: number,
  ) {
    // A small black hole needs only a small picture of its disc.
    const part = Math.min(1, 0.3 + (0.7 * size) / HOLE);
    disc.target(part);
    ring.use();
    gl!.uniform2f(
      ring.at("uScreen"),
      Math.round(disc.width * part),
      Math.round(disc.height * part),
    );
    gl!.uniform1f(ring.at("uTime"), time);
    fill();

    bentSky.target();
    bend.use();
    show(gl!, unitOf("uDiscPicture"), disc.texture);
    show(gl!, unitOf("uLight"), sky.texture);
    gl!.uniform1f(bend.at("uPart"), part);
    gl!.uniform2f(bend.at("uSize"), page.width, page.height);
    gl!.uniform2f(bend.at("uScreen"), canvas.width, canvas.height);
    gl!.uniform4f(bend.at("uHole"), at.x, at.y, size, bright);
    fill();
  }

  return scene;
}
