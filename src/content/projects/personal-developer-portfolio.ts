import { defineProject } from "@/domain/content/define";

/**
 * Personal Developer Portfolio — PUBLISHED.
 *
 * A confirmed launch project (Handoff section 4). This one is unusual: it is a
 * case study about the very repository it lives in, so its content is written
 * from observable facts rather than requiring Randi to recall private context.
 * Decisions visible in the code, defects the checks actually caught, and
 * behaviour verified against the live deployment. Nothing here is an invented
 * achievement.
 *
 * Approved for publication by Randi on 2026-08-05, including the "Sole
 * developer" role wording — the work was AI-accelerated under his direction,
 * and `aiUsage` discloses that explicitly rather than leaving it implied.
 *
 * Brought up to Version 3 on 2026-12-27, in the wording Randi approved
 * (DEC-099, DEC-101). It says what the checks enforce, and what still depends
 * on a person's review.
 *
 * deliveryStatus moved from "in-development" to "production" on 2026-08-10.
 * The previous comment here said to revisit this at launch and not before, and
 * this is that revisit.
 *
 * The reasons it was held back are all now resolved: the launch content is
 * complete, release validation passes, and indexing is enabled. FAC-PROJECT-004
 * forbids claiming a status the work has not reached — it does not require
 * understating one it has.
 *
 * TD 9.5 requires a verified productionConfirmation for this status, and the
 * note below is a summary of the P31 production verification recorded in
 * docs/release-audit.md. That check was performed against the live deployment
 * rather than inferred from a green build, which is the distinction the rule
 * exists to enforce (NFAC-CICD-004).
 *
 * If this project is ever taken offline, this status and its confirmation come
 * down with it. The confirmation is a statement about the present, not a
 * permanent award.
 *
 * Editing any claim here means re-checking it against the repository. The
 * value of this case study is that every statement in it is verifiable.
 */
export const personalDeveloperPortfolio = defineProject({
  id: "project-personal-developer-portfolio",
  slug: "personal-developer-portfolio",
  title: "Personal Developer Portfolio",
  summary:
    "A statically generated portfolio built with typed local content, build-time validation, and " +
    "a publishing workflow that keeps records marked as draft, private or restricted off the site.",

  projectType: "personal",
  role: "Sole developer — requirements, architecture, implementation, testing, and delivery",
  deliveryStatus: "production",
  period: "2026",

  context:
    "Professional information was scattered across a CV, LinkedIn, GitHub, and private company " +
    "repositories. Recruiters and technical interviewers had no single place to understand what " +
    "kind of developer I am, what I personally contributed, and which work actually reached " +
    "production.",

  problem:
    "Most professional source code cannot be published because it belongs to private company " +
    "systems. The portfolio had to turn verified professional evidence into truthful, " +
    "confidentiality-safe case studies — without overstating delivery status or presenting team " +
    "outcomes as individual work.",

  personalResponsibilities: [
    "Defined the product requirements, acceptance criteria, and technical design before writing code.",
    "Designed the content model so publication status, delivery status, and confidentiality are three independent axes.",
    "Implemented build-time validation that keeps records marked as draft, private or restricted from rendering.",
    "Built the static site with Next.js App Router using Server Components by default.",
    "Set up the automated quality gate and the branch-and-pull-request publishing workflow.",
  ],

  technicalApproach:
    "Content lives in typed TypeScript modules parsed by Zod at import, so a malformed record " +
    "fails the build rather than reaching a page. A selector layer is the only way pages read " +
    "content, and it applies one eligibility rule: published, and classified public or " +
    "sanitized. Project routes are generated at build time from that selector, so an " +
    "unpublished project has no route, no sitemap entry, and no metadata — its absence is what " +
    "hides it, not a runtime check.",

  workflowOrArchitecture:
    "Typed content modules → Zod structure validation → cross-record validation → selector layer " +
    "→ Server Components → static HTML. Two validation modes exist: a structural one that runs " +
    "on every pull request, and a stricter release one that additionally rejects placeholder " +
    "text and requires the launch content to be complete.",

  // The chain above, drawn as a pipeline (DEC-076, backlog item 11). Approved
  // by Randi as a proposal on 2026-11-28. The structural mode runs the Zod and
  // the cross-record checks (`npm run validate:content`); the release mode adds
  // `npm run validate:release`.
  diagram: {
    kind: "pipeline",
    title: "How content becomes a page",
    description:
      "Typed content modules pass through Zod structure validation and cross-record validation, " +
      "then the selector layer and Server Components, and become static HTML. Validation runs in " +
      "two modes: a structural one on every pull request, and a stricter release one that also " +
      "rejects placeholder text and requires the launch content to be complete.",
    stages: [
      { label: "Typed content modules" },
      { label: "Zod structure validation", emphasis: true },
      { label: "Cross-record validation", emphasis: true },
      { label: "Selector layer" },
      { label: "Server Components" },
      { label: "Static HTML" },
    ],
    modes: {
      label: "Two validation modes",
      items: [
        {
          name: "Structural",
          heading: "On every pull request",
          body: "Each record has the right shape, and the records agree with each other.",
        },
        {
          name: "Release",
          heading: "Stricter, before a release",
          body: "Also rejects placeholder text, and requires the launch content to be complete.",
          emphasis: true,
        },
      ],
    },
  },

  challenges: [
    {
      title: "Preventing accidental disclosure structurally rather than by discipline",
      description:
        "Marking content as Draft hides it from the website but does not make it private on " +
        "GitHub. The repository is public, so Draft content still has to be safe to read " +
        "directly. The model separates 'will the site show this' from 'is this safe to publish " +
        "at all', and validation enforces that private and restricted material can never be " +
        "marked published.",
    },
    {
      title: "Building against content that does not exist yet",
      description:
        "Waiting for final copy would have blocked all implementation. Instead the first version " +
        "was built against structurally valid Draft placeholders, and a separate release " +
        "validation, run before every release, fails while any placeholder remains. Development " +
        "was never blocked.",
    },
  ],

  decisionsAndTradeoffs: [
    {
      decision: "Typed local content modules instead of a CMS or database",
      rationale:
        "One author, infrequent updates, and a need for review and rollback. Git already provides " +
        "history, review, and rollback; a CMS would add hosting, authentication, and a migration " +
        "surface for no benefit at this scale.",
      tradeoff:
        "Content changes require a repository change and a pull request rather than a browser " +
        "editor. Accepted since Version 1, and the selector boundary keeps a later migration open.",
    },
    {
      decision: "Server Components by default, with a few small interactive parts",
      rationale:
        "The site is almost entirely static content. Shipping React state to the browser for " +
        "content that never changes would cost load time for nothing.",
      tradeoff:
        "Interactive behaviour must be deliberately isolated. In Version 1 only the mobile " +
        "navigation menu was a Client Component. Version 3 has six: the mode switch, the animated " +
        "hero, the résumé menu, the career sequence, the project filter, and the copy-email button.",
    },
    {
      decision: "Two validation modes rather than one",
      rationale:
        "A single strict validator would have blocked every early commit, since no real content " +
        "existed yet. Splitting structural from release validation let implementation proceed " +
        "while keeping the launch gate strict.",
      tradeoff:
        "Two code paths to maintain, and the release gate must be genuinely strict or it provides " +
        "false confidence.",
    },
  ],

  implementationSummary:
    "The site is a statically generated Next.js App Router site with no database, no runtime " +
    "API, and no CMS. Content lives in typed TypeScript modules parsed by Zod at import, so a " +
    "malformed record fails the build rather than reaching a page. Cross-record rules cover what " +
    "no single schema can see — unique slugs, valid references, at most one active résumé per " +
    "discipline, no published private content. A selector layer is the only path from content to " +
    "pages, enforced by a lint rule rather than by convention.\n\n" +
    "Everything else is deliberately absent: no authentication, admin dashboard, CMS, database, " +
    "backend API, contact form, state-management library, UI component library, or analytics. " +
    "Each was excluded by an explicit decision rather than left undone. Docker was scoped as a " +
    "post-launch enhancement so it could not delay the launch.\n\n" +
    "Its project name is Randi W01, a personal engineering portfolio. Version 2 redesigned the " +
    "interface without changing any claim. Version 3 reorganized the site into three modes, " +
    "Overall, Backend, and Infrastructure, with a résumé for each discipline. Since then, changes " +
    "are assembled on a staging branch, reviewed on a preview deployment, and released together.",

  testingAndVerification:
    "Domain logic is test-driven: schema rules, publication and confidentiality filtering, " +
    "selectors, and adjacent-project navigation all have tests written before the implementation. " +
    "Component tests cover reusable behaviour. End-to-end tests run against a production build on " +
    "Chromium, Firefox, and WebKit, including automated accessibility scans where critical and " +
    "serious findings fail the run.",

  outcome:
    "The site is deployed and running on managed hosting. A pull request cannot merge into " +
    "production until the automated quality gate passes: formatting, linting, strict type " +
    "checking, content validation, unit and component tests, a production build, and end-to-end " +
    "plus accessibility tests across three browser engines.\n\n" +
    "The confidentiality behaviour is verified against the live deployment rather than assumed. " +
    "An unknown project URL and an unpublished one return byte-identical responses, so the " +
    "website itself does not show that unpublished work exists. Unpublished projects are absent " +
    "from the sitemap and carry no metadata, because their routes are never generated in the " +
    "first place. The publishing pipeline enforces declared content eligibility and " +
    "confidentiality classifications, while human review remains responsible for accurate " +
    "classification and for preventing sensitive information from entering the public " +
    "repository.\n\n" +
    "Several defects were caught by the checks rather than by review: a colour pairing that " +
    "failed the WCAG AA contrast threshold, two routes that shipped with no primary heading, and " +
    "a build that passed locally but failed in CI because line endings differed between the two " +
    "environments. Each was fixed at the cause and covered by a regression test.",

  aiUsage:
    "AI accelerated repository analysis, implementation planning, scoped code generation, and " +
    "test authoring. I retained responsibility for the requirements, the architecture, reviewing " +
    "every change, and deciding what was correct. Where an AI-proposed approach conflicted with " +
    "the approved design, the conflict was recorded and resolved explicitly rather than absorbed " +
    "silently.",

  lessonsLearned:
    "**Encoding a rule beats remembering it.** The confidentiality requirements could have been a " +
    "checklist. Making them validation failures meant that publishing restricted content, or " +
    "labelling work as production without verified deployment, now fails validation instead of " +
    "depending on memory.\n\n" +
    "**Verifying each part is not the same as verifying the whole.** Two branches each passed " +
    "their own checks and broke CI the moment they merged, because neither contained both the " +
    "linter configuration and the file it needed to cover. The lesson was not to test more, but " +
    "to test the combination that actually ships.\n\n" +
    "**A local check that does not reproduce CI is worse than no local check.** The same commit " +
    "passed locally and failed in CI because a Windows checkout and a Linux runner disagreed on " +
    "line endings. Until that was normalised, every local 'verified' was quietly meaningless.\n\n" +
    "**A quality threshold encodes a judgement, and mine was wrong.** The accessibility scan " +
    "blocked on critical and serious findings only. Missing page headings are rated moderate, so " +
    "two routes reached production with no primary heading at all. Tool severity describes how " +
    "badly a rule breaks a page in general; it does not know which requirements a given project " +
    "treats as launch-blocking.\n\n" +
    "**A gate that has never run is not a gate.** Running the release pipeline end to end for " +
    "the first time turned up four problems, and every one existed because a check had never " +
    "been executed: a dependency audit that reported three high-severity advisories the moment " +
    "it was finally run; a link validator wired into the release script whose file had never " +
    "been written, so the command could only ever crash; a workflow committed and never once " +
    "dispatched; and a broken asset that no test in the project could detect, because only a " +
    "browser audit looks for it. The pattern was consistent. The checks that ran on every change " +
    "were sound; the ones reserved for the moment that mattered were the broken ones, and " +
    "reserving them is precisely what kept them broken.\n\n" +
    "**Splitting the launch gate from the development gate was the decision that made the rest " +
    "workable.** Development ran for the entire build against placeholder content, with a second " +
    "validator that refused to let any of it reach production.",

  technologyIds: [
    "skill-typescript",
    "skill-react",
    "skill-nextjs",
    "skill-vitest",
    "skill-playwright",
    "skill-git",
    "skill-ai-assisted-engineering",
  ],

  // TD 9.5 and FAC-PROJECT-004. Every figure here was measured against the
  // live deployment during P31 and is recorded in docs/release-audit.md.
  productionConfirmation: {
    verified: true,
    note:
      "Verified against the live deployment rather than inferred from a successful build " +
      "(NFAC-CICD-004). Every public route returns 200, the resume serves as a PDF, robots and " +
      "the sitemap reflect the launched state, and the security headers are present. A Lighthouse " +
      "audit of the homepage, the projects index, and a case study scored 97 or above for " +
      "performance and 100 for accessibility, best practices, and SEO on all three.",
  },

  confidentialityClass: "public",

  // Published and featured together: Technical Design 9.4 requires every
  // featured project to be Published. featuredPriority 3 places it after the
  // professional case studies (DEC-099); it was first until 2026-12-26.
  featured: true,
  featuredPriority: 3,
  publicationStatus: "published",
  updatedAt: "2026-12-27",
});
