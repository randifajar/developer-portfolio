import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { compile } from "tailwindcss";
import { describe, expect, it } from "vitest";

/**
 * Tailwind writes a rule for each class name it finds in the files it reads,
 * whether a page uses it or not. src/app/globals.css limits those files to
 * src/. Before that, Tailwind read every file git does not ignore, and a
 * documentation change could change the site's stylesheet: the release audit's
 * 2026-12-08 promotion entry records the break test that showed it.
 *
 * These ask Tailwind's own compiler where it will read, so they follow
 * Tailwind's reading of the stylesheet rather than a pattern of ours.
 * @tailwindcss/postcss scans the compiler's root, resolved from its base, and
 * every source it adds. A root of null means the folder the build runs in: the
 * whole checkout.
 */

const SRC = resolve(process.cwd(), "src");
const STYLESHEET = resolve(SRC, "app/globals.css");
const requireFromHere = createRequire(import.meta.url);

function compileStylesheet() {
  return compile(readFileSync(STYLESHEET, "utf8"), {
    base: dirname(STYLESHEET),
    // globals.css imports Tailwind alone, and Tailwind's index.css imports nothing.
    loadStylesheet: async (id, base) => {
      const path = requireFromHere.resolve(id === "tailwindcss" ? "tailwindcss/index.css" : id, {
        paths: [base],
      });
      return { path, base: dirname(path), content: readFileSync(path, "utf8") };
    },
  });
}

function insideSrc(path: string): boolean {
  const fromSrc = relative(SRC, path);
  return !fromSrc.startsWith("..") && !isAbsolute(fromSrc);
}

describe("Tailwind reads class names from src/ only", () => {
  it("scans src/ from its root", async () => {
    const { root } = await compileStylesheet();
    const scanned = root === null || root === "none" ? root : resolve(root.base, root.pattern);

    expect(scanned).toBe(SRC);
  });

  it("adds no source outside src/", async () => {
    const { sources } = await compileStylesheet();
    const outside = sources
      .filter((source) => !source.negated)
      .map((source) => resolve(source.base, source.pattern))
      .filter((path) => !insideSrc(path));

    expect(outside).toEqual([]);
  });
});
