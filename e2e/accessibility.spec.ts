import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { projects } from "../src/content/projects";

const publishedProjects = projects.filter((project) => project.publicationStatus === "published");

/**
 * Automated accessibility scanning (TD 15.4, NFAC-A11Y-001).
 *
 * Critical and serious findings fail the run. Minor and moderate findings are
 * reported but not blocking, matching the Technical Design's threshold.
 *
 * Automated scanning catches roughly a third of WCAG issues. It is a floor,
 * not a ceiling — the manual keyboard pass in docs/release-checklist.md covers
 * what axe cannot see.
 */

/**
 * Wait until the page is visually settled before scanning.
 *
 * Colour-contrast results depend on computed styles, and computed styles
 * depend on the stylesheet and web fonts having applied. Scanning too early
 * measures a partially-styled page and produces contrast violations that do
 * not exist in the finished render — which is exactly what happened when the
 * three engines ran in parallel and Firefox lost the race.
 *
 * Waiting on `document.fonts.ready` rather than adding a retry fixes the cause
 * instead of hiding it.
 */
async function waitUntilRendered(page: Page): Promise<void> {
  await page.waitForLoadState("domcontentloaded");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState("networkidle");
  // V3 P8: let time-based animations, such as the hero entrance, finish, so
  // the scan sees the page at rest. Scroll-driven ones never finish without
  // scrolling, so they are left out; they move content, never fade it.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.timeline === document.timeline)
        .map((animation) => animation.finished.catch(() => undefined)),
    ),
  );
}

/**
 * Rules that block regardless of the impact axe assigns them.
 *
 * `page-has-heading-one` is rated *moderate*, so an impact-only filter let a
 * live page ship with no h1 at all — a direct NFAC-A11Y-003 failure, which is
 * P0. Impact reflects how badly a rule breaks a page in general; it does not
 * know which requirements this project treats as launch-blocking.
 */
const ALWAYS_BLOCKING_RULES = new Set([
  "page-has-heading-one",
  "heading-order",
  "landmark-one-main",
  "html-has-lang",
  "region",
]);

function scan(page: Page) {
  return new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze();
}

async function blockingViolations(page: Page): Promise<string[]> {
  const results = await scan(page);

  return results.violations
    .filter(
      (violation) =>
        violation.impact === "critical" ||
        violation.impact === "serious" ||
        ALWAYS_BLOCKING_RULES.has(violation.id),
    )
    .map(
      (violation) =>
        `${violation.id} (${violation.impact}): ${violation.help} — ` +
        violation.nodes.map((node) => node.target.join(" ")).join(", "),
    );
}

/**
 * Project Detail is derived rather than hardcoded so the scan follows the
 * published set instead of a slug that could quietly stop existing.
 *
 * `publishedProjects` reads the registry directly, which is deliberate here:
 * end-to-end specs sit outside the lint boundary precisely so a privacy test is
 * not circular. Falling back to the index route rather than throwing keeps the
 * suite meaningful in the empty-content state the project supports.
 */
const [firstPublished] = publishedProjects;

const PAGE_TYPES = [
  { name: "Home", path: "/" },
  // V3 mode routes (DEC-056).
  { name: "Backend", path: "/backend" },
  { name: "Infrastructure", path: "/infrastructure" },
  { name: "Projects Index", path: "/projects" },
  {
    /*
     * Added in v2. Before this, the project detail route was scanned by
     * nothing at all — and it is both the longest page on the site and the one
     * receiving the largest redesign (PRD 33). The gap predates v2; it is fixed
     * here because this is the phase that finishes the accessibility baseline.
     */
    name: "Project Detail",
    path: firstPublished ? `/projects/${firstPublished.slug}` : "/projects",
  },
  { name: "Not Found", path: "/this-route-does-not-exist" },
];

for (const pageType of PAGE_TYPES) {
  test(`${pageType.name} has no critical or serious accessibility violations`, async ({ page }) => {
    await page.goto(pageType.path);
    await waitUntilRendered(page);

    // Failures name the rule and the offending elements, so they are
    // actionable rather than just a count.
    expect(await blockingViolations(page)).toEqual([]);
  });
}

test("Home passes an accessibility scan at mobile width", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await waitUntilRendered(page);

  expect(await blockingViolations(page)).toEqual([]);
});

/**
 * The scans above check Label in Name (WCAG 2.5.3, DEC-092): a control's
 * accessible name contains the text it shows. axe-core ran that rule,
 * `label-content-name-mismatch`, only from 4.14; before, it was experimental
 * and never ran, so a scan without violations said nothing about it. This
 * fails if it stops running, whether by a downgrade or a change of tags.
 */
test("the scans include the Label in Name check (WCAG 2.5.3, DEC-092)", async ({ page }) => {
  await page.goto("/");
  await waitUntilRendered(page);

  const results = await scan(page);
  const ran = [
    ...results.passes,
    ...results.violations,
    ...results.incomplete,
    ...results.inapplicable,
  ].map((rule) => rule.id);

  expect(ran).toContain("label-content-name-mismatch");
});

test("the open Résumé menu passes an accessibility scan", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/backend");
  await waitUntilRendered(page);

  // The header's one interactive state since V3 replaced the mobile menu with
  // it (UX3 6.3). Scanning only the closed page would leave the popover, its
  // items, and its contrast unverified. On /backend, so the "this page" marker
  // is part of the scan.
  await page
    .getByRole("banner")
    .getByRole("button", { name: /résumé/i })
    .click();
  await expect(page.locator("#resume-menu")).toBeVisible();

  expect(await blockingViolations(page)).toEqual([]);
});
