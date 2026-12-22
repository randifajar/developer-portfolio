import { describe, expect, it } from "vitest";
import { contactChannels, externalProfiles } from "@/content/contact";
import { contentSet } from "@/content/content-set";
import { experience } from "@/content/experience";
import { mediaAssets } from "@/content/media";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { resumes } from "@/content/resume";
import { skills } from "@/content/skills";
import { validateRelease } from "@/domain/content/release-validation";
import type { ContentSet } from "@/domain/content/validation";

const SITE_URL = "https://example.com";

/** A stand-in for the V3 hero photograph (OPEN-010), for the release-ready fixture. */
/**
 * The real hero portrait's id (OPEN-010, supplied 2026-11-21). Until then a
 * stand-in record played this part in the release-ready set; the real one now
 * does, so removing it from the content fails the hero tests below rather
 * than leaving them exercising a fixture.
 */
const HERO_PHOTOGRAPH_ID = profile.heroPhotoAssetId;

/**
 * A default parameter would treat an explicitly passed `undefined` as "not
 * provided" and silently substitute SITE_URL, which is exactly the case the
 * missing-SITE_URL test needs to exercise. Taking the options object whole
 * keeps "absent" and "explicitly undefined" distinguishable.
 */
function rulesFor(
  content: ContentSet,
  options: { siteUrl?: string | undefined } = { siteUrl: SITE_URL },
): string[] {
  return [...new Set(validateRelease(content, options).map((issue) => issue.rule))];
}

/** The real content set, exactly as it ships today. */
function draftContent(): ContentSet {
  return { ...contentSet };
}

/**
 * A content set representing a completed launch: everything Published, every
 * placeholder replaced. This proves the gate is satisfiable rather than
 * permanently red, which is the only way the failing assertions below mean
 * anything.
 */
function releaseReadyContent(): ContentSet {
  const publish = { publicationStatus: "published" as const };

  const cleanProject = (project: (typeof projects)[number], priority: number) => ({
    ...project,
    ...publish,
    featured: true,
    featuredPriority: priority,
    summary: "A truthful public summary of real delivered work.",
    role: "Backend Developer",
    period: "2025",
    context: "Real system and user context.",
    problem: "The real problem that was solved.",
    personalResponsibilities: ["Implemented the integration layer."],
    teamResponsibilities: ["QA verified the release."],
    technicalApproach: "The real high-level solution.",
    workflowOrArchitecture: "A sanitized description of the workflow.",
    challenges: [{ title: "A real challenge", description: "Why it mattered." }],
    decisionsAndTradeoffs: [
      { decision: "Chose an approach", rationale: "For these reasons", tradeoff: "Gave this up" },
    ],
    implementationSummary: "What was implemented, and what was not.",
    testingAndVerification: "How it was verified before release.",
    outcome: "The verified, observable result.",
    aiUsage: "How AI assisted and how the output was reviewed.",
    lessonsLearned: "What was learned and what would change.",
  });

  return {
    profile: {
      ...profile,
      ...publish,
      headline: "Backend engineering, integrations, and AI-assisted delivery.",
      summary: "A real professional summary describing genuine experience and direction.",
    },
    experience: experience.map((role) => ({
      ...role,
      ...publish,
      companyName: "A Real Employer",
      position: "Backend Developer",
      summary: "A truthful role overview.",
      responsibilities: ["Built and maintained backend services."],
    })),
    projects: [cleanProject(projects[0]!, 1), cleanProject(projects[1]!, 2)],
    skills: skills.map((skill) => ({ ...skill, ...publish })),
    resumes: resumes.map((resume) => ({ ...resume, ...publish, isActive: true })),
    contactChannels,
    externalProfiles,
    mediaAssets: [
      ...mediaAssets.map((asset) => ({
        ...asset,
        ...publish,
        altText: "A real, descriptive alternative text.",
      })),
    ],
    // The V3 records as they ship. They are release-ready already and are not
    // the subject of these tests.
    modeIntros: contentSet.modeIntros,
    careerChapters: contentSet.careerChapters,
    education: contentSet.education,
    certifications: contentSet.certifications,
    languages: contentSet.languages,
    engineeringPractices: contentSet.engineeringPractices,
    toolkitGroups: contentSet.toolkitGroups,
    projectOverviews: contentSet.projectOverviews,
    disciplineIntros: contentSet.disciplineIntros,
    workAreas: contentSet.workAreas,
  };
}

/**
 * Release validation against the real content set.
 *
 * For the whole of development this block asserted that the gate *failed* —
 * that was the safety property making Draft-based development acceptable. On
 * 2026-08-09 the launch content was completed and the gate passed for the
 * first time.
 *
 * The rules did not stop mattering; their subject changed. Each is now
 * asserted in both directions: it fires against a content set that violates
 * it, and it does not fire against real content. Asserting only the second
 * would leave a broken rule and a satisfied rule looking identical, which is
 * exactly how a gate quietly stops being a gate.
 */
describe("release validation accepts the real content set", () => {
  /**
   * From V3 P10 until 2026-11-21 this asserted that exactly one issue remained,
   * the missing hero photograph (OPEN-010), so that every other rule stayed
   * guarded meanwhile. The photograph arrived on 2026-11-21, and this is the
   * plain "passes" it was before.
   */
  it("passes", () => {
    expect(validateRelease(draftContent(), { siteUrl: SITE_URL })).toEqual([]);
  });

  it("reports a hero photograph that is unset, unpublished, or without its size (UX3 7.6)", () => {
    const ready = releaseReadyContent();
    const rules = (content: ContentSet) => rulesFor(content);

    expect(rules(ready)).not.toContain("published-hero-photograph-required");
    expect(
      rules({ ...ready, profile: { ...ready.profile, heroPhotoAssetId: undefined } }),
    ).toContain("published-hero-photograph-required");
    expect(
      rules({
        ...ready,
        mediaAssets: ready.mediaAssets.map((asset) =>
          asset.id === HERO_PHOTOGRAPH_ID
            ? { ...asset, publicationStatus: "draft" as const }
            : asset,
        ),
      }),
    ).toContain("published-hero-photograph-required");
    expect(
      rules({
        ...ready,
        mediaAssets: ready.mediaAssets.map((asset) =>
          asset.id === HERO_PHOTOGRAPH_ID ? { ...asset, width: undefined } : asset,
        ),
      }),
    ).toContain("published-hero-photograph-required");
  });

  it("reports fewer than two Published projects (FAC-HOME-004)", () => {
    const base = draftContent();
    const [first] = base.projects;

    expect(rulesFor({ ...base, projects: [first!] })).toContain("minimum-published-projects");
    expect(rulesFor(base)).not.toContain("minimum-published-projects");
  });

  it("reports a required launch case study that is not publicly eligible", () => {
    const base = draftContent();
    const [first, second] = base.projects;

    // Draft is one way to fail this; a Restricted classification is the other,
    // and it is the one that would actually leak if the rule broke.
    expect(
      rulesFor({
        ...base,
        projects: [first!, { ...second!, publicationStatus: "draft" as const }],
      }),
    ).toContain("required-launch-projects");
    expect(
      rulesFor({
        ...base,
        projects: [first!, { ...second!, confidentialityClass: "restricted" as const }],
      }),
    ).toContain("required-launch-projects");
    expect(rulesFor(base)).not.toContain("required-launch-projects");
  });

  /**
   * Satisfied on 2026-08-08. Still asserted against a forced-Draft copy, for
   * the same reason as the profile rule below: a rule that stops firing
   * because the condition was met is indistinguishable from a rule that
   * stopped firing because it broke.
   *
   * The two-active case is asserted too. FAC-RESUME-004 allows exactly one per
   * variant, and "at least one" is the easy mistake to make when the rule is
   * rewritten. Since V3 (DEC-073) each variant needs its own: one backend
   * résumé alone no longer passes, because the infrastructure one is offered.
   */
  it("reports a missing or duplicated active Published Resume of either variant (FAC-RESUME-001)", () => {
    const base = draftContent();
    const backend = base.resumes.find((resume) => resume.variant === "backend")!;
    const infrastructure = base.resumes.find((resume) => resume.variant === "infrastructure")!;

    const withDraftBackend = {
      ...base,
      resumes: [{ ...backend, publicationStatus: "draft" as const }, infrastructure],
    };
    const withoutInfrastructure = { ...base, resumes: [backend] };
    const withTwoBackend = {
      ...base,
      resumes: [backend, { ...backend, id: "resume-second" }, infrastructure],
    };

    expect(rulesFor(withDraftBackend)).toContain("exactly-one-active-resume");
    expect(rulesFor(withoutInfrastructure)).toContain("exactly-one-active-resume");
    expect(rulesFor(withTwoBackend)).toContain("exactly-one-active-resume");
    expect(rulesFor(base)).not.toContain("exactly-one-active-resume");
  });

  /**
   * The Professional Profile was published on 2026-08-08, so this rule no
   * longer fires against real content. It is still asserted — against a set
   * where the profile is forced back to Draft — because the rule going quiet
   * for the right reason and the rule going quiet because it broke look
   * identical from the outside.
   */
  it("reports an unpublished Professional Profile (FAC-PROFILE-001)", () => {
    const withDraftProfile = {
      ...draftContent(),
      profile: { ...draftContent().profile, publicationStatus: "draft" as const },
    };

    expect(rulesFor(withDraftProfile)).toContain("published-profile-required");
    expect(rulesFor(draftContent())).not.toContain("published-profile-required");
  });
});

/**
 * V3 P5b. The mode hero's heading is each mode page's h1, so a mode without a
 * Published intro would ship a page with no h1 at all (NFAC-A11Y-003).
 */
describe("rule: a Published intro for every mode (UX3 7)", () => {
  it("reports a mode whose intro is Draft or missing, and only that mode", () => {
    const base = draftContent();
    const withDraftBackend = {
      ...base,
      modeIntros: base.modeIntros.map((intro) =>
        intro.mode === "backend" ? { ...intro, publicationStatus: "draft" as const } : intro,
      ),
    };
    const withoutInfrastructure = {
      ...base,
      modeIntros: base.modeIntros.filter((intro) => intro.mode !== "infrastructure"),
    };

    const draftIssues = validateRelease(withDraftBackend, { siteUrl: SITE_URL }).filter(
      (issue) => issue.rule === "published-mode-intros-required",
    );
    expect(draftIssues.map((issue) => issue.message)).toEqual([
      'No Published intro for the "backend" mode, so its page would have no h1.',
    ]);
    expect(rulesFor(withoutInfrastructure)).toContain("published-mode-intros-required");
    expect(rulesFor(base)).not.toContain("published-mode-intros-required");
  });
});

describe("release validation accepts complete content", () => {
  it("passes on a fully published, placeholder-free content set", () => {
    const issues = validateRelease(releaseReadyContent(), { siteUrl: SITE_URL });

    // Surface the actual issues on failure — a bare length check would make a
    // regression here painful to diagnose.
    expect(issues.map((issue) => `${issue.rule}: ${issue.message}`)).toEqual([]);
  });
});

describe("rule: no published placeholders (NFAC-CONTENT-004)", () => {
  const markers = ["TODO", "TBD", "Lorem ipsum", "FIXME", "XXX", "DRAFT PLACEHOLDER"];

  for (const marker of markers) {
    it(`rejects "${marker}" in a Published project`, () => {
      const content = releaseReadyContent();
      const [first, second] = content.projects;
      const poisoned = { ...first!, outcome: `The result was ${marker} good.` };

      expect(rulesFor({ ...content, projects: [poisoned, second!] })).toContain(
        "no-published-placeholders",
      );
    });
  }

  it("finds placeholders nested inside challenge objects, not just top-level fields", () => {
    const content = releaseReadyContent();
    const [first, second] = content.projects;
    const poisoned = {
      ...first!,
      challenges: [{ title: "A challenge", description: "TODO: write this up." }],
    };

    expect(rulesFor({ ...content, projects: [poisoned, second!] })).toContain(
      "no-published-placeholders",
    );
  });

  /**
   * V3 P5b. The V3 records render on every mode page, and none of them was
   * scanned until then: a TODO in a career chapter passed release validation.
   */
  it("scans the V3 records too: a career chapter, a practice, a toolkit", () => {
    const content = releaseReadyContent();
    const [chapter, ...chapters] = content.careerChapters;
    const [practice, ...practices] = content.engineeringPractices;
    const [toolkit, ...toolkits] = content.toolkitGroups;

    expect(
      rulesFor({ ...content, careerChapters: [{ ...chapter!, body: "TBD" }, ...chapters] }),
    ).toContain("no-published-placeholders");
    expect(
      rulesFor({
        ...content,
        engineeringPractices: [{ ...practice!, description: "TODO: write" }, ...practices],
      }),
    ).toContain("no-published-placeholders");
    expect(
      rulesFor({
        ...content,
        toolkitGroups: [{ ...toolkit!, items: ["Lorem ipsum"] }, ...toolkits],
      }),
    ).toContain("no-published-placeholders");
    expect(rulesFor(content)).not.toContain("no-published-placeholders");
  });

  /**
   * Backlog item 11. A diagram's words are rendered, so they are scanned like
   * any other text. Its `kind` is not, which is why it is a non-rendered key.
   */
  it("finds placeholders in a case study's diagram", () => {
    const content = releaseReadyContent();
    const [first, second] = content.projects;
    const diagram = {
      kind: "handoff" as const,
      title: "Work across two systems",
      description: "Three steps across two systems.",
      lanes: ["First system", "Second system"] as [string, string],
      steps: [
        { lane: 0 as const, label: "Started" },
        { lane: 1 as const, label: "TBD" },
        { lane: 0 as const, label: "Finished" },
      ],
      handoffs: ["Sent across", "Sent back"],
    };
    const clean = { ...diagram, steps: diagram.steps.map((step) => ({ ...step, label: "Done" })) };

    expect(rulesFor({ ...content, projects: [{ ...first!, diagram }, second!] })).toContain(
      "no-published-placeholders",
    );
    expect(
      rulesFor({ ...content, projects: [{ ...first!, diagram: clean }, second!] }),
    ).not.toContain("no-published-placeholders");
  });

  it("ignores placeholders inside Draft records, which never reach the public site", () => {
    const content = releaseReadyContent();
    const [first, second] = content.projects;
    const draftWithPlaceholder = {
      ...first!,
      publicationStatus: "draft" as const,
      featured: false,
      outcome: "TODO: pending",
    };

    const rules = rulesFor({
      ...content,
      // Keep two Published projects so only the placeholder rule is in question.
      projects: [
        second!,
        { ...second!, id: "project-third", slug: "third", featuredPriority: 3 },
        draftWithPlaceholder,
      ],
    });

    expect(rules).not.toContain("no-published-placeholders");
  });
});

describe("rule: site url (TD 12.2)", () => {
  it("rejects a missing SITE_URL", () => {
    expect(rulesFor(releaseReadyContent(), {})).toContain("site-url-required");
  });

  it("rejects a non-https SITE_URL", () => {
    expect(rulesFor(releaseReadyContent(), { siteUrl: "http://example.com" })).toContain(
      "site-url-required",
    );
  });

  it("rejects a blank SITE_URL", () => {
    expect(rulesFor(releaseReadyContent(), { siteUrl: "   " })).toContain("site-url-required");
  });
});

describe("rule: required public links", () => {
  it("rejects a missing LinkedIn profile (FAC-CONTACT-003)", () => {
    const content = releaseReadyContent();
    const withoutLinkedIn = content.externalProfiles.filter(
      (candidate) => candidate.platform !== "linkedin",
    );

    expect(rulesFor({ ...content, externalProfiles: withoutLinkedIn })).toContain(
      "required-public-links",
    );
  });

  it("rejects a missing GitHub profile (FAC-CONTACT-004)", () => {
    const content = releaseReadyContent();
    const withoutGitHub = content.externalProfiles.filter(
      (candidate) => candidate.platform !== "github",
    );

    expect(rulesFor({ ...content, externalProfiles: withoutGitHub })).toContain(
      "required-public-links",
    );
  });

  it("rejects a missing email channel (FAC-CONTACT-001)", () => {
    expect(rulesFor({ ...releaseReadyContent(), contactChannels: [] })).toContain(
      "required-public-links",
    );
  });
});

describe("rule: required social metadata (NFAC-SEO-004)", () => {
  it("rejects a content set with no Published social sharing image", () => {
    const content = releaseReadyContent();
    const withoutSocial = content.mediaAssets.filter(
      (asset) => asset.type !== "social-sharing-image",
    );

    expect(rulesFor({ ...content, mediaAssets: withoutSocial })).toContain(
      "required-social-metadata",
    );
  });
});

describe("release validation still enforces every structural rule", () => {
  it("reports a duplicate slug at release too", () => {
    const content = releaseReadyContent();
    const [first] = content.projects;

    expect(
      rulesFor({ ...content, projects: [first!, { ...first!, id: "project-other" }] }),
    ).toContain("unique-slugs");
  });
});

/**
 * Prose about placeholders is not a placeholder.
 *
 * The scan originally matched case-insensitively and rejected the Personal
 * Developer Portfolio case study, whose text explains that development ran
 * against placeholder content behind a stricter release gate. That is an
 * accurate description of this project's architecture, and deleting it to
 * satisfy the checker would have been the wrong repair.
 */
describe("placeholder scan distinguishes markers from prose", () => {
  function withOutcome(text: string): ContentSet {
    const content = releaseReadyContent();
    const [first, second] = content.projects;
    return { ...content, projects: [{ ...first!, outcome: text }, second!] };
  }

  const legitimateProse = [
    "Development ran against placeholder content behind a stricter release gate.",
    "A separate validation refuses to launch while any placeholder remains.",
    "The build used structurally valid Draft placeholders throughout.",
    "Each todo was tracked in the plan rather than in the code.",
  ];

  for (const text of legitimateProse) {
    it(`accepts prose: "${text.slice(0, 45)}..."`, () => {
      expect(rulesFor(withOutcome(text))).not.toContain("no-published-placeholders");
    });
  }

  const realMarkers = [
    "DRAFT PLACEHOLDER: outcome pending.",
    "PLACEHOLDER",
    "TODO: write the outcome.",
    "TBD",
    "FIXME before launch.",
    "XXX revisit this.",
    "Lorem ipsum dolor sit amet.",
  ];

  for (const text of realMarkers) {
    it(`rejects marker: "${text.slice(0, 45)}"`, () => {
      expect(rulesFor(withOutcome(text))).toContain("no-published-placeholders");
    });
  }

  it("still rejects lowercase lorem ipsum, which is never legitimate prose", () => {
    expect(rulesFor(withOutcome("lorem ipsum dolor"))).toContain("no-published-placeholders");
  });

  /**
   * Bracketed editorial notes.
   *
   * These escaped every rule above until 2026-08-08. The content brief given
   * to an external assistant asked it to emit "[NEED FROM RANDI: ...]" for any
   * fact it could not verify; thirty came back and none would have been
   * caught. The convention meant to make unverified content visible was itself
   * invisible to the gate.
   */
  const bracketedNotes = [
    "[NEED FROM RANDI: what was the verified outcome?]",
    "[needs from randi: the exact date]",
    "[placeholder]",
    "[to be written]",
    "[to be confirmed with the team]",
    "[pending the final numbers]",
    "[Fill in once QA signs off]",
  ];

  for (const text of bracketedNotes) {
    it(`rejects bracketed note: "${text.slice(0, 45)}"`, () => {
      expect(rulesFor(withOutcome(`The result was good. ${text}`))).toContain(
        "no-published-placeholders",
      );
    });
  }

  /**
   * The false-positive risk. Long-form fields are Markdown and use links, so a
   * rule that matched any square brackets would reject correct content — the
   * failure mode that made the all-caps markers case-sensitive in the first
   * place.
   */
  const legitimateBrackets = [
    "I used [Node.js](https://nodejs.org) and [GraphQL](https://graphql.org) throughout.",
    "See [the release checklist](docs/release-checklist.md) for the full gate.",
    "The pipeline returns an array such as [1, 2, 3] for each grouped result.",
    "Aggregation stages are configured as [match, group, sort] in that order.",
  ];

  for (const text of legitimateBrackets) {
    it(`accepts brackets in prose: "${text.slice(0, 45)}..."`, () => {
      expect(rulesFor(withOutcome(text))).not.toContain("no-published-placeholders");
    });
  }
});
