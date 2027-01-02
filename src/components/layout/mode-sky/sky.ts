import { createGesture } from "@/components/layout/mode-sky/gesture";
import { pause as wait } from "@/components/layout/mode-sky/graphics";
import { createScene, type Box } from "@/components/layout/mode-sky/scene";
import type { Mode } from "@/domain/content/types";

/**
 * The sky and the page in front of it (UX3 8.3, DEC-105): a canvas behind
 * everything, the pointer, and what the page does while the sky is played with.
 *
 * The page learns about it from attributes on `<html>`, which globals.css reads:
 *
 * - `data-sky`: the sky shows, `moving` or `still`. The hero lets it through.
 * - `data-sky-top`: the page is at its top, so the header lets it through too.
 * - `data-sky-turn`: a galaxy is being turned.
 * - `data-sky-hold`: the black hole is open, and everything else has gone.
 *
 * The sky is decoration. It is never the only place where something is said or
 * can be done, so nothing is lost where it does not show.
 */
export interface Sky {
  /** Shows the galaxy of another mode. */
  change(mode: Mode): void;
  play(): void;
  /** Nothing moves any more, at once. */
  pause(): void;
  stop(): void;
}

export interface SkyOptions {
  readonly hero: HTMLElement;
  readonly mode: Mode;
  /** One picture, and nothing moves. */
  readonly still: boolean;
  /** Turns false when nobody waits for the sky any more. */
  readonly wanted: () => boolean;
  /** The sky had to change by itself: it is too slow to move here, or it is gone. */
  readonly onGiveUp: (left: "still" | "off") => void;
}

/** No more than this many pixels are drawn, whatever the screen has. */
const MOST_PIXELS = 2_600_000;
/** What the sky is drawn at on a slow computer: smaller, step by step, down to this. */
const SLOWER = 0.82;
const SMALLEST = 0.55;

/** How often a picture is drawn, in milliseconds: half as often while nothing much moves. */
const EVERY = { resting: 30, busy: 12 };
/** Later than this, a picture is late. A browser that saves energy draws 30 a second. */
const LATE = { resting: 60, busy: 40 };
/** This many times later than that, moving does the sky no good any more. */
const HOPELESS = 2;
/** A computer is judged after this many pictures, or sooner when those take long. */
const JUDGED = { pictures: 40, fewest: 8, milliseconds: 4000 };

const MEASURED_EVERY = 300;
const PREPARED_EVERY = 150;

/** The entrance of the hero takes 1.6 seconds (UX3 8.1). */
const ENTRANCE = 1800;

const WORDS = "[data-hero-line] > span, [data-hero-rest], [data-sky-note]";
const CONTROLS = "body > header nav ul, body > header button";

export async function startSky(options: SkyOptions): Promise<Sky | null> {
  const { hero, onGiveUp, wanted } = options;
  const root = document.documentElement;

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.skyCanvas = "";
  canvas.className =
    "pointer-events-none fixed inset-0 -z-10 size-full opacity-0 transition-opacity duration-1000 print:hidden";

  const entrance = hero.getAnimations?.({ subtree: true }).map((animation) => animation.finished);
  const settled = Promise.race([Promise.allSettled(entrance ?? []), wait(ENTRANCE)]);
  const scene = await createScene(canvas, options.mode, wanted, settled);
  if (!scene) return null;

  // ---- Where things are ----

  let quality = 1;
  let words: Box[] = [];

  const measure = () => {
    const range = document.createRange();
    words = [...hero.querySelectorAll(WORDS)].flatMap((element) => {
      range.selectNodeContents(element);
      return [...range.getClientRects()];
    });
    const controls = [...document.querySelectorAll(CONTROLS)]
      .map((element) => element.getBoundingClientRect())
      .filter((box) => box.width > 0);
    scene.setWords([...words, ...controls]);
  };

  /** "We are here", while the Milky Way is open. */
  const pointAtTheSun = () => {
    const marker = hero.querySelector<HTMLElement>("[data-sky-marker]");
    if (!marker) return;
    const { x, y, shown } = scene.sun();
    marker.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    marker.style.opacity = shown.toFixed(2);
  };

  const draw = () => {
    scene.draw();
    pointAtTheSun();
  };

  /** Fits the sky to the window. A canvas that changes its size is blank, so it is drawn at once. */
  const fit = () => {
    const width = root.clientWidth;
    const height = window.innerHeight;
    const sharpness = Math.min(
      window.devicePixelRatio || 1,
      2,
      Math.sqrt(MOST_PIXELS / (width * height)),
    );
    scene.resize(width, height, sharpness * quality);
    measure();
    draw();
  };

  // ---- Time ----

  // All times are those the browser gives with each picture.
  let moving = false;
  let visible = true;
  let request = 0;
  let last: number | null = null;
  let measured = 0;
  let prepared = 0;
  let drawn = 0;
  let late = 0;
  let hopeless = 0;
  let judgedFor = 0;
  let again: ReturnType<typeof setTimeout> | undefined;

  const runs = () => moving && visible;

  /** A computer that cannot keep up gets a smaller picture, and in the end a still one. */
  const judge = (since: number, resting: boolean) => {
    const limit = resting ? LATE.resting : LATE.busy;
    drawn += 1;
    judgedFor += since;
    if (since > limit) late += 1;
    if (since > limit * HOPELESS) hopeless += 1;
    // One long gap is a tab that was in the background. It counts as one late picture.
    const enough = drawn >= JUDGED.fewest && judgedFor > JUDGED.milliseconds;
    if (drawn < JUDGED.pictures && !enough) return;

    const most = drawn / 2;
    if (late > most && quality * SLOWER >= SMALLEST) {
      quality *= SLOWER;
      fit();
    } else if (hopeless > most) {
      sky.pause();
      onGiveUp("still");
    }
    drawn = late = hopeless = judgedFor = 0;
  };

  const step = (now: number) => {
    if (!runs()) return;
    request = requestAnimationFrame(step);

    last ??= now;
    const since = now - last;
    const { resting } = scene;
    if (since < (resting ? EVERY.resting : EVERY.busy)) return;
    last = now;

    if (now - measured > MEASURED_EVERY) {
      measured = now;
      measure();
    }
    scene.advance(Math.min(0.05, since / 1000));
    draw();
    if (resting && now - prepared > PREPARED_EVERY) {
      prepared = now;
      scene.prepare();
    }
    judge(since, resting);
  };

  const run = () => {
    cancelAnimationFrame(request);
    if (!runs()) return;
    last = null;
    measured = 0;
    drawn = late = hopeless = judgedFor = 0;
    // Where the pointer has been meanwhile is nobody's business.
    scene.leave();
    request = requestAnimationFrame(step);
  };

  /** One still picture, and another once the page's words have arrived where they belong. */
  const redraw = (settles = false) => {
    if (moving || !visible) return;
    cancelAnimationFrame(request);
    request = requestAnimationFrame(() => {
      measure();
      scene.settle();
      draw();
    });
    if (!settles) return;
    clearTimeout(again);
    again = setTimeout(() => redraw(), 1000);
  };

  // ---- The pointer ----

  const gesture = createGesture({
    tap: scene.tap,
    turn(dx, dy) {
      root.dataset.skyTurn = "";
      scene.turn(dx, dy);
    },
    letTurn() {
      delete root.dataset.skyTurn;
      scene.letTurn();
    },
    hold() {
      if (!scene.hold()) return false;
      root.dataset.skyHold = "";
      return true;
    },
    letGo() {
      delete root.dataset.skyHold;
      scene.letGo();
    },
  });

  const listening = new AbortController();
  const { signal } = listening;

  hero.addEventListener(
    "pointerdown",
    ({ button, clientX: x, clientY: y, pointerType, target }) => {
      if (!moving || button !== 0 || pointerType === "touch") return;
      // Links and buttons keep their job, and words can still be selected.
      if (target instanceof Element && target.closest("a, button")) return;
      const onWords = words.some(
        ({ left, top, right, bottom }) => x > left - 4 && x < right + 4 && y > top && y < bottom,
      );
      if (onWords) return;
      scene.point(x, y);
      gesture.press(x, y);
    },
    { signal },
  );
  // Pressing on the sky selects nothing, and the photograph is not dragged away.
  hero.addEventListener(
    "mousedown",
    (event) => {
      if (gesture.state !== "idle") event.preventDefault();
    },
    { signal },
  );
  hero.addEventListener("dragstart", (event) => event.preventDefault(), { signal });

  window.addEventListener(
    "pointermove",
    ({ buttons, clientX, clientY, pointerType }) => {
      if (!moving || pointerType === "touch") return;
      scene.point(clientX, clientY);
      gesture.move(clientX, clientY, buttons !== 0);
    },
    { signal, passive: true },
  );
  window.addEventListener("pointerup", () => gesture.release(), { signal });
  window.addEventListener("pointercancel", () => gesture.cancel(), { signal });
  window.addEventListener("blur", () => gesture.cancel(), { signal });
  root.addEventListener("pointerleave", () => scene.leave(), { signal });

  // ---- The page ----

  const onScroll = () => {
    root.toggleAttribute("data-sky-top", window.scrollY <= 6);
    // The words move, and the sky behind them does not.
    measured = 0;
    redraw();
    if (gesture.state === "holding") gesture.cancel();
  };
  window.addEventListener("scroll", onScroll, { signal, passive: true });
  window.addEventListener(
    "resize",
    () => {
      fit();
      redraw(true);
    },
    { signal },
  );

  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
    run();
    redraw();
  });
  watcher.observe(hero);

  // New words: the copy of another mode, or the caption of the sky itself.
  const reader = new MutationObserver(() => {
    measured = 0;
    redraw();
  });
  reader.observe(hero, { childList: true, characterData: true, subtree: true });

  canvas.addEventListener(
    "webglcontextlost",
    () => {
      sky.stop();
      onGiveUp("off");
    },
    { signal },
  );

  const sky: Sky = {
    change(mode) {
      gesture.cancel();
      scene.change(mode, !moving);
      redraw(true);
    },

    play() {
      moving = true;
      root.dataset.sky = "moving";
      run();
    },

    pause() {
      gesture.cancel();
      moving = false;
      root.dataset.sky = "still";
      redraw();
    },

    stop() {
      moving = false;
      cancelAnimationFrame(request);
      clearTimeout(again);
      listening.abort();
      watcher.disconnect();
      reader.disconnect();
      gesture.cancel();
      for (const name of ["sky", "skyTop", "skyTurn", "skyHold"]) delete root.dataset[name];
      canvas.remove();
      scene.close();
    },
  };

  fit();
  document.body.append(canvas);
  onScroll();
  if (options.still) sky.pause();
  else sky.play();
  // From here on it is there, and it comes slowly.
  requestAnimationFrame(() => canvas.classList.replace("opacity-0", "opacity-100"));

  return sky;
}
