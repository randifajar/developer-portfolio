import { describe, expect, it } from "vitest";
import { contentSet } from "@/content/content-set";
import { disciplineIntros, workAreas } from "@/content/discipline-pages";
import { experience } from "@/content/experience";
import { projectOverviews } from "@/content/project-overviews";
import { validateRelease } from "@/domain/content/release-validation";
import { workAreaSchema } from "@/domain/content/schemas";
import { validateContentSet } from "@/domain/content/validation";

/**
 * The Backend and Infrastructure pages' content (UX3 7.2, 7.3; V3 P6): the
 * discipline intros and the work areas.
 */

const rulesFor = (content: typeof contentSet) =>
  validateContentSet(content).map((issue) => issue.rule);

describe("the work area schema", () => {
  it("requires at least one cited role, so every area is traceable", () => {
    const [first] = workAreas;

    expect(() => workAreaSchema.parse({ ...first, experienceIds: [] })).toThrow();
  });
});

describe("rule 19: work areas cite real roles of their own discipline", () => {
  it("passes on the real content", () => {
    expect(rulesFor(contentSet)).not.toContain("work-area-discipline-matches");
    expect(rulesFor(contentSet)).not.toContain("valid-experience-references");
  });

  it("rejects a role that does not exist", () => {
    const [first, ...rest] = contentSet.workAreas;

    expect(
      rulesFor({
        ...contentSet,
        workAreas: [{ ...first!, experienceIds: ["experience-missing"] }, ...rest],
      }),
    ).toContain("valid-experience-references");
  });

  it("rejects a role from the other discipline", () => {
    const backendArea = contentSet.workAreas.find((area) => area.discipline === "backend")!;

    expect(
      rulesFor({
        ...contentSet,
        workAreas: [
          { ...backendArea, experienceIds: ["experience-zettabyte-ai-delivery-engineer"] },
        ],
      }),
    ).toContain("work-area-discipline-matches");
  });
});

describe("rule 20: at most one Published intro per discipline page", () => {
  it("passes on the real content", () => {
    expect(rulesFor(contentSet)).not.toContain("single-discipline-intro");
  });

  it("rejects two for the same discipline", () => {
    const backend = contentSet.disciplineIntros.find((intro) => intro.discipline === "backend")!;

    expect(
      rulesFor({
        ...contentSet,
        disciplineIntros: [...contentSet.disciplineIntros, { ...backend, id: "intro-second" }],
      }),
    ).toContain("single-discipline-intro");
  });
});

describe("release validation scans the new records for placeholders", () => {
  it("rejects a TODO in a Published work area, and passes the real content", () => {
    const [first, ...rest] = contentSet.workAreas;
    const poisoned = { ...contentSet, workAreas: [{ ...first!, body: "TODO: write" }, ...rest] };
    const rules = (content: typeof contentSet) =>
      validateRelease(content, { siteUrl: "https://example.com" }).map((issue) => issue.rule);

    expect(rules(poisoned)).toContain("no-published-placeholders");
    expect(rules(contentSet)).not.toContain("no-published-placeholders");
  });
});

/**
 * DEC-064: tools are named; how the employer's systems are wired is not.
 *
 * The infrastructure text is held to this approved list word for word, so a
 * more specific line cannot come back without a deliberate edit here,
 * reviewed against DEC-064. An approved list, not a denylist: a denylist
 * would have to spell out the names it keeps off the site, and this
 * repository is public.
 */
describe("the infrastructure work areas stay at the approved detail level (DEC-064)", () => {
  it("say exactly what was approved", () => {
    const infrastructure = workAreas
      .filter((area) => area.discipline === "infrastructure")
      .map(({ label, title, body, context }) => ({ label, title, body, context }));

    expect(infrastructure).toEqual([
      {
        label: "Cloud & build agents",
        title: "Build agent modernization",
        // DEC-087: "Investigated and helped resolve", and no proxy technology.
        body:
          "Migrated Jenkins build execution to an Ubuntu-based AWS EC2 agent, configuring " +
          "Docker Buildx, QEMU, the AWS CLI and headless Chrome. Investigated and helped " +
          "resolve WebSocket connectivity, reverse-proxy configuration, file-permission, and " +
          "environment PATH issues.",
        context: "Part of a wider Jenkins modernization I contributed to",
      },
      {
        label: "CI/CD pipelines",
        title: "Quality, security and access",
        body:
          "Maintained and standardized Jenkins CI/CD pipelines across multiple repositories, with " +
          "security and quality checks, branch-based deployment workflows, and role-based " +
          "access controls for staging, pre-production and production.",
        context: undefined,
      },
      {
        label: "Linux & containers",
        title: "Services behind the proxy",
        body:
          "Supported Linux-hosted Docker Compose services behind reverse proxies, investigating " +
          "TLS routing, environment variables, duplicate containers, failed deployments and " +
          "service connectivity.",
        context: undefined,
      },
      {
        label: "Operational troubleshooting",
        title: "Email-event delivery",
        body:
          "Troubleshot AWS email-event delivery, dead-letter routing, cloud-region mismatches " +
          "and application configuration across environments.",
        context: undefined,
      },
    ]);
  });

  it("keep the infrastructure lead and scope as approved (OPEN-009, DEC-098)", () => {
    const infrastructure = disciplineIntros.find((intro) => intro.discipline === "infrastructure");

    // The approved wording, in the past tense since the role ended on
    // 27 November 2026 (DEC-072).
    expect(infrastructure?.lead).toBe(
      "After two years of building backend services, I moved to the infrastructure team in " +
        "August 2026. The backend foundation stayed: most delivery problems I traced there " +
        "started or ended in application code.",
    );
    expect(infrastructure?.scope).toBe(
      "CI/CD engineering, cloud infrastructure, deployment automation, and operational " +
        "troubleshooting",
    );
  });
});

/**
 * DEC-087: Randi took part in the Jenkins agent's fixes, so the site says
 * "Investigated and helped resolve" and names no proxy technology. The line
 * appears on the Infrastructure page and in the experience record, and the
 * two must not drift apart.
 */
describe("the Jenkins troubleshooting line reads the same everywhere (DEC-087)", () => {
  const LINE =
    "Investigated and helped resolve WebSocket connectivity, reverse-proxy configuration, " +
    "file-permission, and environment PATH issues.";

  it("is in the experience record and in the Infrastructure work area", () => {
    const role = experience.find(
      (entry) => entry.id === "experience-zettabyte-ai-delivery-engineer",
    );
    const area = workAreas.find((entry) => entry.id === "work-area-infrastructure-jenkins");

    expect(role?.contributions?.[0]).toContain(LINE);
    expect(area?.body).toContain(LINE);
  });
});

/**
 * DEC-100: Randi built the queries and pipelines behind the configurable
 * tables. His role and his résumé said so while the work area and the overview
 * said "Contributed to", and no two of them may drift apart again.
 */
describe("the data-table work reads as built everywhere (DEC-100)", () => {
  it("is one sentence in the role and the overview, and as strong in the work area", () => {
    const role = experience.find((entry) => entry.id === "experience-zettabyte-backend-developer");
    const overview = projectOverviews.find(
      (entry) => entry.id === "overview-configurable-data-tables",
    );
    const area = workAreas.find((entry) => entry.id === "work-area-backend-data");

    expect(overview?.contribution).toMatch(/^Built GraphQL queries and reusable MongoDB /);
    expect(role?.contributions).toContain(overview?.contribution);
    expect(area?.body).toMatch(/^Built the MongoDB aggregation pipelines and GraphQL queries /);
  });
});

describe("the backend work areas", () => {
  it("are the four approved areas, in order", () => {
    expect(
      workAreas
        .filter((area) => area.discipline === "backend")
        .map((area) => `${area.label} — ${area.title}`),
    ).toEqual([
      "API & business logic — Logic that matches the real process",
      "Application data — Data that can be filtered, sorted and exported",
      "Asynchronous systems — Audit logging and background jobs",
      "Debugging & release verification — Following failures across environments",
    ]);
  });

  // They say what kind of work it was, and the overviews below say which
  // project (DEC-099). The two shared their titles until then.
  it("take no title from a project overview", () => {
    const projectTitles = new Set(projectOverviews.map((overview) => overview.title));

    expect(workAreas.filter((area) => projectTitles.has(area.title))).toEqual([]);
  });
});
