import { describe, expect, it } from "vitest";
import { contactChannels, externalProfiles } from "@/content/contact";
import { contentSet } from "@/content/content-set";
import { experience } from "@/content/experience";
import { mediaAssets } from "@/content/media";
import { profile } from "@/content/profile";
import { projectOverviews } from "@/content/project-overviews";
import { projects } from "@/content/projects";
import { resumes } from "@/content/resume";
import { siteConfig } from "@/content/site";
import { skills } from "@/content/skills";

/**
 * These modules parse at import, so simply loading this file proves every
 * record is structurally valid. The tests below cover what a schema cannot see
 * on its own — uniqueness, and the confidentiality invariants that make it safe
 * for this content to live in a public repository while still Draft.
 */

describe("content modules load", () => {
  it("imports every content type without throwing", () => {
    expect(siteConfig.name).toBeTruthy();
    expect(profile.id).toBeTruthy();
    expect(experience.length).toBeGreaterThan(0);
    expect(projects.length).toBeGreaterThan(0);
    expect(skills.length).toBeGreaterThan(0);
    expect(resumes.length).toBeGreaterThan(0);
    expect(contactChannels.length).toBeGreaterThan(0);
    expect(externalProfiles.length).toBeGreaterThan(0);
    expect(mediaAssets.length).toBeGreaterThan(0);
  });
});

describe("identifier uniqueness", () => {
  function expectUniqueIds(records: readonly { id: string }[], label: string) {
    const ids = records.map((record) => record.id);
    expect(new Set(ids).size, `${label} has duplicate ids`).toBe(ids.length);
  }

  it("has unique ids within each content type", () => {
    expectUniqueIds(experience, "experience");
    expectUniqueIds(projects, "projects");
    expectUniqueIds(skills, "skills");
    expectUniqueIds(contactChannels, "contactChannels");
    expectUniqueIds(externalProfiles, "externalProfiles");
    expectUniqueIds(mediaAssets, "mediaAssets");
  });

  it("has unique project slugs so route generation is unambiguous", () => {
    const slugs = projects.map((project) => project.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("has unique canonical skill names (FAC-SKILL-004)", () => {
    const names = skills.map((skill) => skill.name.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
  });
});

describe("launch projects are registered", () => {
  it("includes both confirmed launch case studies", () => {
    const slugs = projects.map((project) => project.slug);

    expect(slugs).toContain("personal-developer-portfolio");
    expect(slugs).toContain("jury-process-management-integration");
  });
});

describe("confidentiality invariants for a public repository", () => {
  /** Every string reachable from a record, flattened for scanning. */
  function collectStrings(value: unknown, out: string[] = []): string[] {
    if (typeof value === "string") {
      out.push(value);
    } else if (Array.isArray(value)) {
      for (const item of value) collectStrings(item, out);
    } else if (value && typeof value === "object") {
      for (const item of Object.values(value)) collectStrings(item, out);
    }
    return out;
  }

  // Every content type, through the shared content set, so a type added later
  // is scanned without anyone remembering to list it here. The V3 records were
  // missing from the hand-written list this replaced (V3 P5b).
  const allContent = collectStrings([siteConfig, ...Object.values(contentSet)]).join("\n");

  it("contains no internal project or ticket identifier patterns", () => {
    // Uppercase-letters + underscore + digits is the shape of the internal
    // codes that had to be removed from the reference documents. Nothing of
    // that form may enter content (NFAC-SEC-002, TD 16.4).
    expect(allContent).not.toMatch(/\b[A-Z]{2,}_\d/);
  });

  it("contains no internal or private-network URLs", () => {
    expect(allContent).not.toMatch(
      /https?:\/\/(localhost|127\.0\.0\.1|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/,
    );
    expect(allContent).not.toMatch(/\.internal\b|\bintranet\b|\bvpn\./i);
  });

  it("uses only https for external destinations (NFAC-SEC-003)", () => {
    for (const externalProfile of externalProfiles) {
      expect(externalProfile.url.startsWith("https://")).toBe(true);
    }
    expect(siteConfig.linkedInUrl.startsWith("https://")).toBe(true);
    expect(siteConfig.gitHubUrl.startsWith("https://")).toBe(true);
  });

  it("never marks private or restricted content as published (FAC-PUBLISH-002)", () => {
    const classified = [...experience, ...projects, ...mediaAssets, ...projectOverviews];

    for (const record of classified) {
      if (
        record.confidentialityClass === "private" ||
        record.confidentialityClass === "restricted"
      ) {
        expect(record.publicationStatus).not.toBe("published");
      }
    }
  });
});

describe("content state", () => {
  it("publishes the two launch case studies and the Jenkins one (DEC-091)", () => {
    const published = projects.filter((project) => project.publicationStatus === "published");

    expect(published.map((project) => project.slug).sort()).toEqual([
      "jenkins-ci-cd-migration-and-agent-modernization",
      "jury-process-management-integration",
      "personal-developer-portfolio",
    ]);
  });

  /**
   * A professional case study describes work under an employer, published on a
   * public site with a public repository. These assert the properties that make
   * that safe, rather than assuming the review that approved it will be repeated
   * on every future edit.
   */
  const professional = projects.filter((project) => project.projectType === "professional");

  it("holds both professional case studies to the checks below", () => {
    expect(professional.map((project) => project.slug)).toEqual([
      "jury-process-management-integration",
      "jenkins-ci-cd-migration-and-agent-modernization",
    ]);
  });

  for (const project of professional) {
    it(`keeps "${project.title}" sanitized and claim-free`, () => {
      expect(project.confidentialityClass).toBe("sanitized");
      expect(project.confidentialityNote).toBeTruthy();

      // FAC-PROJECT-003: team work is stated separately, so nothing shared is
      // read as solely his.
      expect(project.teamResponsibilities?.length).toBeGreaterThan(0);

      // FAC-PROJECT-004: "production" would require verified confirmation, and
      // the evidence for this work does not support that claim.
      expect(project.deliveryStatus).not.toBe("production");
      expect(project.productionConfirmation).toBeUndefined();
    });

    it(`claims no invented metric in "${project.title}"`, () => {
      const prose = `${project.outcome} ${project.implementationSummary} ${project.testingAndVerification}`;

      // No percentage, and no "Nx" multiplier. A measured number would be
      // fine; none was measured, so none may appear.
      expect(prose).not.toMatch(/\d+\s*%/);
      expect(prose).not.toMatch(/\b\d+x\b/i);
    });
  }

  it("publishes the profile now that Randi has written the headline and summary", () => {
    expect(profile.publicationStatus).toBe("published");
    expect(profile.headline).not.toMatch(/DRAFT\s+PLACEHOLDER/);
    expect(profile.summary).not.toMatch(/DRAFT\s+PLACEHOLDER/);
  });

  it("publishes only the confirmed contact decisions", () => {
    // DEC-014, DEC-015, DEC-016 are Confirmed, not placeholders, so these are
    // the one category that is legitimately Published before P30.
    for (const channel of contactChannels) {
      expect(channel.publicationStatus).toBe("published");
    }
    for (const externalProfile of externalProfiles) {
      expect(externalProfile.publicationStatus).toBe("published");
    }
  });

  it("satisfies the launch rule of at least two Published projects", () => {
    // This assertion was inverted for the whole of development. It is why
    // release validation failed, and flipping it is what let the site launch.
    const published = projects.filter((project) => project.publicationStatus === "published");

    expect(published.length).toBeGreaterThanOrEqual(2);
  });
});
