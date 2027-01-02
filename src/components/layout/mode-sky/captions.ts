import type { Mode } from "@/domain/content/types";

/**
 * Where the sky can show: a mouse, and room beside the text (UX3 8.3, DEC-105).
 * The `sky:` variant in globals.css says the same to the stylesheet; a test
 * compares the two.
 */
export const SKY_QUERY = "(hover: hover) and (pointer: fine) and (min-width: 860px)";

/**
 * What the sky shows on each mode. Distances are NASA's:
 * https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/
 *
 * Apart from the rest of this folder, because the hero shows these itself: it
 * loads the sky later, and only where it can show.
 */
export const SKY_CAPTIONS: Record<Mode, string> = {
  overall: "The Milky Way, our home galaxy",
  backend: "Andromeda, about 2.5 million light-years away",
  infrastructure: "The Whirlpool Galaxy, about 31 million light-years away",
};

export const SKY_HINT = "Drag to turn it, hold for a black hole";
