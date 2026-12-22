import { describe, expect, it } from "vitest";
import { getPublishedModeIntro } from "@/domain/content/selectors";
import {
  LEGACY_RESUME_PATH,
  MAIN_CONTENT_ID,
  RESUME_PATHS,
  ROUTES,
  SECTION_IDS,
} from "@/lib/constants";

describe("section anchors", () => {
  const ids = Object.values(SECTION_IDS);

  it("are unique", () => {
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("use lowercase kebab-case so they are valid, stable URL fragments", () => {
    for (const id of ids) {
      expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
    }
  });

  // FAC-NAV-002's header section links are superseded by the V3 header (UX3
  // 6); what remains are the in-page targets the V3 pages link to.
  it("cover the V3 page targets and the footer (UX3 7.1–7.3, 7.7)", () => {
    expect(ids).toEqual([
      "profile",
      "career",
      "work",
      "education",
      "backend-work",
      "infrastructure-work",
      "contact",
    ]);
  });

  it("keep every hero action's target in step with its content", () => {
    expect(getPublishedModeIntro("overall")?.action.targetId).toBe(SECTION_IDS.profile);
    expect(getPublishedModeIntro("backend")?.action.targetId).toBe(SECTION_IDS.backendWork);
    expect(getPublishedModeIntro("infrastructure")?.action.targetId).toBe(
      SECTION_IDS.infrastructureWork,
    );
  });

  it("does not collide with the skip-to-content target", () => {
    expect(ids).not.toContain(MAIN_CONTENT_ID);
  });
});

describe("résumé paths", () => {
  it("give each variant its own root-relative path (DEC-073)", () => {
    expect(RESUME_PATHS).toEqual({
      backend: "/resume/backend.pdf",
      infrastructure: "/resume/infrastructure.pdf",
    });
  });

  it("end in .pdf so FAC-RESUME-001 format validation can rely on them", () => {
    for (const path of [...Object.values(RESUME_PATHS), LEGACY_RESUME_PATH]) {
      expect(path.endsWith(".pdf"), path).toBe(true);
    }
  });

  it("keep the v1 and v2 path apart from both, since it only redirects", () => {
    expect(LEGACY_RESUME_PATH).toBe("/resume.pdf");
    expect(Object.values(RESUME_PATHS)).not.toContain(LEGACY_RESUME_PATH);
  });
});

describe("routes", () => {
  it("match the approved public route inventory (DEC-024, DEC-056)", () => {
    expect(ROUTES.home).toBe("/");
    expect(ROUTES.backend).toBe("/backend");
    expect(ROUTES.infrastructure).toBe("/infrastructure");
    expect(ROUTES.projects).toBe("/projects");
    expect(ROUTES.projectDetail("example-slug")).toBe("/projects/example-slug");
  });

  it("builds detail routes under the projects index", () => {
    expect(ROUTES.projectDetail("a").startsWith(`${ROUTES.projects}/`)).toBe(true);
  });
});
