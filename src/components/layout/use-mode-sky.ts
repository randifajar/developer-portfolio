import { useEffect, useRef, useState, type RefObject } from "react";
import { SKY_QUERY } from "@/components/layout/mode-sky/captions";
import type { Sky } from "@/components/layout/mode-sky/sky";
import type { Mode } from "@/domain/content/types";

/**
 * Brings the sky to the mode hero (UX3 8.3, DEC-105).
 *
 * The sky is some 100 kB of script, so it is loaded on its own, after the page,
 * and only where it can show: with a mouse, and with room beside the text. Under
 * reduced motion it is one still picture (UX3 8.6). If anything about it fails,
 * the hero simply stays as it is (V3-MOT-006).
 */
export type SkyStatus = "off" | "still" | "paused" | "playing";

/** The visitor's choice. It lasts while they move around the site. */
let pausedByVisitor = false;

/** After the page has loaded, once the browser has nothing better to do. */
async function pageIsQuiet(): Promise<void> {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  await new Promise<void>((resolve) => {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(() => resolve(), { timeout: 1500 });
    } else {
      setTimeout(resolve, 200);
    }
  });
}

export function useModeSky(
  heroRef: RefObject<HTMLElement | null>,
  mode: Mode,
): { readonly status: SkyStatus; readonly toggle: () => void } {
  const [status, setStatus] = useState<SkyStatus>("off");
  const skyRef = useRef<Sky | null>(null);
  const modeRef = useRef(mode);

  useEffect(() => {
    modeRef.current = mode;
    skyRef.current?.change(mode);
  }, [mode]);

  useEffect(() => {
    const room = window.matchMedia?.(SKY_QUERY);
    const lessMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!room || !lessMotion) return;

    /** Each start takes a ticket; a later one makes earlier tickets void. */
    let ticket = 0;
    const end = () => {
      ticket += 1;
      skyRef.current?.stop();
      skyRef.current = null;
    };

    const begin = async () => {
      const own = ticket;
      const wanted = () => own === ticket;

      await pageIsQuiet();
      if (!wanted() || !room.matches) return;
      const { startSky } = await import("@/components/layout/mode-sky/sky");
      const hero = heroRef.current;
      if (!wanted() || !hero) return;

      const still = lessMotion.matches;
      const shownMode = modeRef.current;
      const sky = await startSky({
        hero,
        mode: shownMode,
        still: still || pausedByVisitor,
        wanted,
        onGiveUp: (left) => {
          if (left === "off") skyRef.current = null;
          setStatus(left);
        },
      });
      if (!sky) return;
      if (!wanted()) {
        sky.stop();
        return;
      }

      skyRef.current = sky;
      if (modeRef.current !== shownMode) sky.change(modeRef.current);
      setStatus(still ? "still" : pausedByVisitor ? "paused" : "playing");
    };

    const restart = () => {
      end();
      setStatus("off");
      begin().catch(end);
    };

    begin().catch(end);
    room.addEventListener("change", restart);
    lessMotion.addEventListener("change", restart);

    return () => {
      room.removeEventListener("change", restart);
      lessMotion.removeEventListener("change", restart);
      end();
    };
  }, [heroRef]);

  const toggle = () => {
    pausedByVisitor = status === "playing";
    if (pausedByVisitor) skyRef.current?.pause();
    else skyRef.current?.play();
    setStatus(pausedByVisitor ? "paused" : "playing");
  };

  return { status, toggle };
}
