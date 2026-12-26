import { expect, test } from "@playwright/test";
import { projects } from "@/content/projects";
import {
  getPublishedCaseStudiesFor,
  getPublishedProjectOverviews,
  getPublishedProjects,
} from "@/domain/content/selectors";

/**
 * What the filter shows, derived from the content rather than typed in, so
 * publishing more work does not mean editing these tests. The page lists the
 * Published case studies, then the Published overviews, and a filter keeps that
 * order.
 */
const backendRows = [
  ...getPublishedCaseStudiesFor("backend"),
  ...getPublishedProjectOverviews("backend"),
].map((row) => row.title);
const allRowCount = getPublishedProjects().length + getPublishedProjectOverviews().length;

test.describe("Projects Index (FAC-PROJECTS-001, 004)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/projects");
  });

  test("responds with its own title", async ({ page }) => {
    await expect(page).toHaveTitle(/Projects/);
  });

  test("renders the sanitization note so sanitized work reads as deliberate", async ({ page }) => {
    await expect(
      page.getByText(/sanitized names, diagrams, and workflow descriptions/i),
    ).toBeVisible();
  });

  /**
   * Driven by what the server actually serves rather than by a hardcoded count,
   * so publishing the second case study does not require editing these.
   *
   * The empty state these replaced is no longer reachable now that a project is
   * Published. It remains covered by release validation, which is what refuses
   * a launch with too few case studies (FAC-PROJECTS-004).
   */
  /*
   * Rewritten for V3 P7: v2 rendered one card (an article) per project; V3
   * lists rows (UX3 7.4). The guarantee is the same — every reachable case
   * study is listed and linked, and nothing else is a case study.
   */
  test("lists and links every publicly reachable case study", async ({ page, request }) => {
    const reachable: string[] = [];

    for (const project of projects) {
      if ((await request.get(`/projects/${project.slug}`)).status() === 200) {
        reachable.push(project.title);
      }
    }

    const caseStudyLinks = page
      .getByRole("region", { name: "Project list" })
      .getByRole("link", { name: /^Read the case study: / });

    await expect(caseStudyLinks).toHaveCount(reachable.length);

    for (const title of reachable) {
      await expect(page.getByRole("link", { name: `Read the case study: ${title}` })).toBeVisible();
    }
  });

  test("names no hidden project anywhere on the page", async ({ page, request }) => {
    const body = (await page.textContent("body")) ?? "";

    for (const project of projects) {
      if ((await request.get(`/projects/${project.slug}`)).status() === 200) continue;

      expect(body, project.slug).not.toContain(project.title);
    }
  });

  test("invents no placeholder or Coming Soon card (FAC-HOME-004)", async ({ page }) => {
    const body = (await page.textContent("body")) ?? "";

    expect(body).not.toMatch(/coming soon/i);
    expect(body).not.toMatch(/lorem ipsum/i);
  });

  test("no horizontal overflow at 320 CSS pixels", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });

    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );

    expect(overflows).toBe(false);
  });
});

test.describe("Resume (FAC-RESUME-002)", () => {
  test("each Resume action resolves to a real PDF", async ({ page, request }) => {
    await page.goto("/");

    // The footer's links, one per published résumé, on every page (UX3 7.7).
    // The header's menu offers the same files and is covered in home.spec.ts.
    const actions = page.getByRole("contentinfo").getByRole("link", { name: /résumé/i });

    await expect(actions).toHaveCount(2);

    for (const action of await actions.all()) {
      await expect(action).toBeVisible();

      const href = await action.getAttribute("href");
      const response = await request.get(href ?? "");

      // FAC-RESUME-003 and NFAC-REL-002: the site must never advertise a Resume
      // it cannot deliver. Asserting the link exists proves nothing on its own —
      // a 404 behind it would still be a broken promise to a recruiter.
      expect(response.status(), href ?? "").toBe(200);
      expect(response.headers()["content-type"], href ?? "").toContain("pdf");
    }
  });

  test("opens in a new tab without handing the opener away", async ({ page }) => {
    await page.goto("/");

    // The footer's links, on every page (UX3 7.7). The header's menu offers
    // the same files and is covered in home.spec.ts.
    const actions = page.getByRole("contentinfo").getByRole("link", { name: /résumé/i });

    for (const action of await actions.all()) {
      const rel = (await action.getAttribute("rel")) ?? "";

      expect(await action.getAttribute("target")).toBe("_blank");
      expect(rel).toContain("noopener");
      expect(rel).toContain("noreferrer");
    }
  });

  /*
   * /resume.pdf was the only résumé path in v1 and v2, and it is on CVs and
   * applications already sent. It redirects to the backend résumé rather than
   * serving a copy (DEC-073), and the redirect has to be permanent, so a search
   * engine or a link checker updates to the canonical file.
   */
  test("the v1 and v2 /resume.pdf redirects permanently to the backend résumé", async ({
    request,
  }) => {
    const redirect = await request.get("/resume.pdf", { maxRedirects: 0 });

    expect(redirect.status()).toBe(308);
    expect(redirect.headers()["location"]).toBe("/resume/backend.pdf");

    const followed = await request.get("/resume.pdf");

    expect(followed.url()).toMatch(/\/resume\/backend\.pdf$/);
    expect(followed.status()).toBe(200);
    expect(followed.headers()["content-type"]).toContain("pdf");
  });
});

/**
 * The résumé at the foot of a case study (UX3 7.5, DEC-096). The infrastructure
 * case study used to offer the backend résumé, as every case study did.
 */
test.describe("A case study's résumé (DEC-096)", () => {
  const related = (page: import("@playwright/test").Page) =>
    page.getByRole("navigation", { name: "Related project navigation" });

  for (const { slug, label, path } of [
    {
      slug: "jury-process-management-integration",
      label: "Backend résumé",
      path: "/resume/backend.pdf",
    },
    {
      slug: "jenkins-ci-cd-migration-and-agent-modernization",
      label: "Infrastructure résumé",
      path: "/resume/infrastructure.pdf",
    },
  ]) {
    test(`${slug} offers the ${label}`, async ({ page, request }) => {
      await page.goto(`/projects/${slug}`);
      const link = related(page).getByRole("link", { name: /résumé/i });

      await expect(link).toHaveText(`${label} (opens in a new tab)`);
      await expect(link).toHaveAttribute("href", path);
      await expect(link).toHaveAttribute("target", "_blank");

      const response = await request.get(path);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toContain("pdf");
    });
  }

  test("the personal one opens the header's menu, and Escape returns to its button", async ({
    page,
  }) => {
    await page.goto("/projects/personal-developer-portfolio");
    await page.waitForLoadState("networkidle");
    const button = related(page).getByRole("button", { name: "Choose a résumé" });
    const menu = page.locator("#resume-menu");

    await button.click();
    await expect(menu).toBeInViewport();
    await expect(menu.getByRole("link")).toHaveCount(2);
    await expect(menu.getByRole("link").first()).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(button).toBeFocused();
  });
});

/**
 * The filter (UX3 7.4). Its state is the address, so it is checked where only
 * a browser can: across a reload, Back from a case study, the case study's own
 * back link, and with JavaScript off.
 */
test.describe("Projects filter (UX3 7.4, 7.5)", () => {
  const list = (page: import("@playwright/test").Page) =>
    page.getByRole("region", { name: "Project list" });

  test("keeps the chosen discipline across a reload", async ({ page }) => {
    await page.goto("/projects");
    await page.waitForLoadState("networkidle");

    // The personal portfolio has no discipline, so Backend is always a narrower
    // list than All; without that, this test could not tell a filter from none.
    expect(backendRows.length).toBeLessThan(allRowCount);

    await page.getByRole("button", { name: /^Backend/ }).click();
    await expect(page).toHaveURL(/\?discipline=backend$/);
    await expect(list(page).getByRole("heading", { level: 3 })).toHaveText(backendRows);

    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("button", { name: /^Backend/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(list(page).getByRole("heading", { level: 3 })).toHaveText(backendRows);
  });

  test("survives a visit to a case study, by Back and by the back link", async ({ page }) => {
    await page.goto("/projects?discipline=backend");
    await page.waitForLoadState("networkidle");

    await page
      .getByRole("link", { name: "Read the case study: Jury Process Management Integration" })
      .click();
    await expect(page).toHaveURL(/\/projects\/jury-process-management-integration$/);

    await page.goBack();
    await expect(page).toHaveURL(/\?discipline=backend$/);
    await expect(list(page).getByRole("heading", { level: 3 })).toHaveText(backendRows);

    await page.goForward();
    // The case study's own back link, in the page — not the footer's Projects.
    await page.getByRole("main").getByRole("link", { name: "Projects", exact: true }).click();
    await expect(page).toHaveURL(/\/projects\?discipline=backend$/);
  });

  test("a case study's two links back agree, and drop a filter it is outside (DEC-096)", async ({
    page,
  }) => {
    const main = page.getByRole("main");
    const top = main.getByRole("link", { name: "Projects", exact: true });
    const bottom = main.getByRole("link", { name: "Back to Projects" });

    await page.goto("/projects?discipline=infrastructure");
    await page.waitForLoadState("networkidle");
    await page.getByRole("link", { name: /^Read the case study: Jenkins/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Jenkins/);
    await expect(top).toHaveAttribute("href", "/projects?discipline=infrastructure");
    await expect(bottom).toHaveAttribute("href", "/projects?discipline=infrastructure");

    // Its neighbour is a backend case study, outside the filter.
    await main.getByRole("link", { name: /Jury Process Management Integration/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Jury/);
    await expect(top).toHaveAttribute("href", "/projects");
    await expect(bottom).toHaveAttribute("href", "/projects");

    await bottom.click();
    await expect(list(page).getByRole("heading", { level: 3 })).toHaveCount(allRowCount);
  });

  test("the index's way back lands on the selected work, not the top", async ({ page }) => {
    await page.goto("/projects");
    await page.waitForLoadState("networkidle");

    // The page's own "← Overall", not the header's mode switch.
    await page.getByRole("main").getByRole("link", { name: "Overall", exact: true }).click();

    await expect(page).toHaveURL(/\/#work$/);
    await expect(page.locator("#work")).toBeInViewport();
  });
});

test.describe("Projects filter without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("shows every project, whatever the address says", async ({ page }) => {
    await page.goto("/projects?discipline=infrastructure");

    await expect(
      page.getByRole("region", { name: "Project list" }).getByRole("heading", { level: 3 }),
    ).toHaveCount(allRowCount);
  });
});
