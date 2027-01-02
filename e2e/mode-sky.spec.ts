import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * The sky behind the mode heroes, on a real page (UX3 8.3, DEC-105).
 *
 * The sky refuses graphics that the processor draws by itself, which is all a
 * test machine has. The other suites therefore see the hero without it, as a
 * visitor without a graphics chip does; the first test here checks that they
 * do. The rest asks Chromium to draw it anyway, in a small window, and then
 * checks what a visitor can do with it.
 */
test.skip(({ browserName }) => browserName !== "chromium", "One engine draws it in software.");

/** From 860 px the sky can show. Every pixel less is drawn sooner. */
test.use({ viewport: { width: 880, height: 560 } });

const root = (page: Page) => page.locator("html");
const canvas = (page: Page) => page.locator("canvas[data-sky-canvas]");
const modes = (page: Page) => page.getByRole("navigation", { name: "Modes" });

interface Drawing {
  /** One star in this many is drawn. They are what takes the processor longest. */
  readonly oneStarIn: number;
  /** Pixels drawn for each of the page's. */
  readonly sharpness: number;
}

/** Enough to see that something happens. */
const COARSE: Drawing = { oneStarIn: 20, sharpness: 0.25 };
/** Enough to measure what is behind a word. */
const SHARP: Drawing = { oneStarIn: 8, sharpness: 1 };

/**
 * Lets the sky draw in software, and lets time pass in it by the picture rather
 * than by the clock: as slow as this is, it would otherwise judge the computer
 * too slow, and stand still.
 */
async function drawInSoftware(page: Page, drawing: Drawing) {
  await page.addInitScript(({ oneStarIn, sharpness }) => {
    const graphics = WebGL2RenderingContext.prototype;
    const ask = graphics.getParameter;
    graphics.getParameter = function (name) {
      const answer = ask.call(this, name);
      return typeof answer === "string" ? "a graphics chip" : answer;
    };
    graphics.clientWaitSync = function () {
      return this.ALREADY_SIGNALED;
    };
    const drawStars = graphics.drawArraysInstanced;
    graphics.drawArraysInstanced = function (shape, first, corners, stars) {
      drawStars.call(this, shape, first, corners, Math.ceil(stars / oneStarIn));
    };
    Object.defineProperty(window, "devicePixelRatio", { value: sharpness });

    const next = window.requestAnimationFrame.bind(window);
    let time = 0;
    window.requestAnimationFrame = (draw) => next(() => draw((time += 1000 / 30)));
  }, drawing);
}

async function openWithSky(page: Page, path: string, drawing = COARSE) {
  await drawInSoftware(page, drawing);
  await page.goto(path);
  await expect(canvas(page)).toBeAttached({ timeout: 30_000 });
  await expect(canvas(page)).toHaveCSS("opacity", "1");
}

/** A place in the sky with nothing in front of it, in this window. */
const SKY = { x: 560, y: 190 };

test("without a graphics chip the hero stays as it is", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  // The sky starts after the page, so it would be here by now.
  await page.waitForTimeout(1500);

  await expect(canvas(page)).toHaveCount(0);
  await expect(root(page)).not.toHaveAttribute("data-sky");
  await expect(page.getByRole("region", { name: "Randi Fajar Wicaksono" })).toHaveCSS(
    "background-color",
    "rgb(7, 11, 18)",
  );
  await expect(page.getByRole("button", { name: /moving background/ })).toHaveCount(0);
});

test.describe("drawn in software", () => {
  test.describe.configure({ timeout: 120_000 });

  test("dragging turns a galaxy, holding opens the black hole, and both end", async ({ page }) => {
    await openWithSky(page, "/backend");
    await expect(root(page)).toHaveAttribute("data-sky", "moving");

    await test.step("dragging", async () => {
      await page.mouse.move(SKY.x, SKY.y);
      await page.mouse.down();
      await page.mouse.move(SKY.x + 40, SKY.y + 60, { steps: 4 });
      await expect(root(page)).toHaveAttribute("data-sky-turn");
      // Staying still after a drag opens nothing.
      await page.waitForTimeout(900);
      await expect(root(page)).not.toHaveAttribute("data-sky-hold");
      await page.mouse.up();
      await expect(root(page)).not.toHaveAttribute("data-sky-turn");
    });

    await test.step("holding", async () => {
      // The black hole is prepared a little after the sky.
      await expect(async () => {
        await page.mouse.move(SKY.x, SKY.y);
        await page.mouse.down();
        await expect(root(page)).toHaveAttribute("data-sky-hold", "", { timeout: 1500 });
      }).toPass();
      for (const part of ["body > header", "main", "footer"]) {
        await expect(page.locator(part)).toHaveCSS("opacity", "0");
      }
      await page.mouse.up();
      await expect(root(page)).not.toHaveAttribute("data-sky-hold");
      for (const part of ["body > header", "main", "footer"]) {
        await expect(page.locator(part)).toHaveCSS("opacity", "1");
      }
    });

    await test.step("links and words keep their job", async () => {
      const link = (await page.getByRole("link", { name: "Explore backend work" }).boundingBox())!;
      await page.mouse.move(link.x + link.width / 2, link.y + link.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(700);
      await expect(root(page)).not.toHaveAttribute("data-sky-hold");
      await page.mouse.up();
      await expect(page).toHaveURL(/#backend-work$/);

      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      const word = (await page.locator("[data-hero-line] > span").last().boundingBox())!;
      await page.mouse.move(word.x + 10, word.y + word.height / 2);
      await page.mouse.down();
      await page.mouse.move(word.x + 200, word.y + word.height / 2, { steps: 4 });
      await expect(root(page)).not.toHaveAttribute("data-sky-turn");
      await page.mouse.up();
      expect(await page.evaluate(() => String(window.getSelection()).length)).toBeGreaterThan(2);
    });
  });

  test("the header lets the sky through at the top of the page only", async ({ page }) => {
    await openWithSky(page, "/infrastructure");
    const header = page.locator("body > header");

    await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await page.mouse.wheel(0, 300);
    await expect(header).toHaveCSS("background-color", "rgb(7, 11, 18)");
    await page.mouse.wheel(0, -400);
    await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  });

  test("the pause button stops it, also across a mode change (WCAG 2.2.2)", async ({ page }) => {
    await openWithSky(page, "/");
    await page.evaluate(() => {
      const counter = window as unknown as { pictures: number };
      counter.pictures = 0;
      const draw = WebGL2RenderingContext.prototype.drawArraysInstanced;
      WebGL2RenderingContext.prototype.drawArraysInstanced = function (...args) {
        counter.pictures += 1;
        return draw.apply(this, args);
      };
    });
    const pictures = () =>
      page.evaluate(() => (window as unknown as { pictures: number }).pictures);
    await expect.poll(pictures).toBeGreaterThan(4);

    // With the keyboard: a mouse is not the only way to it.
    await page.getByRole("button", { name: "Pause the moving background" }).press("Enter");
    await expect(page.getByRole("button", { name: "Play the moving background" })).toBeFocused();
    await expect(root(page)).toHaveAttribute("data-sky", "still");
    await page.waitForTimeout(500);
    const paused = await pictures();
    await page.waitForTimeout(1000);
    expect(await pictures()).toBe(paused);

    await modes(page).getByRole("link", { name: "Backend" }).click();
    await expect(page.getByText("Andromeda, about 2.5 million light-years away")).toBeVisible();
    await expect(root(page)).toHaveAttribute("data-sky", "still");

    await page.getByRole("button", { name: "Play the moving background" }).click();
    await expect(root(page)).toHaveAttribute("data-sky", "moving");
  });

  test("leaving the modes takes the sky away", async ({ page }) => {
    await openWithSky(page, "/");
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.getByRole("contentinfo").getByRole("link", { name: "Projects" }).first().click();

    await expect(page).toHaveURL(/\/projects$/);
    await expect(canvas(page)).toHaveCount(0);
    await expect(root(page)).not.toHaveAttribute("data-sky");
    await expect(root(page)).not.toHaveAttribute("data-sky-top");
  });

  /*
   * The contrast tests check colours against colours. Here the background is a
   * picture that moves, so this reads the pixels behind every word. The sky
   * promises to stay dark enough there (DEC-052). The Milky Way, once it is
   * turned, comes closest to the words.
   */
  for (const { name, path } of [
    { name: "Overall", path: "/" },
    { name: "Backend", path: "/backend" },
    { name: "Infrastructure", path: "/infrastructure" },
  ]) {
    test(`${name}: every word in front of the sky can be read`, async ({ page }) => {
      await openWithSky(page, path, SHARP);

      // The sky has to have drawn a picture since the words arrived.
      await expect(() => expectReadable(page)).toPass({ timeout: 20_000 });

      if (name === "Overall") {
        await page.mouse.move(SKY.x - 260, SKY.y);
        await page.mouse.down();
        await page.mouse.move(SKY.x - 240, SKY.y + 190, { steps: 2 });
        const weAreHere = page.locator("[data-sky-marker]");
        await expect
          .poll(() => weAreHere.evaluate((element) => Number(getComputedStyle(element).opacity)), {
            timeout: 30_000,
          })
          .toBeGreaterThan(0.9);
        await expectReadable(page);
        await page.mouse.up();
      }

      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations.filter(({ impact }) => impact === "critical" || impact === "serious"),
      ).toEqual([]);
    });
  }
});

/** Compares every word in front of the sky with the brightest pixel behind it. */
async function expectReadable(page: Page) {
  const words = await page.evaluate(() => {
    const found = [];
    for (const element of document.querySelectorAll(
      "[data-hero-line] > span, [data-hero-rest], [data-sky-caption], body > header a",
    )) {
      const range = document.createRange();
      range.selectNodeContents(element);
      // The active mode stands on its own pill, not on the sky.
      if (element.matches('[aria-current="page"]')) continue;
      for (const { left, top, width, height } of range.getClientRects()) {
        if (width < 2) continue;
        const colour = getComputedStyle(element).color;
        found.push({ text: element.textContent, colour, left, top, width, height });
      }
    }
    return found;
  });
  expect(words.length).toBeGreaterThan(5);

  const style = await page.addStyleTag({
    content: `[data-hero-line] *, [data-hero-rest], [data-hero-rest] *, [data-sky-caption],
      body > header a, body > header a * { color: transparent !important; transition: none !important; }
      [data-hero-rest] > span { background: none !important; }`,
  });
  const picture = (await page.screenshot()).toString("base64");
  await style.evaluate((element) => (element as Element).remove());

  const { contrasts, brightestAnywhere } = await page.evaluate(
    async ({ picture, words }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${picture}`;
      await image.decode();
      const copy = document.createElement("canvas");
      copy.width = image.width;
      copy.height = image.height;
      const context = copy.getContext("2d", { willReadFrequently: true })!;
      context.drawImage(image, 0, 0);

      const linear = (part: number) =>
        part <= 10 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4;
      const luminance = (r = 0, g = 0, b = 0) =>
        0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

      const brightestIn = (left: number, top: number, width: number, height: number) => {
        const { data } = context.getImageData(
          Math.round(left),
          Math.round(top),
          Math.max(1, Math.round(width)),
          Math.max(1, Math.round(height)),
        );
        let brightest = 0;
        for (let at = 0; at < data.length; at += 4) {
          brightest = Math.max(brightest, luminance(data[at], data[at + 1], data[at + 2]));
        }
        return brightest;
      };

      return {
        contrasts: words.map(({ text, colour, left, top, width, height }) => {
          const own = luminance(...colour.match(/[\d.]+/g)!.map(Number));
          return { text, contrast: (own + 0.05) / (brightestIn(left, top, width, height) + 0.05) };
        }),
        // Where the galaxy is: on the left of the photograph, or else on the right of the words.
        brightestAnywhere: brightestIn(
          document.querySelector("[data-photograph]") ? 0 : copy.width / 2,
          130,
          copy.width / 2,
          150,
        ),
      };
    },
    { picture, words },
  );

  expect(brightestAnywhere, "there is no sky to read against").toBeGreaterThan(0.15);
  expect(contrasts.filter(({ contrast }) => contrast < 4.8)).toEqual([]);
}
