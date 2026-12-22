import { describe, expect, it } from "vitest";
import { contactChannels, externalProfiles } from "@/content/contact";
import { contentSet } from "@/content/content-set";
import { experience } from "@/content/experience";
import { mediaAssets } from "@/content/media";
import { profile } from "@/content/profile";
import { projectOverviews } from "@/content/project-overviews";
import { projects } from "@/content/projects";
import { resumes } from "@/content/resume";
import type { ContentSet } from "@/domain/content/validation";
import { formatValidationIssues, validateContentSet } from "@/domain/content/validation";

/** The backend résumé, the base record the résumé rules are varied from. */
const resume = resumes[0]!;

/** The real content set, which must always validate cleanly. */
function realContent(): ContentSet {
  // A shallow copy, so a test that replaces one field cannot affect another test.
  return { ...contentSet };
}

/** Rule names present in the result, for precise assertions. */
function rulesTriggeredBy(content: ContentSet): string[] {
  return [...new Set(validateContentSet(content).map((issue) => issue.rule))];
}

describe("the real content set", () => {
  it("passes structural validation", () => {
    expect(validateContentSet(realContent())).toEqual([]);
  });
});

describe("rule: unique ids", () => {
  it("rejects two records of one type sharing an id", () => {
    const [first] = projects;
    const content = { ...realContent(), projects: [first!, { ...first!, slug: "other-slug" }] };

    expect(rulesTriggeredBy(content)).toContain("unique-ids");
  });
});

describe("rule: unique project slugs", () => {
  it("rejects two projects sharing a slug", () => {
    const [first] = projects;
    const content = { ...realContent(), projects: [first!, { ...first!, id: "project-other" }] };

    expect(rulesTriggeredBy(content)).toContain("unique-slugs");
  });
});

describe("rule: valid technology references", () => {
  it("rejects a project referencing an unknown skill", () => {
    const [first] = projects;
    const content = {
      ...realContent(),
      projects: [{ ...first!, technologyIds: ["skill-does-not-exist"] }],
    };

    expect(rulesTriggeredBy(content)).toContain("valid-technology-references");
  });

  it("rejects an experience record referencing an unknown skill", () => {
    const [first] = experience;
    const content = {
      ...realContent(),
      experience: [{ ...first!, technologyIds: ["skill-does-not-exist"] }],
    };

    expect(rulesTriggeredBy(content)).toContain("valid-technology-references");
  });
});

describe("rule: valid media references", () => {
  it("rejects a profile referencing an unknown media asset", () => {
    const content = { ...realContent(), profile: { ...profile, photoAssetId: "media-missing" } };

    expect(rulesTriggeredBy(content)).toContain("valid-media-references");
  });

  it("rejects a hero photograph referencing an unknown media asset (V3 P10)", () => {
    const content = {
      ...realContent(),
      profile: { ...profile, heroPhotoAssetId: "media-missing" },
    };

    expect(rulesTriggeredBy(content)).toContain("valid-media-references");
  });

  it("rejects a project referencing an unknown media asset", () => {
    const [first] = projects;
    const content = {
      ...realContent(),
      projects: [{ ...first!, mediaAssetIds: ["media-missing"] }],
    };

    expect(rulesTriggeredBy(content)).toContain("valid-media-references");
  });
});

describe("rule: valid project references", () => {
  it("rejects an experience record referencing an unknown project", () => {
    const [first] = experience;
    const content = {
      ...realContent(),
      experience: [{ ...first!, projectIds: ["project-missing"] }],
    };

    expect(rulesTriggeredBy(content)).toContain("valid-project-references");
  });
});

describe("rule: single active resume (FAC-RESUME-004)", () => {
  it("rejects two active Published resumes", () => {
    const active = { ...resume, isActive: true, publicationStatus: "published" as const };
    const content = {
      ...realContent(),
      resumes: [active, { ...active, id: "resume-second" }],
    };

    expect(rulesTriggeredBy(content)).toContain("single-active-resume");
  });

  it("allows one active Published resume alongside inactive ones", () => {
    const content = {
      ...realContent(),
      resumes: [
        { ...resume, isActive: true, publicationStatus: "published" as const },
        { ...resume, id: "resume-old", isActive: false, publicationStatus: "archived" as const },
      ],
    };

    expect(rulesTriggeredBy(content)).not.toContain("single-active-resume");
  });

  /**
   * FAC-RESUME-004 as amended for V3 (DEC-059): one active Published résumé
   * per variant. A backend and an infrastructure résumé together are the
   * intended state; the rule must not fire on them.
   */
  it("allows one active Published resume of each variant", () => {
    const content = {
      ...realContent(),
      resumes: [
        { ...resume, isActive: true, publicationStatus: "published" as const },
        {
          ...resume,
          id: "resume-infrastructure",
          variant: "infrastructure" as const,
          publicPath: "/resume/infrastructure.pdf",
          isActive: true,
          publicationStatus: "published" as const,
        },
      ],
    };

    expect(rulesTriggeredBy(content)).not.toContain("single-active-resume");
  });
});

describe("rule: no published private or restricted content (FAC-PUBLISH-002)", () => {
  it("rejects a Published restricted project", () => {
    const [first] = projects;
    const content = {
      ...realContent(),
      projects: [
        {
          ...first!,
          confidentialityClass: "restricted" as const,
          publicationStatus: "published" as const,
        },
      ],
    };

    expect(rulesTriggeredBy(content)).toContain("no-published-private-or-restricted");
  });

  it("rejects a Published private experience record (FAC-EXP-003)", () => {
    const [first] = experience;
    const content = {
      ...realContent(),
      experience: [
        {
          ...first!,
          confidentialityClass: "private" as const,
          publicationStatus: "published" as const,
        },
      ],
    };

    expect(rulesTriggeredBy(content)).toContain("no-published-private-or-restricted");
  });
});

describe("rule: published projects are complete (FAC-PROJECT-005)", () => {
  it("rejects a Published project with an empty required section", () => {
    const [first] = projects;
    const content = {
      ...realContent(),
      projects: [
        { ...first!, publicationStatus: "published" as const, featured: false, outcome: "   " },
      ],
    };

    expect(rulesTriggeredBy(content)).toContain("published-projects-complete");
  });

  it("ignores incomplete Draft projects, which is what makes Draft development possible", () => {
    const [first] = projects;
    const content = {
      ...realContent(),
      projects: [
        { ...first!, publicationStatus: "draft" as const, featured: false, outcome: "  " },
      ],
    };

    expect(rulesTriggeredBy(content)).not.toContain("published-projects-complete");
  });
});

describe("rule: featured projects are published (FAC-HOME-003)", () => {
  it("rejects a featured Draft project", () => {
    const [first] = projects;
    const content = {
      ...realContent(),
      projects: [{ ...first!, featured: true, publicationStatus: "draft" as const }],
    };

    expect(rulesTriggeredBy(content)).toContain("featured-projects-published");
  });
});

describe("rule: unique featured priority", () => {
  it("rejects two featured projects sharing a priority", () => {
    const [first, second] = projects;
    const publish = {
      publicationStatus: "published" as const,
      featured: true,
      featuredPriority: 1,
    };
    const content = {
      ...realContent(),
      projects: [
        { ...first!, ...publish },
        { ...second!, ...publish },
      ],
    };

    expect(rulesTriggeredBy(content)).toContain("unique-featured-priority");
  });
});

describe("rule: production requires confirmation (TD 9.5)", () => {
  it("rejects Production status without a verified confirmation", () => {
    // The confirmation must be stripped explicitly. This test previously
    // spread a real project and set the status, which worked only while no
    // real project was Production. Once one was, the spread carried its
    // confirmation across and the rule stopped firing — the test passed
    // without exercising anything.
    const [first] = projects;
    const { productionConfirmation, ...withoutConfirmation } = first!;

    expect(productionConfirmation, "fixture premise: the source record has one").toBeDefined();

    const content = {
      ...realContent(),
      // Bypasses the schema deliberately: this proves validation catches it
      // even if a record is ever built without the definition helper.
      projects: [{ ...withoutConfirmation, deliveryStatus: "production" as const }],
    };

    expect(rulesTriggeredBy(content)).toContain("production-requires-confirmation");
  });

  it("accepts the real content set, where Production carries its confirmation", () => {
    // The live case: the portfolio case study is Production and confirmed.
    expect(rulesTriggeredBy(realContent())).not.toContain("production-requires-confirmation");
  });

  it("accepts Production status with a verified confirmation", () => {
    const [first] = projects;
    const content = {
      ...realContent(),
      projects: [
        {
          ...first!,
          deliveryStatus: "production" as const,
          productionConfirmation: { verified: true as const, note: "Verified in production." },
        },
      ],
    };

    expect(rulesTriggeredBy(content)).not.toContain("production-requires-confirmation");
  });
});

describe("rule: safe external urls (NFAC-SEC-003)", () => {
  it("rejects a non-https external profile", () => {
    const [first] = externalProfiles;
    const content = {
      ...realContent(),
      externalProfiles: [{ ...first!, url: "http://github.com/randifajar" }],
    };

    expect(rulesTriggeredBy(content)).toContain("safe-external-urls");
  });

  it("rejects a contact link that is not mailto:", () => {
    const [first] = contactChannels;
    const content = {
      ...realContent(),
      contactChannels: [{ ...first!, publicLink: "https://example.com/contact" }],
    };

    expect(rulesTriggeredBy(content)).toContain("safe-external-urls");
  });
});

describe("rule: resume is a pdf (FAC-RESUME-001)", () => {
  it("rejects a resume path that is not a PDF", () => {
    const content = { ...realContent(), resumes: [{ ...resume, publicPath: "/resume.docx" }] };

    expect(rulesTriggeredBy(content)).toContain("resume-is-pdf");
  });
});

describe("rule: local media paths", () => {
  it("rejects a remote media path", () => {
    const [first] = mediaAssets;
    const content = {
      ...realContent(),
      mediaAssets: [{ ...first!, filePath: "https://cdn.example.com/photo.webp" }],
    };

    expect(rulesTriggeredBy(content)).toContain("local-media-paths");
  });
});

describe("rule: no project is both a case study and an overview (DEC-091)", () => {
  it("rejects a Published overview that carries a Published case study's title", () => {
    const caseStudy = projects.find((project) => project.publicationStatus === "published");
    const [overview] = projectOverviews;
    const content = {
      ...realContent(),
      projectOverviews: [
        { ...overview!, title: caseStudy!.title, publicationStatus: "published" as const },
      ],
    };

    expect(rulesTriggeredBy(content)).toContain("no-duplicate-project");
  });

  it("lets an archived overview keep the title of the case study that replaced it", () => {
    const replaced = projectOverviews.find(
      (overview) => overview.id === "overview-jenkins-ci-cd-migration",
    );

    expect(replaced?.publicationStatus).toBe("archived");
    expect(projects.find((project) => project.title === replaced?.title)?.publicationStatus).toBe(
      "published",
    );
    expect(rulesTriggeredBy(realContent())).not.toContain("no-duplicate-project");
  });
});

describe("reporting", () => {
  it("reports every violation rather than only the first", () => {
    const [first] = projects;
    const content = {
      ...realContent(),
      projects: [
        {
          ...first!,
          technologyIds: ["skill-missing-one", "skill-missing-two"],
          mediaAssetIds: ["media-missing"],
        },
      ],
    };

    const issues = validateContentSet(content);

    expect(issues.length).toBeGreaterThanOrEqual(3);
  });

  it("groups the report by rule and names each offending record", () => {
    const [first] = projects;
    const content = {
      ...realContent(),
      projects: [{ ...first!, technologyIds: ["skill-missing"] }],
    };

    const report = formatValidationIssues(validateContentSet(content));

    expect(report).toMatch(/valid-technology-references/);
    expect(report).toMatch(new RegExp(first!.id));
    expect(report).toMatch(/skill-missing/);
  });

  it("says so plainly when nothing is wrong", () => {
    expect(formatValidationIssues([])).toBe("Content validation passed.");
  });
});
