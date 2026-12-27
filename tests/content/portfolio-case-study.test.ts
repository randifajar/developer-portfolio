import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { personalDeveloperPortfolio } from "@/content/projects/personal-developer-portfolio";

/**
 * The case study about this repository names every part of the site that runs in
 * the browser. The Version 1 text named one, and still did when there were six
 * (V3R-03), because nothing compared the sentence with the code.
 */

const ROOT = process.cwd();

/** The words the case study uses, and the Client Component each one means. */
const INTERACTIVE_PARTS = {
  "the mode switch": "src/components/layout/mode-switch.tsx",
  "the animated hero": "src/components/layout/mode-hero.tsx",
  "the résumé menu": "src/components/layout/resume-menu.tsx",
  "the career sequence": "src/components/overall/career-journey.tsx",
  "the project filter": "src/components/project/project-filter.tsx",
  "the copy-email button": "src/components/layout/copy-email.tsx",
};

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(path) ? [path] : [];
  });
}

describe("the portfolio's own case study", () => {
  it("names exactly the interactive parts the site has", () => {
    const clientComponents = sourceFiles(resolve(ROOT, "src"))
      .filter((path) => /^["']use client["']/m.test(readFileSync(path, "utf8")))
      .map((path) => relative(ROOT, path).replaceAll("\\", "/"));

    expect(clientComponents.sort()).toEqual(Object.values(INTERACTIVE_PARTS).sort());

    const text = personalDeveloperPortfolio.decisionsAndTradeoffs
      .map((entry) => entry.tradeoff)
      .join(" ");
    expect(text).toContain("Version 3 has six:");
    for (const part of Object.keys(INTERACTIVE_PARTS)) {
      expect(text).toContain(part);
    }
  });
});
