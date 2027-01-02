# V3 Improvement Backlog

## Document Information

| Field | Value |
|---|---|
| Date | 2026-11-26 |
| Status | **Done.** Every item in section 2 is closed, the last one live since 2026-12-23 (#216). Randi's answers of 2026-11-27 are in section 1.1, and section 4 lists what landed |
| Source | Randi's decisions of 2026-11-26 on what was left open after V3, numbered here as he numbered them (decisions 1 to 12) |
| Scope | Improve V3, not redesign it. The architecture, the Cinematic Blue Editorial design system, the content-governance and confidentiality rules, the accessibility requirements, the security controls, and the release discipline all stay as they are |
| Delivery | One focused pull request per item into `staging`, each gated in full and merged only with Randi's approval. Nothing reaches `production` except through a promotion he approves |

---

## 1. The decisions

1. **Project overviews (OPEN-011).** Five are published under their current titles and summaries:
   - Jenkins CI/CD Migration and Agent Modernization
   - Notification Hub and AWS Email Events
   - Configurable Data Tables and Export Workflows
   - Notification and Document Service Integrations
   - Evaluation and Certification Platform

   "AI-Assisted Development Across Three Applications" stays Draft. Randi would rather show
   AI-assisted development through his engineering practice and his technical contributions than
   as a project of its own. Before anything is published, every summary, contribution, and
   technology is checked against the confidentiality and publication rules.
2. **Résumés and employment (D6, revised).** There will be two résumés, Backend Engineering and
   Infrastructure Engineering. Both carry the same employment chronology but emphasise different
   capabilities, skills, and projects. Randi supplies both PDFs. Until both are approved, the
   current résumé stays and no placeholder is published. Once they are, the Résumé menu offers
   the variant that matches the active mode, and `/resume.pdf` keeps working. When the current
   role ends, the employment records and every present-tense description change with it.
3. **A third case study (OPEN-003).** Jenkins CI/CD Migration and Agent Modernization becomes the
   first Infrastructure case study. It covers the engineering context and the original problem,
   Randi's responsibilities and contribution, the build-agent migration, the technical decisions
   and tradeoffs, the connectivity and configuration challenges, security and quality, testing and
   verification, the verified outcomes, and the lessons learned. Nothing is invented: a content
   proposal comes first, with every fact that needs Randi's confirmation marked.
4. **Project visuals (OPEN-006).** Original, minimalist technical diagrams, where they genuinely
   support a case study. They can be conceptual architecture, workflow, data-flow, CI/CD
   lifecycle, or before-and-after diagrams.
   - They are styled in the Cinematic Blue Editorial design system.
   - They never show proprietary topology, internal screenshots, source code, credentials,
     hostnames, or confidential company information.
   - Nothing decorative is added to fill space.
   - Randi reviews a proposal before anything is published.
5. **Custom domain (OPEN-007).** Deferred. `randi-fajar-wicaksono.vercel.app` stays.
   - **New:** a post-deployment smoke check. It verifies the canonical domain, the portfolio's
     identity, the published routes, the résumé, the sitemap, and the canonical metadata, so that
     the alias incident recorded on 2026-11-17 cannot happen again unnoticed.
6. **Card headlines.** The social-card renderer gets a real bold weight.
   - The cards keep Geist and their visual identity.
   - Every card is verified: Overall, Backend, Infrastructure, Projects, and each case study.
   - The release audit records the finding, its cause, the fix, and its verification.
7. **Card word spacing.** Check whether a compatible newer renderer fixes it. It does not justify
   a new dependency, a risky framework upgrade, or a complicated workaround. Without a
   straightforward fix, the limitation is documented and deferred.
8. **The next promotion.** #133 waits for the next approved V3 improvements. A maintenance-only
   change is promoted on its own only if it becomes urgent or security-critical. The
   `staging`-to-`production` workflow and its gates stay. Nothing is promoted without Randi's
   explicit approval.
9. **The Staging Preview review.** It stays mandatory.
   - Randi reviews the Preview through his Vercel account before he approves a promotion.
   - Production verification stays a separate post-deployment step and does not replace the
     review.
   - He gets a concise checklist for it.
10. **Home page mobile performance.** Investigate the 4.4 s Speed Index.
    - Compare several measurements rather than a single run.
    - Measure Backend and Infrastructure separately.
    - Keep the cinematic experience: no meaningful animation is removed, and visual quality is
      not lowered, just to chase a score.
    - Findings and proposals come before any significant change.
11. **Workspace instructions.** These are kept outside this repository and handled there.
12. **Project identity.** The project is named **Randi W01**: designation W01, a Personal
    Engineering Portfolio, with the design identity Cinematic Blue Editorial. W01 is the first
    generation under this identity.
    - The name is used in the README, in project documentation, and in future release records.
    - Randi's full name stays the primary identity on the website.
    - V1, V1.1, V2, and V3 keep their names, and release versioning continues as it is.
    - The repository, the Vercel project, the production domain, and the package name are not
      renamed yet. A migration proposal comes first.

### 1.1 The answers of 2026-11-27

Randi answered the questions this backlog raised. Each answer is also recorded in the decision
ledger, as DEC-071 to DEC-080 alongside the decisions above.

- **A. After 27 November 2026 (DEC-072).**
  - The headline stays "Software Engineer · Backend & Infrastructure".
  - The AI Delivery Engineer role ends on 27 November 2026. Zettabyte is presented as Randi's most
    recent employer, not his current one.
  - Present-tense descriptions of the role become completed experience, and "Current role" becomes
    "Most recent role" where it appears.
  - The full history and career progression stay. Nothing says he is unemployed or available, and
    no new employment is claimed.
- **B. The Geist font files.** Approved. They come from an official source, are checked for
  authenticity, weights, licence, and compatibility with the card renderer, and are committed with
  their licence.
- **C. The README (DEC-071).**
  - It opens with "Randi W01" and the tagline "An evolving engineering identity."
  - It may name Regulus AL01 as another project in Randi's personal engineering collection, without
    implying any dependency or integration between the two.
  - The tagline may also appear in project documentation and in the portfolio's own case study, but
    not in the website's hero.
- **D. The default résumé (DEC-073).**
  - `/resume.pdf` keeps serving the backend résumé.
  - Each variant has one canonical file at a stable path: `/resume/backend.pdf` and
    `/resume/infrastructure.pdf`.
  - The selector recommends the variant for the current mode, and keeps both reachable.
- **E. Merge authorization (DEC-080).** Claude may merge a pull request that Randi has explicitly
  authorized, under the conditions now in `docs/governance/git-workflow.md` section 11. Approval to
  implement a change is not approval to merge it, and a promotion always needs its own approval.
- **F. The Résumé description (DEC-074).** The Overall page describes the Résumé link as "Résumés —
  Backend and infrastructure versions.", which is untrue while only the backend résumé exists.
  - The label and description come from the published résumé records.
  - Today they read "Résumé — Backend engineering résumé."
  - Once both variants are published, the page reflects that by itself.
  - This becomes item 14.

### 1.2 The decisions of 2026-11-30

Randi's decisions of 2026-11-30 are DEC-082 to DEC-091 in the decision ledger. Most belong to one
item and are recorded there. Two concern the whole backlog:

- **Factual corrections first (DEC-089).** A correction to a professional claim on the live site
  is promoted on its own, ahead of cosmetic improvements and without waiting to be bundled. The
  release gate, his Staging Preview review, and his promotion approval still apply. Item 15 was
  the first.
- **Technology names (DEC-088).** The skills and toolkit sections may name the technologies Randi
  has worked with, Nginx included. Case studies follow DEC-064: no internal topology,
  configuration details, or relationships between internal services.

### 1.3 The decisions of 2026-12-01

- **Documentation follows the next promotion (DEC-079).** #162 is the records of DEC-088 to
  DEC-091 and of the promotion #161. It goes to `production` with the next promotion. DEC-086
  stays a specific exception, not the default.
- **The résumés do not block other work.** Randi supplies both PDFs when they are ready. The
  Jenkins case study and the other approved improvements go ahead without them (item 12).
- **The Jenkins case study's final review.** Randi asked for the complete revision 2 text and
  diagram. Publication approval stays pending until he approves them (item 10, DEC-091).

### 1.4 The decisions of 2026-12-21

- **A promotion's record waits on `staging` (DEC-079).** From #177 to #208, fourteen
  promotions in a row each took the record of the one before it to `production`, and each was
  then recorded in turn, so the run could not end by itself. Asked what should happen to the
  record of #208, Randi chose to keep it on `staging`: it is merged there once its checks pass,
  and goes to `production` with the next real change, never in a promotion of its own. DEC-086
  stays a specific exception, not the default.
- **The Jenkins case study is approved (DEC-093).** Shown the finished page, Randi approved its
  text and diagram, and its publication on `staging` (item 10). He reviewed it again on the
  staging Preview, and the promotion #212 took it live the same day.

### 1.5 The decisions of 2026-12-22

- **The two résumés are ready (DEC-094).** Randi revised both PDFs from his own Word file and
  confirmed the exact files for the site (item 12). Beyond DEC-090, the skills sections name
  only the services DEC-090 allows there, and the AI-assisted project stays off both résumés,
  as it stays a Draft on the site. He will also use both PDFs for his applications. He reviewed
  them on the staging Preview, and the promotion #216 took them live on 2026-12-23.

---

## 2. The backlog, in priority order

| # | Item | Decision | Needs from Randi |
|---|---|---|---|
| 1 | Employment records when the current role ends | 2, A | **Done**, live since #144 |
| 14 | Résumé label and description from the published records | F | **Done**, live since #144 |
| 15 | Correct the Jenkins troubleshooting claim | DEC-087 | **Done** in #160, live since #161 (DEC-089) |
| 2 | Publish five project overviews | 1 | **Done** in #135, live since #144 |
| 3 | Staging Preview review checklist | 9 | **Done** in #141 |
| 4 | Post-deployment smoke check | 5 | **Done** in #142, live since #144, drill passed |
| 5 | Card headline weight | 6, B | **Done**, live since #144 |
| 6 | Card word spacing check | 7 | **Done:** deferred (section 4) |
| 7 | Randi W01 in the README and documentation | 12, C | **Done** in #140 |
| 8 | Naming migration proposal | 12 | **Done:** decided 2026-11-30. Randi W01 stays the identity, and nothing is renamed until further notice (DEC-083) |
| 9 | Home page mobile performance investigation | 10 | **Done:** closed 2026-11-30 with no page change. The remaining swing is PageSpeed's own late first paint (DEC-082) |
| 10 | Jenkins CI/CD case study | 3 | **Done**, live since #212, 2026-12-21 (DEC-093) |
| 11 | Case-study diagrams | 4 | **Done** for all three case studies: two live since #153, the Jenkins one since #212 |
| 12 | Two résumé variants and a contextual Résumé menu | 2, D | **Done**, live since #216, 2026-12-23 (DEC-094) |
| 13 | The next promotion | 8, 9 | **Done:** #144, 2026-11-28 |

**Why this order:**

- **Item 1 comes first.** Once the current role ends, the live site states something untrue.
- **Item 14 ranks with it.** It was added on 2026-11-27, and it also corrects something untrue on
  the live site.
- **Item 15 ranks with them.** It was added on 2026-11-30, and it corrected a claim on the live
  site. Such a correction is promoted on its own (DEC-089).
- **Items 2 to 6 come next.** They are decided and need little or nothing more from Randi.
- **Items 7 to 9 follow.** Each is small, but it waits on a question or produces a proposal.
- **Items 10 to 12 come last.** They depend on facts, images, or files that only Randi can
  supply or approve.

---

## 3. The items

### Item 1 — Employment records when the current role ends

- **Scope (DEC-072).**
  - The AI Delivery Engineer record in `src/content/experience.ts` ends on 27 November 2026, with
    `isCurrent: false`.
  - Every present-tense statement about that role moves to completed experience. That includes the
    profile (`src/content/profile.ts`), the Infrastructure page (`src/content/discipline-pages.ts`,
    where DEC-069 now puts all of that role's work in the past tense), the career chapters
    (`src/content/career.ts`), and anything else a search for present-tense claims finds.
  - "Current role" becomes "Most recent role" where it appears.
  - The headline stays "Software Engineer · Backend & Infrastructure".
- **Never added.** An unemployment status, an availability statement, or a new employment claim.
- **Timing.** The change goes to `staging` first. It reaches the live site only through a promotion
  Randi approves.
- **Depends on.** Nothing more: Randi answered on 2026-11-27.
- **Done when.**
  - No page, card, or metadata states a current role that has ended.
  - The record shows its end month.
  - The full history and career progression are unchanged.
  - Release validation passes.
- **Verification.**
  - The full gate.
  - Release validation.
  - A search of the built pages for present-tense role claims.
  - Randi's content approval, release checklist step 3, before the promotion.
- **Note.** The résumé PDF stays as it is until item 12 replaces it, by Randi's decision.
- **Needs from Randi.** Content approval, before the promotion.

### Item 2 — Publish five project overviews

- **Scope.**
  - Five records in `src/content/project-overviews.ts` become Published. The sixth stays Draft,
    with Randi's reason recorded beside it.
  - The tests that hold every overview at Draft change to hold the sixth only. They are
    `tests/content/overviews-and-resumes.test.ts` and the page tests that refer to OPEN-011.
  - Published overviews appear on the projects index, on the mode page for each of their
    disciplines, and among the Overall page's selected work, and they count in its explore
    section.
- **Before publishing.** Each summary, contribution, and technology is checked against three
  things:
  - DEC-060: general titles, and no internal application names.
  - DEC-064: tools may be named, but not how the employer's systems are wired, and the service
    names stay out.
  - The release scan for names that must not appear.
- **Done when.**
  - The five appear wherever DEC-060 places them.
  - The sixth appears in no page's HTML, DOM text, or client JavaScript.
  - Release validation passes.
- **Verification.**
  - The full gate.
  - Release validation.
  - A search of the build output for the sixth overview's title and summary, done as it was for
    Draft content at the V3 release.
  - Randi's content approval at the promotion.
- **Needs from Randi.** Nothing more. Approved on 2026-11-26.

### Item 3 — Staging Preview review checklist

- **Scope.** A concise checklist for Randi's review of the staging Preview before he approves a
  promotion. It covers:
  - the pages the release affects;
  - the interactions: the mode switch and its animation, the Résumé menu, the projects filter, and
    the pinned career sequence;
  - responsive widths: 320, 390, and 768 px, and desktop;
  - visual regressions against production;
  - the link previews, when cards change.

  It lives in `docs/release-checklist.md` and is referenced from `git-workflow.md` section 11.
  Each promotion pull request names the pages its release touches.
- **Keeps.** The Preview review stays mandatory. Production verification stays a separate step
  (release checklist step 9).
- **Done when.** The checklist exists, and the next promotion pull request uses it.
- **Verification.** The full gate.
- **Needs from Randi.** A review of the checklist.

### Item 4 — Post-deployment smoke check

- **Scope.** A script that checks the live site over HTTP. It reads what to expect from the content
  records rather than hardcoding it. It checks that:
  - the site answers at `SITE_URL`;
  - the canonical URL, `og:url`, every sitemap entry, and `robots.txt` all name that host;
  - the home page shows Randi's name and positioning;
  - every Published route answers 200, and the sitemap lists exactly those routes;
  - `/resume.pdf` answers with a PDF;
  - an unknown route answers 404;
  - no Draft title appears.
- **Where it runs.**
  - At release checklist step 9.
  - In a workflow after each Production deployment, and once a day. On failure, the workflow opens
    an issue the way `security-audit.yml` does, because a failed scheduled run on its own only
    sends an email.
- **Why.** The 2026-11-17 entry in `docs/release-audit.md`: nothing in the gate tests the site's
  own address. That is why production could declare a canonical URL that pointed first at a 404
  and then at someone else's site.
- **Depends on.** Nothing. Item 2 changes what the check expects, and it reads that from the
  content.
- **Done when.**
  - It passes against production.
  - It fails, and each failure is observed, in three cases:
    - a canonical host that differs from `SITE_URL`;
    - a Published route that 404s;
    - a Draft title in a page.
- **Verification.** The break tests above, and one drill of the issue path, as the security-audit
  workflow had.
- **Needs from Randi.** A review. This would be the second workflow with write access, to issues
  only. `github-configuration.md` section 4 records the first.

### Item 5 — Card headline weight

- **Finding (#123).** No card headline renders bold. `next/og` (`@vercel/og` 1.0.1 in Next.js
  16.4.6) bundles only Geist Regular and registers it as weight 700 as well, so `fontWeight: 700`
  draws the regular face.
- **Scope.** A real Geist Bold goes to the renderer through `ImageResponse`'s `fonts` option. It is
  shared by the five card routes: `src/app/opengraph-image.tsx`, the Backend and Infrastructure
  routes, `/projects`, and `/projects/[slug]`. Geist stays the family. The renderer reads TTF,
  OTF, or WOFF, but not WOFF2, so the site's own `next/font` files cannot be reused.
- **Depends on.** A Geist Bold font file from the official Geist release, under the SIL Open Font
  License, committed with that license.
- **Done when.**
  - The headlines render bold on every card.
  - Nothing else on the cards changes.
  - The cards stay 1200×630.
- **Verification.**
  - Every card is rendered before and after the change, and the two are compared.
  - The full gate.
  - A release-audit entry recording the finding, its cause, the fix, and its verification.
- **Needs from Randi.** Nothing more. On 2026-11-27 he approved downloading Geist Regular, Geist
  Bold, and the licence from the official Geist release, with their authenticity, weights, licence,
  and compatibility checked. Both weights are needed, because giving the renderer any font
  replaces its built-in one.

### Item 6 — Card word spacing check

- **Finding (#123).** The renderer positions each word by its unkerned width but draws it with
  kerning. The gap after a word therefore grows by that word's own kerning: about 5 to 6 px after
  "Software".
- **Scope.** Check whether a newer compatible renderer fixes it, meaning the `@vercel/og` in a
  later Next.js 16 release. No new dependency, no risky framework upgrade, and no workaround.
- **Done when.**
  - If a routine compatible update fixes it, the fix goes in with that update.
  - Otherwise, the release audit records the limitation as deferred.
- **Verification.** The same before-and-after card renders as item 5.
- **Outcome, 2026-11-27: deferred.** No routine update fixes it.
  - Next.js 16.4.6, the newest 16.x release, bundles Satori 0.29.0.
  - Satori 0.46.0 added a `fontKerning` property that might even out the gaps; that is untested.
  - The fix would need a new dependency and moving the cards off `next/og`, which DEC-078 rules
    out.

  The release audit records the limitation and when to look again.
- **Needs from Randi.** Nothing.

### Item 7 — Randi W01 in the README and documentation

- **Scope.** The README introduces the project as Randi W01: designation W01, a personal
  engineering portfolio, with the design identity Cinematic Blue Editorial. Future release-audit
  entries and documents use the name.
- **Keeps.**
  - The website keeps Randi's full name as its primary identity.
  - V1, V1.1, V2, and V3 keep their names.
  - Release versioning continues as it is.
- **Not renamed.** The repository, the Vercel project, the domain, and the package name. Item 8
  deals with those.
- **Done when.** The README states the identity, and the README status-accuracy test still passes.
- **Verification.** The full gate.
- **Answered 2026-11-27 (DEC-071).** The README opens with the heading "Randi W01" and the tagline
  "An evolving engineering identity." It may name Regulus AL01 as another project in Randi's
  collection, independent of this one. The tagline may also appear in project documentation and in
  the portfolio's own case study, but not in the website's hero.
- **Needs from Randi.** Nothing more.

### Item 8 — Naming migration proposal

- **Scope.** An assessment, with no change made. For each of the repository, the Vercel project,
  the domain, and the package name, it sets out what a rename would break and how to do it safely.
- **Why it needs care.** The 2026-11-17 entry is the precedent. Renaming the Vercel project
  released its automatic `*.vercel.app` alias, and that alias later served someone else's site
  while this site still declared it canonical. Before any Vercel rename, it has to be established
  whether `randi-fajar-wicaksono.vercel.app` is tied to the project's name.
- **Done when.** The proposal lists, for each rename, the effects, the steps, the verification, and
  the way back.
- **Needs from Randi.** Approval of the proposal before anything is renamed.
- **Decision, 2026-11-30 (DEC-083).**
  - Randi W01 stays the project's official identity.
  - The GitHub repository, the Vercel project, the production domain, and the package keep their
    names.
  - The technical naming migration and the custom domain are deferred until further notice: no
    immediate benefit justifies the deployment and integration risk.
  - The proposal stays in `docs/plans/` for when the question returns.

### Item 9 — Home page mobile performance investigation

- **Finding (2026-11-22).** On mobile, `/` has a Speed Index of 4.4 s, against 0.9 s on the other
  pages measured. Its Performance score is 97.
- **Scope.**
  - Several Lighthouse runs per page, on mobile, against production, for Overall, Backend, and
    Infrastructure, compared by their medians.
  - Then an assessment of what accounts for the figure: the hero entrance animation, the
    photograph reveal, font rendering, image loading, or something else.
- **Keeps.** The cinematic experience. Nothing meaningful is removed to chase a score.
- **Done when.** The findings are presented, with their measurements and the proposed
  optimizations.
- **Needs from Randi.** Approval of any significant change.
- **Outcome, 2026-11-28.**
  - **The measurements.** PageSpeed measured the home page's mobile Speed Index at 4.7, 1.4, and
    1.4 s in three runs, and Backend and Infrastructure at 0.9 s in every run.
  - **The cause.** The variance came from the photograph's 1.6 s fade. The photograph is the
    largest element on a phone's first screen, and the fade left it incomplete after the page
    painted.
  - **The change.** Randi approved the findings' recommendation: the photograph rises without
    fading, as the hero's text already does (DEC-081). It keeps its 30-pixel rise.
  - **The local result.** On a throttled phone profile, the home page's Speed Index fell by about
    300 ms against the same build with the fade restored. The medians of six runs each were
    about 2,270 and 2,580 ms.
- **After the promotion, 2026-11-30 (#153).**
  - **The measurements.** Three PageSpeed runs per page are in the release audit's entry for
    that promotion. The home page's mobile Speed Index was 4.2, 2.4, and 1.1 s, and its LCP 2.0 s
    in every run, now on the photograph. Backend and Infrastructure stayed at 0.9 s.
  - **First reading, corrected the same day.** They were first read as showing that the change
    did not steady the home page.
- **Outcome of the investigation, 2026-11-30.** The release audit's entry "2026-11-30 — backlog
  item 9 closed" has the measurements.
  - **The swing is PageSpeed's own.** In about a third of its runs, on every kind of page, its
    browser paints nothing for 0.8–1.7 s after the page has loaded. Those runs score 2.2–4.2 s;
    every other run scores 0.9–1.1 s.
  - **The change worked.** Without that delay the home page measures 0.9–1.1 s, as the other
    pages do, against 1.4 s before.
  - **The 2.0 s LCP is the photograph, now counted.** Chrome skips an image whose first paint is
    fully transparent, which could happen to the photograph while it faded in.
  - **Decision (DEC-082).** No page change. PageSpeed's mobile figures are read as the median of
    at least five runs, and a run whose first paint comes after the page has loaded is noise.

### Item 10 — Jenkins CI/CD case study

- **Scope, in three steps.**
  1. **A content proposal.** The case study's sections, as decision 3 lists them, filled in only
     with what is already confirmed: the résumé line behind the overview, and its technologies.
     Every missing fact becomes a question for Randi. The proposal stays outside this repository
     until he has answered it, because a Draft file in a public repository is still public.
  2. **The case-study record**, Draft until he approves its text.
  3. **Publication**, as the first Infrastructure case study.
- **Rules.**
  - DEC-064: tools are named, the wiring is not.
  - No hostnames, topology, or credentials.
  - Personal and team responsibilities stay separate (FAC-PROJECT-003).
  - `deliveryStatus` describes reality.
- **Depends on.**
  - Randi's answers.
  - Item 11, for its diagrams.
  - A decision on whether the Jenkins overview (item 2) stays once the case study exists.
- **Done when.**
  - Every statement traces to Randi.
  - Release validation passes.
  - He approves the text.
- **Needs from Randi.** Answers to the proposal's questions, and content approval.
- **Decision, 2026-11-30 (DEC-085).** Randi is preparing his answers to the 22 questions
  separately. The case study and its diagram stay Draft until he has confirmed the technical
  details and approved the final content. Until he has answered, the proposal stays outside this
  repository.
- **Answers, 2026-11-30.** Randi answered the 22 questions and the follow-up questions the same
  day. The final proposal and its diagram are written, still outside this repository. The case
  study replaces the Jenkins overview on Overall, Infrastructure, and Projects, with no duplicate
  entry.
- **Decision, 2026-11-30 (DEC-091).** Three approvals, in order: the final text and diagram, then
  publication, then the production promotion after his Staging Preview review. The case study
  stays Draft until all three are given.
- **Final review, 2026-12-01.** The complete revision 2 text and its diagram went to Randi,
  outside this repository. He reviews the technical claims, his individual contributions,
  confidentiality, the narrative, and the visual presentation. Publication approval stays pending
  until he approves them.
- **Outcome, 2026-12-21 (DEC-093).**
  - **The approvals.** Shown the finished page, Randi approved the final text and diagram, and the
    case study's publication on `staging`. After his Staging Preview review he approved the
    promotion, and #212 took it live the same day.
  - **What changed.** The case study is Published, third in the project order, and its overview is
    archived with the record kept. Overall, Infrastructure, and Projects each list the project
    once, linked to its page.
  - **What holds it.** Content validation refuses a Published case study and a Published overview
    with the same title. Tests refuse the shapes a leaked detail takes, such as an address, a host
    name, or an account number. The live smoke check now allows a title that a Published record
    carries, because the archived overview shares its title with the case study.

### Item 11 — Case-study diagrams

- **Scope.**
  - Original, minimalist diagrams, where they support a case study, drawn with the design
    system's tokens.
  - Each comes with alt text and a text explanation.
  - The content model already lists the `architecture-diagram` and `workflow-diagram` media types.
    The case-study page has no place for a diagram yet: that is the schema field deferred as Q9.
- **Depends on.** Item 10, for the Jenkins diagrams. Either existing case study can also have one
  where a diagram genuinely helps.
- **Done when.** Randi has approved each diagram before it is published.
- **Needs from Randi.** Approval of each proposal.
- **Outcome, 2026-11-28.**
  - **The approvals.** Randi approved two proposals: the jury workflow across two applications,
    and how content becomes a page on the portfolio itself.
  - **Where they live.** Each case study's record has a `diagram` field: the field Q9 deferred,
    answered here under PRD §51. It holds the diagram's words, and the page draws them in the
    design system, from 1024 px in the approved shape and below that in one column. There is no
    image file, so the media types above stay unused.
  - **What they say.** Every label restates the case study's own Architecture and Workflow text,
    and validation requires that text beside a diagram.
  - **The Jenkins diagram.** Approved with its case study on 2026-12-21 (DEC-093). It is a third
    shape, before and after: two panels that line up, so what the change brought sits level with
    what it replaced.

### Item 12 — Two résumé variants and a contextual Résumé menu

- **Scope (DEC-073).** This starts once both approved PDFs have arrived:
  - `/resume/backend.pdf` and `/resume/infrastructure.pdf` (V3 plan, section 3.1), with one record
    and one canonical file per variant;
  - a Résumé selector that recommends the variant for the current mode, and keeps both reachable;
  - `/resume.pdf`, which keeps serving the backend résumé for backward compatibility, without a
    second copy of the file.
- **Until then.** The current résumé stays, and no placeholder is published.
- **Depends on.**
  - The PDFs.
  - Item 1, since both résumés share its chronology.
  - A personal-data check of each PDF before it is committed, since anything under `public/` is
    served the moment it is committed. FAC-RESUME-004, which allows exactly one active Published
    résumé, has to allow one per variant.
- **Done when.**
  - Both PDFs can be downloaded.
  - The menu follows the mode.
  - `/resume.pdf` resolves.
  - Release validation enforces one active résumé per variant.
- **Needs from Randi.** The two approved PDFs. `/resume.pdf` serves the backend one (answered
  2026-11-27).
- **Decision, 2026-11-30 (DEC-084).** The scope no longer waits for both PDFs.
  - The approved backend résumé replaces `/resume.pdf` as soon as it is ready.
  - The infrastructure résumé follows when it is approved.
  - The Résumé menu keeps deriving its entries from the published records (DEC-074).
  - Each PDF still has its personal-data check before it is committed.
- **Decision, 2026-11-30 (DEC-090).** What both PDFs contain:
  - the approved public project titles, corrected grammar and spelling, and "Zettabyte Pte Ltd"
    throughout;
  - accurate employment dates, with the AI Delivery Engineer role ended on 27 November 2026;
  - contributions worded as on the portfolio, including "investigated and helped resolve"
    (DEC-087);
  - AWS service names and Nginx in the skills and technology sections where they reflect his
    experience, while project descriptions follow the portfolio's confidentiality rules.

  Randi supplies both PDFs. Claude generates, modifies, or publishes none without his approval.
- **Decision, 2026-12-01.** Randi provides both PDFs when they are ready. Neither blocks the
  Jenkins case study or any other approved improvement.
- **Done, 2026-12-22 (DEC-094), in #215, and live since #216, 2026-12-23.** Both PDFs, approved
  by Randi, are at `/resume/backend.pdf` and `/resume/infrastructure.pdf`, and `/resume.pdf`
  redirects permanently to the backend one, so there is one copy of each file. The Résumé menu
  and the footer list both, and on a mode's page the menu marks that mode's résumé and focuses it
  when it opens. Release validation requires exactly one active Published résumé of each variant,
  and the live smoke check fetches both and follows the redirect. After his Staging Preview
  review, the promotion #216 took them live on 2026-12-23.

### Item 13 — The next promotion

- **Scope.** `staging` to `production`, carrying #133 and whichever approved items have merged by
  then. Item 1 corrects the live site, so the promotion after it merges should not wait for the
  rest.
- **Gates.**
  - `staging` is in sync with `production`.
  - Randi reviews the Staging Preview, using item 3's checklist.
  - `release:check` passes on the exact tree.
  - Randi gives explicit approval.
  - Production is verified afterwards, including the smoke check from item 4.

### Item 14 — Résumé label and description from the published records

- **Finding (2026-11-26).** The Overall page's "Explore further" section labels the Résumé link
  "Résumés" and describes it as "Backend and infrastructure versions." The text has been hardcoded
  since #107, the day before D6 settled on one résumé. So the live site describes an infrastructure
  résumé that does not exist.
- **Scope (DEC-074).** The label and the description come from the published résumé records, not
  from the copy.
  - With only the backend résumé, they read "Résumé" and "Backend engineering résumé."
  - Once both variants are published, they say so by themselves, with no copy change.
- **Depends on.** Nothing.
- **Done when.**
  - The page states only what is published.
  - A test covers both the one-résumé state and the two-résumé state.
- **Verification.** The full gate.
- **Needs from Randi.** Nothing more. Approved on 2026-11-27.

### Item 15 — Correct the Jenkins troubleshooting claim

- **Finding (2026-11-30).** The experience record and the Infrastructure page said Randi
  "resolved" the Jenkins agent's WebSocket, reverse-proxy, file-permission, and PATH issues. He
  took part in these fixes rather than owning each one.
- **Scope (DEC-087).** One sentence, in his wording: "Investigated and helped resolve WebSocket
  connectivity, reverse-proxy configuration, file-permission, and environment PATH issues." It
  names no proxy technology. A test keeps the two copies identical.
- **Promotion (DEC-089).** On its own, without waiting for the Jenkins case study.
- **Needs from Randi.** Nothing more. He gave the wording and approved the merge.

---

## 4. Done already

- **#133.** Dependabot uses its default labels. It went live with #144, and the next Dependabot
  pull requests carried those labels without a warning.
- **Item 2, #135.** The five project overviews are Published, and the AI-assisted one stays Draft.
  Live since #144.
- **Item 5.** The social-card headlines are drawn in a real Geist Bold, from the official release with its licence. The release audit records the finding, its cause, the fix, and its verification. Live since #144.
- **Item 6.** The card word spacing is deferred: no routine update fixes it, and the release
  audit's "Outstanding after v3" row records why and when to look again.
- **Item 1.** The infrastructure role ends on 27 November 2026, with no role current. It is shown
  as the most recent role, and its wording is in the past tense (DEC-072). Randi approved it with
  the promotion, and it is live since #144.
- **Item 14.** The Overall page's Résumé row takes its wording from the published résumés: "Résumé — Backend engineering résumé." today, and both variants by itself once both are published (DEC-074). Live since #144.
- **Item 7.** The README opens with "Randi W01" and its tagline, and names Regulus AL01 as an independent project in Randi's collection. The decision ledger carries the name in its title, and the package description has it too. The package name is unchanged, and the website still leads with Randi's name (DEC-071).
- **Item 3, #141.** The Staging Preview checklist is in `docs/release-checklist.md`, under
  "Promotions", and `git-workflow.md` section 11 points to it. Randi accepted it when he chose to
  merge #141 on 2026-11-27. #144 was the first promotion to list the pages it touched for it.
- **Item 4, #142.** The smoke check runs as `npm run smoke:live`, and from a workflow after each
  Production deployment and daily. Its first runs followed #144: 29 of 29 checks passed, and the
  drill opened its issue (#147) and the next run closed it.
- **Item 8, #143.** The naming migration proposal is in `docs/plans/`. On 2026-11-30 Randi
  decided that nothing is renamed for now: Randi W01 stays the identity, and the repository, the
  Vercel project, the domain, and the package keep their names until further notice (DEC-083).
- **Item 13, #144.** The promotion of 2026-11-28 took items 1, 2, 3, 4, 5, 7, 8, and 14 live,
  with #133. The release audit records how it was gated and verified.
- **Item 9.** The hero photograph rises without fading, the findings' recommendation (DEC-081).
  A new end-to-end test fails if any part of the hero's entrance fades. Live since #153, it
  lowered the home page's Speed Index from 1.4 s to 0.9–1.1 s in the runs PageSpeed does not
  delay. The remaining swing was traced to PageSpeed's own browser, and the item closed on
  2026-11-30 with no further change (DEC-082).
- **Item 11.** Both case studies have their approved diagram, drawn from words in their records
  under Architecture and Workflow. Live since #153, after Randi's Staging Preview review.
- **#153.** The promotion of 2026-11-30 took items 9 and 11 live, with #152. The release audit
  records how it was gated and verified, and the PageSpeed runs after it.
- **#158.** A documentation-only promotion took the records of #153 and item 9 to `production`
  the same day (DEC-086). The site was checked before and after the merge, and served the same
  pages.
- **Item 15, #160.** The Jenkins troubleshooting line reads "Investigated and helped resolve …"
  in the experience record and on the Infrastructure page (DEC-087). The promotion #161 took it
  live on its own, ahead of the Jenkins case study (DEC-089), with the records of #159.
- **#162.** The records of DEC-088 to DEC-091 and of the promotion #161, merged into `staging` on
  2026-12-01 (UTC+7). They went to `production` with the promotion #172 (DEC-079).
- **#172.** The promotion of 2026-12-08 took #171 live: each control is named by the text it
  shows (DEC-092), and nothing changes on screen. It also took #170's Vitest group, #164's
  confirmed headline and summary, and the records #162, #163 and #165 to `production`. The
  release audit records how it was gated and verified.
- **#177.** A second promotion on 2026-12-08, at Randi's request, took #175, the record of #172,
  and #176's coverage pattern to `production`. Its build was the same as production's, file for
  file, and the site served the same pages after the merge. The release audit records how it was
  gated and verified.
- **#181.** A promotion on 2026-12-09, at Randi's request, took #178, the record of #177, and
  #179's build comparison to `production`. Its build was the same as production's, file for file,
  shown with the comparison it carries, and the site served the same pages after the merge. The
  release audit records how it was gated and verified.
- **#183.** A promotion on 2026-12-09, at Randi's request, took #180 to `production`: Tailwind
  reads class names from `src/` only. With it went #182, the record of #181. The stylesheet lost
  nine rules no element uses, and the pages looked and laid out as before. The release audit
  records how it was gated and verified.
- **#185.** A promotion on 2026-12-09, at Randi's request, took #184, the record of #183, to
  `production`. Its build was the same as production's, file for file, and the site served the
  same pages after the merge. The release audit records how it was gated and verified.
- **#187.** A promotion on 2026-12-09, at Randi's request, took #186, the record of #185, to
  `production`. Its build was the same as production's, file for file, and the site served the
  same pages after the merge. The release audit records how it was gated and verified.
- **#189.** A promotion on 2026-12-10, at Randi's request, took #188, the record of #187, to
  `production`. Its build was the same as production's, file for file, and the site served the
  same pages after the merge. The release audit records how it was gated and verified.
- **#191.** A promotion on 2026-12-10, at Randi's request, took #190, the record of #189, to
  `production`. Its build was the same as production's, file for file, and the site served the
  same pages after the merge. The release audit records how it was gated and verified.
- **#193.** A promotion on 2026-12-11, at Randi's request, took #192, the record of #191, to
  `production`. Its build was the same as production's, file for file, and the site served the
  same pages after the merge. The release audit records how it was gated and verified.
- **#195.** A promotion on 2026-12-13, at Randi's request, took #194, the record of #193, to
  `production`. Its build was the same as production's, file for file, and the site served the
  same pages after the merge. The release audit records how it was gated and verified.
- **#200.** A promotion on 2026-12-18, at Randi's request, took #198, the record of #195, and
  #199, the fix for a `semver` advisory in development-only packages, to `production`. Its
  pages and assets were the same as production's, and the site served the same pages after the
  merge. The release audit records how it was gated and verified.
- **#202.** A promotion on 2026-12-18, at Randi's request, took #201, the record of #200, to
  `production`. Its build was the same as production's, file for file, and the site served the
  same pages after the merge. The release audit records how it was gated and verified.
- **#204.** A promotion on 2026-12-19, at Randi's request, took #203, the record of #202, to
  `production`. Its build was the same as production's, file for file, and the site served the
  same pages after the merge. The release audit records how it was gated and verified.
- **#206.** A promotion on 2026-12-20, which Randi approved after reviewing the staging
  Preview, took #205, the record of #204, to `production`. Its build was the same as
  production's, file for file, and the site served the same pages after the merge. The release
  audit records how it was gated and verified.
- **#208.** A promotion on 2026-12-21, which Randi approved after reviewing the staging
  Preview, took #207, the record of #206, to `production`. Its build was the same as
  production's, file for file, and the site served the same pages after the merge. The release
  audit records how it was gated and verified. Its own record stays on `staging` until the next
  real change (section 1.4).
- **Items 10 and 11.** The Jenkins case study and its diagram are Published, in place of the
  overview (DEC-093). Live since #212, after Randi's Staging Preview review.
- **#212.** The promotion of 2026-12-21 took the Jenkins case study live (items 10 and 11), with
  the testing-library updates of #211 and the record of #208. The release audit records how it was
  gated and verified. Its own record stays on `staging` until the next real change (section 1.4).
- **Item 12.** Both résumés are Published, one file per variant, and `/resume.pdf` redirects
  permanently to the backend one (DEC-094). Live since #216, after Randi's Staging Preview review.
- **#216.** The promotion of 2026-12-23 took both résumés live (item 12), with the accessibility
  scan of every case study (#214) and the record of #212. The release audit records how it was
  gated and verified. Its own record stays on `staging` until the next real change (section 1.4).
- **#226.** The promotion of 2026-12-27 took the V3 refinement live, with the record of #216. The
  refinement is not one of these items: its plan is `2026-12-26-v3-refinement-plan.md`. The
  release audit records how it was gated and verified. Its own record stays on `staging` until the
  next real change (section 1.4).
- **#236.** The promotion of 2027-01-01 took four more details in the Jenkins and jury case
  studies live (DEC-103), with the new count of the years of experience (DEC-104), the updated
  development tools and the record of #226. None of them is one of these items. The release audit
  records how it was gated and verified. Its own record stays on `staging` until the next real
  change (section 1.4).
- **#240.** The promotion of 2027-01-02 took a galaxy behind each mode hero live (DEC-105, DEC-106),
  with an update of `tsx` and the record of #236. None of them is one of these items. The release
  audit records how it was gated and verified, and how fast the live site is with it. Its own record
  stays on `staging` until the next real change (section 1.4).
