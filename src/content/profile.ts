import { defineProfile } from "@/domain/content/define";

/**
 * Professional Profile — PUBLISHED.
 *
 * The headline and summary are Randi's own wording, which he supplied and
 * confirmed on 2026-12-01 (OPEN-001, OPEN-002, SUP-019). Every claim in them is
 * his: the roles, the dates, the technologies, the progression from internship
 * to the infrastructure team, and the disclosure of how he uses AI tooling.
 * Nothing here was written or embellished on his behalf.
 *
 * They replace the wording he supplied on 2026-08-08, as v1.1 repositioned it
 * (#42) and as Claude reworded it on 2026-11-18 for his move to the
 * infrastructure team (#99). That rewording was never confirmed: production
 * never showed it, and no page has rendered either field since V3 (#107), so
 * his review of the live V3 site did not cover them. The earlier wordings are
 * in this file's history, and the decision ledger keeps the earlier headlines.
 *
 * Both fields stay canonical content records that no page renders. Confirming
 * the wording did not approve showing it: putting either on a page needs
 * Randi's approval.
 *
 * The title is the positioning Randi approved on 2026-11-18 (D1, SUP-010), and
 * the availability wording was removed at his request the same day (SUP-011).
 *
 * The AI paragraph is deliberately kept. NFAC-CONTENT-002 requires ownership
 * language to be accurate, and stating plainly which tools accelerate the work
 * and which decisions stay his is more credible to an interviewer than leaving
 * it implied — particularly on a portfolio that documents the practice.
 */
export const profile = defineProfile({
  id: "profile-randi-fajar-wicaksono",

  // Confirmed: DEC-012.
  fullName: "Randi Fajar Wicaksono",
  displayName: "Randi Fajar Wicaksono",

  // Repositioned in v1.1 (Issue 2). DEC-003 approved "Backend-Focused
  // Full-Stack Developer" for v1; Randi's positioning is now consistently
  // Backend Developer across LinkedIn, CV, portfolio, and applications, and
  // the portfolio was the last surface still saying otherwise.
  //
  // Full-stack capability is real and still stated where it is truthful — in
  // the case studies and the technologies list. It simply no longer competes
  // with the primary identity.
  //
  // Repositioned again on 2026-11-18 (SUP-010). Since August 2026 Randi has
  // been an AI Delivery Engineer on the infrastructure team, so "Backend
  // Developer" no longer described the present. The title names the span of
  // his work rather than a job title; formal titles stay in the experience
  // timeline. The middle dot is the approved V3.1 mockup's form, and it keeps
  // "Name — Title" strings free of a second em dash.
  professionalTitle: "Software Engineer · Backend & Infrastructure",

  // Randi's wording, confirmed 2026-12-01 (OPEN-001, SUP-019). His reason: it
  // represents his professional identity across Backend and Infrastructure
  // without implying current employment (DEC-072) or limiting his capabilities
  // to particular technologies. No page renders it (see above).
  headline:
    "Software engineer with experience in backend systems, application integrations, " +
    "CI/CD automation, and cloud infrastructure.",

  // Randi's wording, confirmed 2026-12-01 (OPEN-002, SUP-019). Four paragraphs,
  // 142 words, against the 100-150 target. The first dates the infrastructure
  // role from August to November 2026, as the statement below does (DEC-072).
  // No page renders it (see above).
  //
  // The AI paragraph keeps the tool names. A generic "AI-assisted tools" was
  // considered and rejected: naming what he actually uses is the disclosure,
  // and vagueness there reads worse to an interviewer than specificity.
  summary:
    "I'm a software engineer with more than two years of hands-on professional experience, " +
    "progressing from an internship to contract and full-time backend roles before joining " +
    "the infrastructure team as an AI Delivery Engineer from August to November 2026.\n\n" +
    "My backend experience includes Node.js, GraphQL, REST APIs, MongoDB, data processing, " +
    "asynchronous workflows, and application integrations. My infrastructure experience " +
    "includes Jenkins CI/CD pipelines, deployment automation, Linux, Docker, AWS " +
    "environments, and operational troubleshooting.\n\n" +
    "Throughout my career, I have worked on problems that cross application and " +
    "infrastructure boundaries, including designing aggregation pipelines, integrating " +
    "supporting services, investigating database connectivity, CORS, memory and " +
    "background-job issues, and validating changes across development, staging, " +
    "pre-production, and production environments.\n\n" +
    "I use Codex, Claude Code, and ChatGPT to support analysis, planning, implementation, " +
    "debugging, testing, and documentation, while retaining responsibility for requirement " +
    "validation, technical decisions, code review, regression checking, security " +
    "considerations, and final verification.",

  // The V3 Overall profile statement (UX3 7.1). The first paragraph is the
  // wording proposed in the V3.1 mockup and approved by Randi on 2026-11-19
  // (OPEN-009). The second restates facts the experience records hold: one
  // employer, the sector, and the dates of the first and latest roles. Since
  // 2026-11-27 the latest role has an end, so its dates read "from August to
  // November 2026" (DEC-072). "Has been" stays true of the career so far.
  statement:
    "I began my engineering career building backend services and data workflows. Over time, " +
    "the problems expanded beyond application code into deployment pipelines, infrastructure " +
    "configuration, and the operational systems behind reliable releases.\n\n" +
    "All of it has been at Zettabyte Pte Ltd, on software for higher-education platforms: " +
    "from an internship in July 2024, through contract and full-time backend roles, to the " +
    "infrastructure team from August to November 2026.",

  // SUP-015, 2026-11-19: as in the experience records and on both résumés.
  // DEC-013 had "Yogyakarta, Indonesia".
  location: "Sleman, Yogyakarta, Indonesia",

  // There is no availability field any more. "Open to opportunities" (SUP-004,
  // renamed availabilityStatement in Q10) was removed on 2026-11-18 at Randi's
  // request, together with the field, so that it cannot quietly return
  // (SUP-011, FAC-PROFILE-001 amended).
  //
  // Nor is there a target-roles field. The list (SUP-003) was removed on
  // 2026-11-19 at Randi's request, with the field, for the same reason
  // (SUP-017).

  // DEC-019. The image was supplied on 2026-08-08, so the asset it points at
  // is Published too and the Hero renders with a photograph.
  photoAssetId: "media-profile-photograph",

  // OPEN-010, resolved 2026-11-21: the V3 hero's larger portrait (UX3 7.6).
  heroPhotoAssetId: "media-hero-photograph",

  publicationStatus: "published",
  updatedAt: "2026-12-01",
});
