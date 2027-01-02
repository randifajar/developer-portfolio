import { expect, test, type Page } from "@playwright/test";

/**
 * Where the hero's and the header's parts sit (UX3 5, 6.3, 7.6; DEC-095, DEC-106).
 *
 * The approved V3 hero ran the surname across the photograph's edge. On a wide
 * screen a fifth of it lost its contrast against the sky, and nothing measured
 * that: the contrast tests check colour pairs, not where text lands. These
 * measure positions in a browser, at the widths the V3 refinement review asked
 * for and at the widths where the layout changes.
 *
 * Motion is reduced, so the entrance never moves what is being measured.
 */
test.use({ contextOptions: { reducedMotion: "reduce" } });

const MODES = [
  { name: "Overall", path: "/" },
  { name: "Backend", path: "/backend" },
  { name: "Infrastructure", path: "/infrastructure" },
] as const;

const SIZES = [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 860, height: 1000 },
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1848, height: 900 },
  { width: 1920, height: 1080 },
] as const;

interface Size {
  readonly width: number;
  readonly height: number;
}

/** From this width the photograph sits beside the text; below it, above. */
const BESIDE = 860;
/** Up to this width the hero is as wide as the content below it. */
const SHARED_COLUMN = 1280;
/** At this width the header wraps, and the Résumé button starts its own row. */
const WRAPPED = 360;

/*
 * Loads the page at each size instead of resizing it. A browser catches up with
 * a new size over several frames, WebKit over a quarter of a second, and until
 * then it reports a mixture of the two sizes.
 */
async function openAt(page: Page, path: string, size: Size) {
  await page.setViewportSize(size);
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
}

/** How much of the screen shows what is below a hero without a photograph. */
function expectRoomBelow(roomBelow: number, size: Size, fills: boolean) {
  const at = `${size.width} × ${size.height}`;
  if (fills) {
    expect(roomBelow, `${at}: the hero does not fill the screen`).toBeLessThan(1);
  } else {
    expect(roomBelow, `${at}: nothing shows below the hero`).toBeGreaterThan(size.height * 0.15);
  }
}

const measure = (page: Page) =>
  page.evaluate(() => {
    const heading = document.querySelector("h1")!;
    const hero = heading.closest("section")!;
    // The text itself, not its box: a block's box spans the whole column.
    const textBox = (element: Element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getBoundingClientRect();
    };
    const root = document.documentElement;

    return {
      overflow: root.scrollWidth - root.clientWidth,
      textLeft: textBox(heading).left,
      textRight: Math.max(
        ...[...hero.querySelectorAll("[data-hero-line] > span, [data-hero-rest]")].map(
          (element) => textBox(element).right,
        ),
      ),
      photographLeft: hero.querySelector("[data-photograph]")?.getBoundingClientRect().left,
      contentLeft: textBox(document.querySelector("main h2")!).left,
      roomBelow: window.innerHeight - hero.getBoundingClientRect().bottom,
      modesLeft: document.querySelector("header nav")!.getBoundingClientRect().left,
      spaceRightOfResume:
        root.clientWidth -
        document
          .querySelector('header button[popovertarget="resume-menu"]')!
          .getBoundingClientRect().right,
    };
  });

for (const mode of MODES) {
  test(`${mode.name}: the hero and the header keep their places at every width`, async ({
    page,
  }) => {
    for (const size of SIZES) {
      const at = `${size.width} × ${size.height}`;
      await openAt(page, mode.path, size);
      const box = await measure(page);

      expect(box.overflow, `${at}: the page scrolls sideways`).toBeLessThanOrEqual(1);

      // One margin for the hero's text and the header's controls.
      expect(
        Math.abs(box.textLeft - box.modesLeft),
        `${at}: the text and the mode switch start apart`,
      ).toBeLessThan(1);
      if (size.width > WRAPPED) {
        expect(
          Math.abs(box.spaceRightOfResume - box.textLeft),
          `${at}: the left and right margins differ`,
        ).toBeLessThan(1);
      }
      if (size.width <= SHARED_COLUMN) {
        expect(
          Math.abs(box.textLeft - box.contentLeft),
          `${at}: the text starts apart from the content below`,
        ).toBeLessThan(1);
      }

      if (mode.name === "Overall") {
        expect(box.photographLeft, `${at}: no photograph`).toBeDefined();
        if (size.width >= BESIDE) {
          expect(box.textRight, `${at}: the text enters the photograph`).toBeLessThan(
            box.photographLeft!,
          );
        }
        expect(box.roomBelow, `${at}: the hero does not fill the screen`).toBeLessThan(1);
      } else {
        expect(box.photographLeft, `${at}: a photograph`).toBeUndefined();
        // With a mouse and room for it, the sky is behind the hero (DEC-106).
        expectRoomBelow(box.roomBelow, size, size.width >= BESIDE);
      }
    }
  });
}

test.describe("on a touch screen", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "One engine imitates a touch screen.");
  test.use({ hasTouch: true, isMobile: true });

  test("a hero without a photograph leaves room for the page below it", async ({ page }) => {
    for (const size of [
      { width: 390, height: 844 },
      { width: 1180, height: 820 },
    ]) {
      await openAt(page, "/backend", size);
      // The sky needs a mouse, so it is not there, and the hero does not wait for it.
      expectRoomBelow((await measure(page)).roomBelow, size, false);
    }
  });
});

test("with enlarged browser text, the line above the name wraps before the photograph", async ({
  page,
}) => {
  await openAt(page, "/", { width: 1024, height: 768 });
  const line = page.locator("[data-hero-rest]").first();
  await page.addStyleTag({ content: "html { font-size: 150%; }" });
  // The larger text can arrive a moment after the style: 0.74rem of 24 px.
  await expect(line).toHaveCSS("font-size", "17.76px");

  const { photographLeft } = await measure(page);
  const lineRight = await line.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect().right;
  });

  expect(lineRight).toBeLessThan(photographLeft!);
});

test("the Résumé menu opens under its button at every width", async ({ page }) => {
  const button = page.getByRole("banner").getByRole("button", { name: /résumé/i });
  const menu = page.locator("#resume-menu");

  for (const size of SIZES) {
    const at = `${size.width} × ${size.height}`;
    await openAt(page, "/", size);
    await button.click();
    await expect(menu).toBeVisible();

    // The menu is placed below the header's measured height, which is known
    // only once the page has hydrated.
    await expect(async () => {
      const [from, to] = [(await button.boundingBox())!, (await menu.boundingBox())!];
      expect(to.y, `${at}: the menu covers its button`).toBeGreaterThan(from.y + from.height);
      if (size.width > WRAPPED) {
        const apart = Math.abs(from.x + from.width - (to.x + to.width));
        expect(apart, `${at}: the right edges are ${apart} px apart`).toBeLessThan(1);
      }
    }).toPass({ timeout: 5_000 });
  }
});
