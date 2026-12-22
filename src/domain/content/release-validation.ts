import type { ContentSet, ValidationIssue } from "@/domain/content/validation";
import { validateContentSet } from "@/domain/content/validation";
import { DISCIPLINES, MODES, isPubliclyEligible } from "@/domain/content/types";

/**
 * Release validation.
 *
 * The second, stricter gate (ADR-006). Structural validation asks "is this
 * content coherent?"; this asks "is this content ready to be seen by a
 * recruiter?".
 *
 * Splitting the two is what makes it safe to develop against Draft
 * placeholders at all: a development build succeeds with them, a release build
 * cannot. That only holds if this gate is genuinely strict, so it errs toward
 * refusing rather than allowing.
 */

/**
 * Markers that must never survive into Published content.
 *
 * NFAC-CONTENT-004 names TODO, TBD, Lorem ipsum, fake metrics, empty headings,
 * and draft notes. The scan is case-insensitive and applied to every string
 * reachable from a Published record, not just top-level fields, because
 * placeholders hide inside nested challenge and decision objects.
 */
const PLACEHOLDER_PATTERNS: readonly { readonly label: string; readonly pattern: RegExp }[] = [
  /*
   * All-caps markers are matched case-SENSITIVELY.
   *
   * The convention for an unresolved marker is uppercase: TODO, FIXME,
   * DRAFT PLACEHOLDER. Lowercase prose legitimately discusses the same
   * concepts, and a case-insensitive match cannot tell the two apart.
   *
   * This is not hypothetical. The Personal Developer Portfolio case study
   * explains that development ran against placeholder content behind a
   * stricter release gate — a sentence describing this very mechanism. A
   * case-insensitive rule rejected it, which would have meant deleting an
   * accurate explanation to satisfy the checker.
   *
   * The residual risk is a lowercase `todo:` slipping through. That is the
   * lesser failure: a missed marker is caught by the content review in
   * docs/release-checklist.md step 3, whereas a false positive pressures the
   * author to degrade correct content.
   */
  { label: "DRAFT PLACEHOLDER", pattern: /DRAFT\s+PLACEHOLDER/ },
  { label: "PLACEHOLDER", pattern: /\bPLACEHOLDER\b/ },
  { label: "TODO", pattern: /\bTODO\b/ },
  { label: "TBD", pattern: /\bTBD\b/ },
  { label: "FIXME", pattern: /\bFIXME\b/ },
  { label: "XXX", pattern: /\bXXX\b/ },

  // Never legitimate prose in a portfolio, at any casing.
  { label: "Lorem ipsum", pattern: /lorem\s+ipsum/i },
  {
    label: "pending approval",
    pattern: /\bpending\s+(product\s+owner|approval|selection|confirmation)\b/i,
  },

  /*
   * Bracketed editorial notes.
   *
   * The all-caps markers above are matched case-sensitively because lowercase
   * prose legitimately discusses them. Inside square brackets that concern
   * disappears: bracketed text carrying a request is an instruction to the
   * author, whatever its casing. So this rule catches a lowercase
   * "[placeholder]" that the case-sensitive PLACEHOLDER rule deliberately
   * lets through.
   *
   * This gap was live, not theoretical. The content brief handed to an
   * external assistant asked it to emit "[NEED FROM RANDI: ...]" wherever it
   * could not verify a fact, and thirty of those came back. Not one of the
   * patterns above would have caught a single one. A convention invented to
   * make unverified content *visible* had quietly created a class of
   * placeholder the gate could not see — the safety mechanism and the hole
   * were the same decision.
   *
   * Markdown links are the false-positive risk, since content uses them. The
   * rule therefore requires a request keyword inside the brackets:
   * "[GitHub](https://…)" and "[the docs](/docs)" are untouched. Verified
   * against all 284 strings in the current content set with zero false
   * positives.
   */
  {
    label: "bracketed editorial note",
    pattern:
      /\[[^\]]*\b(needs? from|to be (written|supplied|added|confirmed|decided)|placeholder|pending|fill in)\b[^\]]*\]/i,
  },
];

/** Slugs of the two confirmed launch case studies (Handoff section 4). */
const REQUIRED_LAUNCH_SLUGS = [
  "personal-developer-portfolio",
  "jury-process-management-integration",
] as const;

/**
 * Fields that are never rendered to a visitor.
 *
 * NFAC-CONTENT-004 is about what reaches production *content*, so identifiers,
 * cross-reference keys, and enum-like values are excluded from the scan.
 * Including them produces false positives — an id such as
 * "experience-placeholder-current" is internal bookkeeping, not copy a
 * recruiter will ever read.
 */
const NON_RENDERED_KEYS = new Set([
  "id",
  "slug",
  "ownerId",
  "ownerType",
  "photoAssetId",
  "mediaAssetIds",
  "technologyIds",
  "projectIds",
  "relatedProjectIds",
  "relatedExperienceIds",
  "publicationStatus",
  "confidentialityClass",
  "deliveryStatus",
  "projectType",
  "classification",
  "group",
  "platform",
  "type",
  "fileFormat",
  // A case-study diagram's shape: "handoff", "pipeline", or "before-after". Its
  // words are scanned.
  "kind",
]);

/**
 * Collect every rendered string reachable from a value, for deep placeholder
 * scanning. Nested objects are traversed because placeholders hide inside
 * challenge and decision entries, not just top-level fields.
 */
function collectRenderedStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectRenderedStrings(item, out);
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      if (NON_RENDERED_KEYS.has(key)) {
        continue;
      }
      collectRenderedStrings(item, out);
    }
  }
  return out;
}

function scanForPlaceholders(
  record: unknown,
  contentType: string,
  recordId: string,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  for (const text of collectRenderedStrings(record)) {
    for (const { label, pattern } of PLACEHOLDER_PATTERNS) {
      if (pattern.test(text)) {
        issues.push({
          rule: "no-published-placeholders",
          contentType,
          recordId,
          message:
            `Published content contains the placeholder marker "${label}". ` +
            `Production content must not ship unresolved placeholders ` +
            `(NFAC-CONTENT-004).`,
        });
        break;
      }
    }
  }

  return issues;
}

export interface ReleaseValidationOptions {
  /** The configured production site URL, if any. */
  readonly siteUrl?: string | undefined;
}

/**
 * Run structural validation plus every launch-readiness rule.
 *
 * An empty array means the site is releasable.
 */
export function validateRelease(
  content: ContentSet,
  options: ReleaseValidationOptions = {},
): ValidationIssue[] {
  // Everything structural must still hold at release.
  const issues: ValidationIssue[] = [...validateContentSet(content)];
  const add = (issue: ValidationIssue) => issues.push(issue);

  const publishedProjects = content.projects.filter(isPubliclyEligible);

  /* At least two Published projects (DEC-030, FAC-HOME-004). --------------- */
  if (publishedProjects.length < 2) {
    add({
      rule: "minimum-published-projects",
      contentType: "Project Case Study",
      message:
        `Only ${publishedProjects.length} project(s) are Published and publishable. ` +
        `Version 1 launches with at least two.`,
    });
  }

  /* Both confirmed launch case studies are Published. ---------------------- */
  for (const slug of REQUIRED_LAUNCH_SLUGS) {
    const project = content.projects.find((candidate) => candidate.slug === slug);

    if (!project) {
      add({
        rule: "required-launch-projects",
        contentType: "Project Case Study",
        recordId: slug,
        message: `Required launch case study "${slug}" is not registered.`,
      });
      continue;
    }

    if (!isPubliclyEligible(project)) {
      add({
        rule: "required-launch-projects",
        contentType: "Project Case Study",
        recordId: project.id,
        message:
          `Required launch case study "${slug}" is not publicly eligible ` +
          `(status "${project.publicationStatus}", classified ` +
          `"${project.confidentialityClass}").`,
      });
    }
  }

  /* Exactly one active Published Resume per variant (FAC-RESUME-001). ----- */
  // Amended for V3 (DEC-073): the backend and the infrastructure résumé are
  // both published, and the legacy /resume.pdf redirects to the backend one,
  // so a release without either would break a link the site offers.
  const activeResumes = content.resumes.filter(
    (candidate) => candidate.isActive && candidate.publicationStatus === "published",
  );

  for (const variant of DISCIPLINES) {
    const ofVariant = activeResumes.filter((candidate) => candidate.variant === variant);

    if (ofVariant.length !== 1) {
      add({
        rule: "exactly-one-active-resume",
        contentType: "Resume",
        message:
          `${ofVariant.length} ${variant} Resume(s) are active and Published. ` +
          `Exactly one per variant is required at release.`,
      });
    }
  }

  /* A Published Professional Profile (FAC-PROFILE-001). -------------------- */
  if (!isPubliclyEligible(content.profile)) {
    add({
      rule: "published-profile-required",
      contentType: "Professional Profile",
      recordId: content.profile.id,
      message:
        `The Professional Profile is "${content.profile.publicationStatus}". ` +
        `The homepage cannot present a professional identity without it.`,
    });
  }

  /* Published Work Experience (FAC-EXP-001). ------------------------------- */
  if (content.experience.filter(isPubliclyEligible).length === 0) {
    add({
      rule: "published-experience-required",
      contentType: "Work Experience",
      message: "No Work Experience record is Published.",
    });
  }

  /* Published skills (FAC-SKILL-001). -------------------------------------- */
  // FAC-AI-001's companion rule, "published-ai-practices-required", went with
  // the AI section in V3 P5b (SUP-014): V3 states AI-assisted practice in the
  // engineering approach instead.
  if (content.skills.filter(isPubliclyEligible).length === 0) {
    add({
      rule: "published-skills-required",
      contentType: "Technical Skill",
      message: "No Technical Skill is Published.",
    });
  }

  /* A published hero photograph (UX3 7.6, OPEN-010). --------------------- */
  // Until there is one, the Overall hero shows a labelled placeholder on
  // staging. That is fine to review and wrong to release, so the release is
  // refused until the photograph is set, published, and sized for the image
  // component, which needs its dimensions to reserve space (no layout shift).
  {
    const heroId = content.profile.heroPhotoAssetId;
    const hero = content.mediaAssets.find((asset) => asset.id === heroId);

    if (!hero || !isPubliclyEligible(hero) || !hero.width || !hero.height) {
      add({
        rule: "published-hero-photograph-required",
        contentType: "Professional Profile",
        recordId: content.profile.id,
        message: heroId
          ? `The hero photograph "${heroId}" must be published, with its width and height.`
          : "No hero photograph is set, so the Overall hero still shows its placeholder (OPEN-010).",
      });
    }
  }

  /* A Published intro for every mode (UX3 7, NFAC-A11Y-003). --------------- */
  // The intro is the mode hero's copy, and its heading is the page's h1. A mode
  // without one renders no hero and so no h1 at all. Structural validation
  // allows a missing intro (rule 17 says "at most one"), so content can be
  // drafted a mode at a time; a release cannot ship that state.
  for (const mode of MODES) {
    if (!content.modeIntros.some((intro) => intro.mode === mode && isPubliclyEligible(intro))) {
      add({
        rule: "published-mode-intros-required",
        contentType: "Mode Intro",
        message: `No Published intro for the "${mode}" mode, so its page would have no h1.`,
      });
    }
  }

  /* No placeholder text in anything publicly visible (NFAC-CONTENT-004). --- */
  const publiclyVisible: readonly [string, readonly { id: string }[]][] = [
    ["Professional Profile", isPubliclyEligible(content.profile) ? [content.profile] : []],
    ["Work Experience", content.experience.filter(isPubliclyEligible)],
    ["Project Case Study", publishedProjects],
    ["Technical Skill", content.skills.filter(isPubliclyEligible)],
    ["Media Asset", content.mediaAssets.filter(isPubliclyEligible)],
    ["Contact Channel", content.contactChannels.filter(isPubliclyEligible)],
    ["External Professional Profile", content.externalProfiles.filter(isPubliclyEligible)],
    // The V3 records (V3 P5b). They render on every mode page, and until this
    // was added none of them was scanned: a TODO in a career chapter would have
    // passed release validation.
    ["Mode Intro", content.modeIntros.filter(isPubliclyEligible)],
    ["Career Chapter", content.careerChapters.filter(isPubliclyEligible)],
    ["Education", content.education.filter(isPubliclyEligible)],
    ["Certification", content.certifications.filter(isPubliclyEligible)],
    ["Language", content.languages.filter(isPubliclyEligible)],
    ["Engineering Practice", content.engineeringPractices.filter(isPubliclyEligible)],
    ["Toolkit Group", content.toolkitGroups.filter(isPubliclyEligible)],
    ["Project Overview", content.projectOverviews.filter(isPubliclyEligible)],
    ["Discipline Intro", content.disciplineIntros.filter(isPubliclyEligible)],
    ["Work Area", content.workAreas.filter(isPubliclyEligible)],
  ];

  for (const [contentType, records] of publiclyVisible) {
    for (const record of records) {
      issues.push(...scanForPlaceholders(record, contentType, record.id));
    }
  }

  for (const activeResume of activeResumes) {
    issues.push(...scanForPlaceholders(activeResume, "Resume", activeResume.id));
  }

  /* Required production site URL (TD 12.2). -------------------------------- */
  const siteUrl = options.siteUrl?.trim();

  if (!siteUrl) {
    add({
      rule: "site-url-required",
      contentType: "Site Configuration",
      message: "SITE_URL is not set. Canonical links and social metadata require it at release.",
    });
  } else if (!siteUrl.startsWith("https://")) {
    add({
      rule: "site-url-required",
      contentType: "Site Configuration",
      message: `SITE_URL "${siteUrl}" must be an absolute HTTPS URL in production.`,
    });
  }

  /* Required public links (FAC-CONTACT-001, 003, 004). --------------------- */
  if (content.contactChannels.filter(isPubliclyEligible).length === 0) {
    add({
      rule: "required-public-links",
      contentType: "Contact Channel",
      message: "No public email contact channel is Published.",
    });
  }

  for (const platform of ["linkedin", "github"] as const) {
    const hasPlatform = content.externalProfiles
      .filter(isPubliclyEligible)
      .some((candidate) => candidate.platform === platform);

    if (!hasPlatform) {
      add({
        rule: "required-public-links",
        contentType: "External Professional Profile",
        message: `No Published ${platform} profile link.`,
      });
    }
  }

  /* Required social image (NFAC-SEO-004). ---------------------------------- */
  const hasSocialImage = content.mediaAssets
    .filter(isPubliclyEligible)
    .some((asset) => asset.type === "social-sharing-image");

  if (!hasSocialImage) {
    add({
      rule: "required-social-metadata",
      contentType: "Media Asset",
      message: "No Published social-sharing image for link previews.",
    });
  }

  return issues;
}
