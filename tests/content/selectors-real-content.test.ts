import { describe, expect, it } from "vitest";
import {
  getAdjacentPublishedProjects,
  getDefaultResume,
  getFeaturedProjects,
  getMostRecentExperience,
  getPublishedContactChannels,
  getPublishedEngineeringPractices,
  getPublishedExperience,
  getPublishedExternalProfiles,
  getPublishedProfile,
  getPublishedProjectBySlug,
  getPublishedProjects,
  getPublishedResumeFor,
  getPublishedSkillGroups,
  isPubliclyLaunchReady,
} from "@/domain/content/selectors";

/**
 * Selectors against the real, unmocked content modules.
 *
 * These assert what the live site actually exposes. They are written to fail
 * whenever publication state changes, so going from "not public" to "public"
 * is always a reviewed diff rather than something that happens quietly. Every
 * content record has now made that transition, and each one broke these tests
 * on the way through — which was the point.
 *
 * Current state: launch-ready. Both case studies, the profile, all four roles,
 * skills, AI practices, and the resume are Published. isPubliclyLaunchReady()
 * returns true, so indexing is enabled.
 */
describe("the case studies are public", () => {
  it("exposes them in the approved order", () => {
    // featuredPriority decides: the jury integration is 1, the Jenkins migration
    // 2, the portfolio 3 (FAC-PROJECTS-003, DEC-099).
    expect(getPublishedProjects().map((project) => project.slug)).toEqual([
      "jury-process-management-integration",
      "jenkins-ci-cd-migration-and-agent-modernization",
      "personal-developer-portfolio",
    ]);
  });

  it("features all three, so each can take its row on Overall (FAC-HOME-004)", () => {
    expect(getFeaturedProjects().map((project) => project.slug)).toEqual([
      "jury-process-management-integration",
      "jenkins-ci-cd-migration-and-agent-modernization",
      "personal-developer-portfolio",
    ]);
  });

  it("resolves every slug", () => {
    expect(getPublishedProjectBySlug("personal-developer-portfolio")?.title).toBe(
      "Personal Developer Portfolio",
    );
    expect(getPublishedProjectBySlug("jury-process-management-integration")?.title).toBe(
      "Jury Process Management Integration",
    );
    expect(
      getPublishedProjectBySlug("jenkins-ci-cd-migration-and-agent-modernization")?.title,
    ).toBe("Jenkins CI/CD Migration and Agent Modernization");
  });

  it("links each case study to its neighbours in that order, and nowhere else", () => {
    const first = getAdjacentPublishedProjects("jury-process-management-integration");
    const second = getAdjacentPublishedProjects("jenkins-ci-cd-migration-and-agent-modernization");
    const third = getAdjacentPublishedProjects("personal-developer-portfolio");

    expect(first.previous).toBeNull();
    expect(first.next?.slug).toBe("jenkins-ci-cd-migration-and-agent-modernization");

    expect(second.previous?.slug).toBe("jury-process-management-integration");
    expect(second.next?.slug).toBe("personal-developer-portfolio");

    expect(third.previous?.slug).toBe("jenkins-ci-cd-migration-and-agent-modernization");
    expect(third.next).toBeNull();
  });

  it("resolves an unknown slug to null", () => {
    expect(getPublishedProjectBySlug("no-such-project-exists")).toBeNull();
  });
});

/**
 * The professional case studies are public, so the guarantee they need has
 * changed from "must be invisible" to "must be safe to see".
 *
 * These are the properties that made publishing them acceptable, asserted at
 * the selector layer so a later content edit cannot quietly drop one.
 */
for (const slug of [
  "jury-process-management-integration",
  "jenkins-ci-cd-migration-and-agent-modernization",
]) {
  describe(`the professional case study ${slug} is published safely`, () => {
    const study = () => getPublishedProjectBySlug(slug);

    it("is classified sanitized and carries its confidentiality note", () => {
      expect(study()?.confidentialityClass).toBe("sanitized");
      expect(study()?.confidentialityNote).toBeTruthy();
    });

    it("separates team work from Randi's own (FAC-PROJECT-003)", () => {
      expect(study()?.personalResponsibilities.length).toBeGreaterThan(0);
      expect(study()?.teamResponsibilities?.length).toBeGreaterThan(0);
    });

    it("does not claim production without verified confirmation (FAC-PROJECT-004)", () => {
      expect(study()?.deliveryStatus).toBe("completed");
      expect(study()?.productionConfirmation).toBeUndefined();
    });

    it("names no internal identifier, system, or URL (NFAC-SEC-002)", () => {
      const record = JSON.stringify(study());

      expect(record).not.toMatch(/\b[A-Z]{2,}_\d/);
      expect(record).not.toMatch(/https?:\/\/(localhost|127\.0\.0\.1|10\.|192\.168\.)/);
      expect(record).not.toMatch(/\.internal\b|\bintranet\b|\bvpn\./i);
    });
  });
}

/**
 * An infrastructure case study has more to leak than an application one: a
 * host, an address, or an account in one sentence would describe an employer's
 * infrastructure. These hold the shapes such a detail takes, since the values
 * themselves could not be listed in a public test (DEC-064, DEC-091).
 */
describe("the Jenkins case study describes no infrastructure detail", () => {
  const record = () =>
    JSON.stringify(getPublishedProjectBySlug("jenkins-ci-cd-migration-and-agent-modernization"));

  it.each([
    ["IP address", /\b\d{1,3}(\.\d{1,3}){3}\b/],
    ["host name", /\b[a-z0-9-]+\.(com|net|org|io|dev|cloud|internal|local|lan)\b/i],
    ["twelve-digit account number", /\b\d{12}\b/],
    ["AWS resource identifier", /\barn:|\b(i|ami|sg|vpc|subnet|vol)-[0-9a-f]{8,}\b/i],
    ["port or environment variable", /:\d{2,5}\b|\b[A-Z]+_[A-Z_]+\b/],
  ])("contains no %s", (_, pattern) => {
    expect(record()).not.toMatch(pattern);
  });

  it("stops at what was verified, and claims no passing test run", () => {
    expect(record()).not.toMatch(/\btests?\b[^.]*\bpass/i);
  });
});

describe("the professional identity is public", () => {
  it("exposes the profile, so the Hero renders", () => {
    expect(getPublishedProfile()?.fullName).toBe("Randi Fajar Wicaksono");
  });

  it("carries a headline and summary with no draft marker left", () => {
    const published = getPublishedProfile();

    expect(published?.headline).toBeTruthy();
    expect(published?.summary).toBeTruthy();
    expect(`${published?.headline} ${published?.summary}`).not.toMatch(/DRAFT\s+PLACEHOLDER/);
  });

  it("contributes half of the launch rule (DEC-030)", () => {
    // A Published profile is one of the two conditions. The other is two
    // Published projects, asserted in its own block below.
    expect(getPublishedProfile()).not.toBeNull();
  });
});

describe("employment history and resume are public", () => {
  /**
   * DEC-072, 2026-11-27: the infrastructure role ended on Randi's last working
   * day, 27 November 2026. No role is current; the infrastructure role is the
   * most recent and still leads, and the history keeps all four roles.
   */
  it("exposes all four roles, the infrastructure role most recent and first (FAC-EXP-001)", () => {
    const roles = getPublishedExperience();

    expect(roles).toHaveLength(4);
    expect(roles[0]?.position).toBe("AI Delivery Engineer, Infrastructure Team");
    expect(roles.filter((role) => role.isCurrent)).toHaveLength(0);
    expect(roles[0]?.endDate).toBe("2026-11-01");
    expect(getMostRecentExperience()?.id).toBe("experience-zettabyte-ai-delivery-engineer");
    expect(getMostRecentExperience("backend")?.id).toBe("experience-zettabyte-backend-developer");
  });

  /**
   * The dates Randi confirmed on 2026-11-18. The backend role ended the month
   * before the infrastructure role began, so the timeline has no gap and no
   * overlap.
   */
  it("ends the backend role the month before the infrastructure role starts", () => {
    const roles = getPublishedExperience();
    const backend = roles.find((role) => role.id === "experience-zettabyte-backend-developer");

    expect(roles[0]?.startDate).toBe("2026-08-01");
    expect(backend?.isCurrent).toBe(false);
    expect(backend?.endDate).toBe("2026-07-01");
  });

  /**
   * DEC-063, 2026-11-19. The site said "ZettaByte"; Randi chose "Zettabyte",
   * the spelling of his infrastructure résumé (his backend résumé mixes the
   * two). Every role must agree, or the employer appears twice in the grouped
   * Work Experience (DEC-055).
   */
  it("spells the employer as Randi's résumés do", () => {
    for (const role of getPublishedExperience()) {
      expect(role.companyName, role.id).toBe("Zettabyte Pte Ltd");
    }
  });

  it("gives every non-current role an end date that does not precede its start", () => {
    for (const role of getPublishedExperience()) {
      if (role.isCurrent) {
        expect(role.endDate, role.id).toBeUndefined();
        continue;
      }

      expect(role.endDate, role.id).toBeDefined();
      expect(role.endDate! >= role.startDate, role.id).toBe(true);
    }
  });

  it("exposes one active résumé per variant, each at its stable public path", () => {
    // FAC-RESUME-004, amended (DEC-073): one file per variant, so which file a
    // link loads is never ambiguous. The default is the backend résumé, which
    // the legacy /resume.pdf also redirects to.
    expect(getPublishedResumeFor("backend")?.publicPath).toBe("/resume/backend.pdf");
    expect(getPublishedResumeFor("infrastructure")?.publicPath).toBe("/resume/infrastructure.pdf");
    expect(getDefaultResume()?.variant).toBe("backend");
  });
});

describe("the 2026-11-19 profile decisions hold", () => {
  // SUP-015: the location the experience records and both résumés use.
  it("states the location as Sleman, Yogyakarta, Indonesia", () => {
    expect(getPublishedProfile()?.location).toBe("Sleman, Yogyakarta, Indonesia");
  });

  /**
   * SUP-018. Docker had been "currently learning" since launch on purpose
   * (SUP-008); Randi reclassified it, and classified Jenkins, Linux, and AWS,
   * as professional experience. Asserted so that a later edit cannot quietly
   * move any of the four back, or drop one.
   */
  it("classifies Docker, Jenkins, Linux, and AWS as professional experience", () => {
    const published = getPublishedSkillGroups().flatMap((view) => view.skills);

    for (const id of ["skill-docker", "skill-jenkins", "skill-linux", "skill-aws"]) {
      const skill = published.find((candidate) => candidate.id === id);

      expect(skill, id).toBeDefined();
      expect(skill?.classification, id).toBe("professional-experience");
    }
  });
});

/**
 * Skills and AI practices went public on 2026-08-08, when Randi confirmed the
 * classifications and the workflow wording. Neither required new copy — the
 * review was what was missing, not the content.
 */
describe("skills and the AI-assisted practice are public", () => {
  it("exposes every skill, grouped", () => {
    const groups = getPublishedSkillGroups();

    expect(groups.length).toBeGreaterThan(0);
    // Twelve at launch; Jenkins, Linux, and AWS added 2026-11-19 (SUP-018).
    expect(groups.flatMap((group) => group.skills)).toHaveLength(15);
  });

  it("omits no group it returns", () => {
    // FAC-HOME-005: an announced-but-empty group is worse than an absent one.
    for (const group of getPublishedSkillGroups()) {
      expect(group.skills.length).toBeGreaterThan(0);
    }
  });

  /**
   * FAC-AI-002, as V3 states it (SUP-014). The AI workflow section and its
   * records went in V3 P5b; AI-assisted work is now one engineering practice,
   * and it must still pair what the tools do with what stays Randi's. The v2
   * schema enforced that pairing with two required fields; this does now.
   */
  it("keeps AI activity paired with human accountability (FAC-AI-002)", () => {
    const practice = getPublishedEngineeringPractices().find(
      (candidate) => candidate.id === "practice-own-the-ai-output",
    );

    expect(practice, "the AI practice is not published").toBeDefined();
    expect(practice!.description).toMatch(/\bAI\b/);
    expect(practice!.description).toMatch(/decisions and checks stay mine/);
  });
});

describe("the site is launch-ready, so indexing is enabled", () => {
  /**
   * The switch that lifts noindex and lets robots.txt allow crawling. It is
   * derived from content rather than set by hand, so nobody had to remember to
   * enable indexing at launch and nobody could enable it early.
   *
   * Both halves of DEC-030 are asserted, because either one silently breaking
   * would leave the site either invisible or indexed while incomplete.
   */
  it("reports launch-ready with a Published profile and two Published projects", () => {
    expect(getPublishedProfile()).not.toBeNull();
    expect(getPublishedProjects().length).toBeGreaterThanOrEqual(2);
    expect(isPubliclyLaunchReady()).toBe(true);
  });
});

describe("confirmed contact decisions are already public", () => {
  // DEC-014, DEC-015, DEC-016 are Confirmed rather than placeholders.
  it("exposes the email channel", () => {
    expect(getPublishedContactChannels()).toHaveLength(1);
  });

  it("exposes both external profiles with https urls", () => {
    const profiles = getPublishedExternalProfiles();

    expect(profiles.map((entry) => entry.platform).sort()).toEqual(["github", "linkedin"]);
    for (const entry of profiles) {
      expect(entry.url.startsWith("https://")).toBe(true);
    }
  });
});
