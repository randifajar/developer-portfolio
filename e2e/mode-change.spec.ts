import { expect, test, type Page } from "@playwright/test";

/**
 * Scroll and focus on a mode change (UX3 6.5, V3 plan 3.3 and 8).
 *
 * The hero persists across the three mode routes, so the router's own scroll
 * handling cannot be left to decide where a mode change lands: it scrolls the
 * page below the hero into view, which on a phone is past the hero, and it
 * leaves focus on the link that was pressed. ModeHero resets the scroll and
 * moves focus to the new heading. These check each way into a mode route in
 * a real browser, in all three engines, against the production build.
 */

const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

/**
 * Load a page and wait until it is idle, so it has hydrated before the test
 * interacts with it.
 *
 * Observed: in a full parallel run, WebKit at phone width once missed the
 * five-second URL assertion after a click, though the same test passed 28
 * times out of 28 on its own. Inferred, not proven: the click raced
 * hydration. `goto` resolves at the load event, React 19 hydrates in time
 * slices that can outlast it, and a link is not handled as a client
 * navigation until it has hydrated. Waiting for the page to settle removes
 * that race whatever its exact timing; a visitor does not click at automation
 * speed the moment a page loads.
 */
async function gotoHydrated(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

async function scrollToBottom(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(() => scrollY(page)).toBeGreaterThan(200);
}

const modes = (page: Page) => page.getByRole("navigation", { name: "Modes" });

for (const viewport of [
  { name: "desktop", width: 1280, height: 800 },
  { name: "phone", width: 375, height: 667 },
]) {
  test.describe(`on a ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("a mode change from mid-page lands at the top, focus on the new heading", async ({
      page,
    }) => {
      await gotoHydrated(page, "/");
      await scrollToBottom(page);

      await modes(page).getByRole("link", { name: "Backend" }).click();

      await expect(page).toHaveURL(/\/backend$/);
      const heading = page.getByRole("heading", { level: 1 });
      await expect(heading).toHaveText(/Behind the Application\./i);
      await expect(heading).toBeFocused();
      await expect.poll(() => scrollY(page)).toBe(0);
    });

    test("arriving from the projects pages does the same", async ({ page }) => {
      await gotoHydrated(page, "/projects");
      await scrollToBottom(page);

      await page
        .getByRole("contentinfo")
        .getByRole("navigation", { name: "Pages" })
        .getByRole("link", { name: "Overall" })
        .click();

      await expect(page).toHaveURL(/\/$/);
      const heading = page.getByRole("heading", { level: 1 });
      await expect(heading).toHaveText(/Randi Fajar Wicaksono/);
      await expect(heading).toBeFocused();
      await expect.poll(() => scrollY(page)).toBe(0);
    });
  });
}

test("a page load moves neither focus nor scroll", async ({ page }) => {
  await gotoHydrated(page, "/backend");

  await expect(page.getByRole("heading", { level: 1 })).not.toBeFocused();
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

/*
 * The heroes differ in height (DEC-095). Back restores a scroll position
 * measured under the hero the visitor left, so that hero has to be there again
 * by then: one that came a moment later would push the page away from the place
 * it had just returned to. On a phone held sideways the heights depend on how
 * much text each hero has, so that is tested too.
 */
for (const viewport of [
  { width: 1280, height: 720 },
  { width: 844, height: 390 },
]) {
  for (const { path, away, section } of [
    { path: "/", away: "Backend", section: /two disciplines/i },
    { path: "/backend", away: "Overall", section: /backend roles/i },
  ]) {
    test(`Back from ${away} returns to the place the visitor left, at ${viewport.width} px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await gotoHydrated(page, path);
      const region = page.getByRole("region", { name: section });
      const place = () => region.evaluate((element) => element.getBoundingClientRect().top);
      await region.evaluate((element) => element.scrollIntoView({ block: "center" }));
      await expect.poll(() => scrollY(page)).toBeGreaterThan(200);
      const before = await place();
      const heading = await page.getByRole("heading", { level: 1 }).textContent();

      // With the mouse, as a visitor does. Playwright's own click scrolls the
      // page first, even for a link in the sticky header, and the browser would
      // then return to that place: 368 px away in Chromium.
      const link = (await modes(page).getByRole("link", { name: away }).boundingBox())!;
      await page.mouse.click(link.x + link.width / 2, link.y + link.height / 2);
      await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(heading!);
      await expect.poll(() => scrollY(page)).toBe(0);

      await page.goBack();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading!);
      await expect.poll(async () => Math.abs((await place()) - before)).toBeLessThan(2);
    });
  }
}

/*
 * A visitor who lands on a projects page meets the hero only later. Back has to
 * be told from a click for them too: a click moves focus to the new heading,
 * and Back does not (UX3 6.5).
 */
test("Back moves no focus for a visitor who landed on a projects page", async ({ page }) => {
  await gotoHydrated(page, "/projects");
  const heading = page.getByRole("heading", { level: 1 });

  await modes(page).getByRole("link", { name: "Overall" }).click();
  await expect(heading).toHaveText(/Randi Fajar Wicaksono/);
  await modes(page).getByRole("link", { name: "Backend" }).click();
  await expect(heading).toHaveText(/Behind the Application\./i);
  await expect(heading).toBeFocused();

  await page.goBack();
  await expect(heading).toHaveText(/Randi Fajar Wicaksono/);
  await expect(heading).not.toBeFocused();
});

test("a visitor who changes their mind at once still sees the hero's text", async ({ page }) => {
  await gotoHydrated(page, "/");

  // The second click comes as soon as the page has changed, when the text has
  // only begun to leave, which takes about 300 ms. Any earlier and the visitor
  // would still be on Overall, with nothing to come back from; much later and
  // the text would be gone. Clicked from inside the page, so that the gap does
  // not depend on how fast this test runs.
  await page.evaluate(async () => {
    const mode = (path: string) =>
      document.querySelector<HTMLElement>(`header nav a[href="${path}"]`)!;
    mode("/backend").click();
    while (mode("/backend").getAttribute("aria-current") !== "page") {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    mode("/").click();
  });

  await expect(page).toHaveURL(/\/$/);
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText(/Randi Fajar Wicaksono/);
  await expect(heading).toBeFocused();

  // Looked at once nothing moves any more: text that is about to disappear is
  // still visible at first.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter(({ id, playState }) => id === "mode-hero" && playState === "running").length,
      ),
    )
    .toBe(0);
  expect(
    await page
      .locator("[data-hero-line] > span, [data-hero-rest]")
      .evaluateAll((parts) => parts.map((part) => getComputedStyle(part).opacity)),
  ).toEqual(["1", "1", "1", "1"]);
});

test("five rapid mode changes settle on the last, consistently", async ({ page }) => {
  await gotoHydrated(page, "/");

  for (const name of ["Backend", "Infrastructure", "Overall", "Backend", "Infrastructure"]) {
    await modes(page).getByRole("link", { name }).click();
  }

  await expect(page).toHaveURL(/\/infrastructure$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Beyond Deployment\./i);
  await expect(modes(page).getByRole("link", { name: "Infrastructure" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.locator("h1")).toHaveCount(1);
});

test("Back and Forward move between modes by URL", async ({ page }) => {
  await gotoHydrated(page, "/");
  await modes(page).getByRole("link", { name: "Backend" }).click();
  await expect(page).toHaveURL(/\/backend$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Randi Fajar Wicaksono/);

  await page.goForward();
  await expect(page).toHaveURL(/\/backend$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Behind the Application\./i);
});
