import { afterEach, describe, expect, it, vi } from "vitest";
import { contentSet } from "@/content/content-set";
import { projectOverviews } from "@/content/project-overviews";
import { projects } from "@/content/projects";
import { projectOverviewSchema } from "@/domain/content/schemas";
import { getPublishedResumeFor, getPublishedResumeVariants } from "@/domain/content/selectors";
import { validateContentSet } from "@/domain/content/validation";

/**
 * Project overviews (DEC-060) and résumé variants (DEC-059).
 *
 * Several guards here are allowlists, not denylists. Three of the résumé's
 * project titles carry internal application names, and a test that searched
 * for those names would have to spell them out, publishing them in a public
 * repository. Holding titles and technologies to an approved list catches them
 * without naming them, and catches anything else unapproved as well.
 */

afterEach(() => {
  vi.resetModules();
});

const [firstOverview] = projectOverviews;

describe("the project overview schema", () => {
  it("has no slug, so an overview cannot become a route", () => {
    expect("slug" in projectOverviewSchema.shape).toBe(false);
  });

  it("rejects an overview tagged with no discipline", () => {
    expect(() => projectOverviewSchema.parse({ ...firstOverview, disciplines: [] })).toThrow();
  });

  it("accepts an overview without technologies", () => {
    const { technologies: _technologies, ...withoutTechnologies } = firstOverview!;

    expect(() => projectOverviewSchema.parse(withoutTechnologies)).not.toThrow();
  });
});

describe("the real overviews", () => {
  /**
   * Both decisions are Randi's. On 2026-11-26 he approved the first five as
   * titled and kept the AI-assisted one Draft (OPEN-011). The Jenkins one was
   * then archived, because the case study of the same name replaced it
   * (DEC-091). Publication is his decision, so this fails the moment any
   * record's status changes without the list below being updated on purpose.
   */
  it("hold each record to the status Randi approved", () => {
    expect(
      new Map(projectOverviews.map((overview) => [overview.id, overview.publicationStatus])),
    ).toEqual(
      new Map([
        ["overview-jenkins-ci-cd-migration", "archived"],
        ["overview-notification-hub-aws-email-events", "published"],
        ["overview-configurable-data-tables", "published"],
        ["overview-notification-and-document-integrations", "published"],
        ["overview-evaluation-and-certification-platform", "published"],
        ["overview-ai-assisted-development", "draft"],
      ]),
    );
  });

  it("use only the six approved titles (DEC-060)", () => {
    const approved = new Set([
      "Jenkins CI/CD Migration and Agent Modernization",
      "Notification Hub and AWS Email Events",
      "Configurable Data Tables and Export Workflows",
      "Notification and Document Service Integrations",
      "Evaluation and Certification Platform",
      "AI-Assisted Development Across Three Applications",
    ]);

    expect(projectOverviews.map((overview) => overview.title).sort()).toEqual([...approved].sort());
  });

  /**
   * DEC-064 and the no-invented-claims rule together: a technology appears only
   * where the project's résumé line names it, and only at the detail level
   * Randi chose. Adding one means adding it here, deliberately.
   */
  it("list only approved technologies", () => {
    const approved = new Set(["Jenkins", "AWS EC2", "Docker Buildx", "AWS", "GraphQL", "MongoDB"]);

    for (const overview of projectOverviews) {
      for (const technology of overview.technologies ?? []) {
        expect(approved.has(technology), `${overview.id}: "${technology}"`).toBe(true);
      }
    }
  });

  it("tag every overview with at least one discipline", () => {
    for (const overview of projectOverviews) {
      expect(overview.disciplines.length, overview.id).toBeGreaterThan(0);
    }
  });
});

describe("overview selection", () => {
  it("returns the Published overviews in order, and never the archived or Draft one", async () => {
    const { getPublishedProjectOverviews } = await import("@/domain/content/selectors");

    expect(getPublishedProjectOverviews().map((overview) => overview.sortOrder)).toEqual([
      2, 3, 4, 5,
    ]);
  });

  it("filters Published overviews by discipline, in order", async () => {
    vi.doMock("@/content/project-overviews", () => ({
      projectOverviews: projectOverviews.map((overview) => ({
        ...overview,
        publicationStatus: "published",
      })),
    }));
    const { getPublishedProjectOverviews } = await import("@/domain/content/selectors");

    const infrastructure = getPublishedProjectOverviews("infrastructure");

    expect(infrastructure.map((overview) => overview.sortOrder)).toEqual([1, 2, 5, 6]);
    expect(getPublishedProjectOverviews()).toHaveLength(6);
  });

  it("rejects a Published restricted overview (FAC-PUBLISH-002)", () => {
    const overviews = projectOverviews.map((overview, index) =>
      index === 0
        ? {
            ...overview,
            publicationStatus: "published" as const,
            confidentialityClass: "restricted" as const,
          }
        : overview,
    );
    const rules = validateContentSet({ ...contentSet, projectOverviews: overviews }).map(
      (issue) => issue.rule,
    );

    expect(rules).toContain("no-published-private-or-restricted");
  });
});

describe("case-study disciplines (UX3 7.4)", () => {
  it("tags each professional case study with its side and leaves the portfolio untagged", () => {
    const bySlug = new Map(projects.map((project) => [project.slug, project]));

    expect(bySlug.get("jury-process-management-integration")?.disciplines).toEqual(["backend"]);
    expect(bySlug.get("jenkins-ci-cd-migration-and-agent-modernization")?.disciplines).toEqual([
      "infrastructure",
    ]);
    expect(bySlug.get("personal-developer-portfolio")?.disciplines).toBeUndefined();
  });
});

describe("résumé variants (DEC-059)", () => {
  it("offers a backend and an infrastructure résumé, each its own file (DEC-073)", () => {
    expect(getPublishedResumeFor("backend")?.publicPath).toBe("/resume/backend.pdf");
    expect(getPublishedResumeFor("infrastructure")?.publicPath).toBe("/resume/infrastructure.pdf");
  });

  it("lists only the variants with a Published résumé, which the copy is derived from (DEC-074)", () => {
    expect(getPublishedResumeVariants()).toEqual(["backend", "infrastructure"]);
  });
});
