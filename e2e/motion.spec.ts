import { expect, test, type Page } from "@playwright/test";

/**
 * Motion (UX3 8; V3 P8), in real engines.
 *
 * These count what the hero animates rather than timing frames, which would
 * make them flaky: the mode change must animate when motion is allowed and
 * must not when it is reduced, and in both cases must settle on the new copy.
 */

/** Counts the hero's own Web Animations as they start. */
async function countHeroAnimations(page: Page) {
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    (window as unknown as { heroAnimations: number }).heroAnimations = 0;
    Element.prototype.animate = function (...args: Parameters<typeof animate>) {
      const animation = animate.apply(this, args);
      // The id is set right after creation, so count on the next microtask.
      queueMicrotask(() => {
        if (animation.id === "mode-hero") {
          (window as unknown as { heroAnimations: number }).heroAnimations += 1;
        }
      });
      return animation;
    };
  });
}

const heroAnimations = (page: Page) =>
  page.evaluate(() => (window as unknown as { heroAnimations: number }).heroAnimations);

const halo = (page: Page) => page.locator("section[data-surface] > div[aria-hidden]").first();

test.describe("with motion allowed", () => {
  test("the hero's entrance moves its contents without fading them (V3 P8, DEC-081)", async ({
    page,
  }) => {
    await page.goto("/");
    // The entrance's CSS animations fill both ways, so they can still be read
    // once they have finished. Each frame that sets an opacity below 1 would
    // leave part of the hero half-drawn after it first paints.
    const entrance = await page.evaluate(() =>
      document.getAnimations().flatMap((animation) => {
        const effect = animation.effect as KeyframeEffect | null;
        const target = effect?.target;
        if (!effect || !(target instanceof Element) || !target.closest("[data-hero-entrance]")) {
          return [];
        }
        const name = (animation as CSSAnimation).animationName;
        const faded = effect
          .getKeyframes()
          .some((frame) => frame.opacity !== undefined && Number(frame.opacity) < 1);
        return [{ name, photograph: target.matches("[data-photograph]"), faded }];
      }),
    );

    expect(entrance.filter((animation) => animation.photograph)).toEqual([
      { name: "hero-photo-rise", photograph: true, faded: false },
    ]);
    expect(entrance.filter((animation) => animation.faded)).toEqual([]);
  });

  test("a mode change animates the hero copy and settles on the new heading", async ({ page }) => {
    await countHeroAnimations(page);
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    await page
      .getByRole("navigation", { name: "Modes" })
      .getByRole("link", { name: "Backend" })
      .click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Behind the Application\./i);
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    expect(await heroAnimations(page)).toBeGreaterThan(0);
  });

  /*
   * The Overall hero is taller than the other two (DEC-095), and the page below
   * changes at the click, before the old text has left. In between, the old
   * text must not jump, and the new page must neither show under the hero nor
   * move once the hero takes its own height.
   */
  for (const { from, to, section } of [
    { from: "/", to: "/backend", section: "backend-work" },
    { from: "/backend", to: "/", section: "profile" },
  ]) {
    test(`from ${from} to ${to} nothing jumps while the hero changes height`, async ({ page }) => {
      await page.goto(from);
      await page.waitForLoadState("networkidle");

      const { textBefore, frames } = await page.evaluate(
        async ({ to, section }) => {
          const heading = () => document.querySelector("h1")!;
          const hero = heading().closest("section")!;
          const oldText = heading().textContent;
          const textBefore = heading().getBoundingClientRect().top;
          const frames = [];

          document.querySelector<HTMLElement>(`header nav a[href="${to}"]`)!.click();
          // Until half a second after the new text has replaced the old.
          let end = performance.now() + 5000;
          let swapped = false;
          while (performance.now() < end) {
            await new Promise(requestAnimationFrame);
            if (!swapped && heading().textContent !== oldText) {
              swapped = true;
              end = performance.now() + 500;
            }
            const next = document.getElementById(section);
            if (!next) continue;
            const atBottom = document.elementFromPoint(
              window.innerWidth / 2,
              window.innerHeight - 10,
            );
            frames.push({
              leaving: !swapped,
              textTop: heading().getBoundingClientRect().top,
              nextTop: next.getBoundingClientRect().top,
              heroCoversBottom: hero.contains(atBottom),
            });
          }
          return { textBefore, frames };
        },
        { to, section },
      );

      const leaving = frames.filter((frame) => frame.leaving);
      expect(leaving.length, "no frame was seen while the text was leaving").toBeGreaterThan(0);
      expect(frames.length, "the new text never arrived").toBeGreaterThan(leaving.length);
      for (const frame of leaving) {
        expect(frame.heroCoversBottom, "the next page shows under the hero").toBe(true);
        expect(Math.abs(frame.textTop - textBefore), "the leaving text jumps").toBeLessThan(1);
      }
      const places = frames.map((frame) => frame.nextTop);
      expect(Math.max(...places) - Math.min(...places), "the next page moves").toBeLessThan(1);
    });
  }

  test("the pointer light follows a mouse over the hero", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium", "Hover emulation is checked in one engine.");
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const hero = page.getByRole("region", { name: "Randi Fajar Wicaksono" });
    const box = (await hero.boundingBox())!;
    await page.mouse.move(box.x + 200, box.y + 200);
    await page.mouse.move(box.x + 260, box.y + 240);

    await expect.poll(() => halo(page).evaluate((element) => element.style.opacity)).toBe("1");
  });
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("a mode change swaps the copy without animating it (UX3 8.6)", async ({ page }) => {
    await countHeroAnimations(page);
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    await page
      .getByRole("navigation", { name: "Modes" })
      .getByRole("link", { name: "Backend" })
      .click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Behind the Application\./i);
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    expect(await heroAnimations(page)).toBe(0);
  });

  test("there is no pointer light", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const hero = page.getByRole("region", { name: "Randi Fajar Wicaksono" });
    const box = (await hero.boundingBox())!;
    await page.mouse.move(box.x + 200, box.y + 200);
    await page.mouse.move(box.x + 260, box.y + 240);

    expect(await halo(page).evaluate((element) => element.style.opacity)).not.toBe("1");
  });
});
