# Release Audit Evidence

Record of the P29 release audit: running the full launch gate while content is
still Draft, to confirm the gate works and to find defects before they become
launch-day surprises.

This file is appended to, not overwritten. Each run is dated so the trend is
visible and so P31 has a baseline to compare against.

---

## 2026-08-08 — pre-launch dry run

| | |
|---|---|
| Commit audited | `5995d7e` on `production` |
| Deployment | `https://developer-portfolio-delta-three.vercel.app` |
| Content state | 1 of 2 launch case studies Published; profile, experience, skills, AI practices, and resume all Draft |
| Purpose | Prove the gate refuses to launch, and find what breaks when the gate is actually run |

### Results

| Check | Command | Result |
|---|---|---|
| Structural validation | `validate:content` | pass |
| Release validation | `validate:release` | **fail, 7 blockers — expected and correct** |
| Production dependency audit | `audit:prod` | fail → **resolved**, see findings |
| Link validation | `check:links` | crashed → **resolved**, see findings |
| Unit and component tests | `test:run` | pass, 295 tests |
| End-to-end and accessibility | `test:e2e` | pass, Chromium + Firefox + WebKit |
| Lighthouse | manual | pass on performance and accessibility, see below |
| `release-audit.yml` workflow | `workflow_dispatch` | ran correctly; failed only at release validation, as designed |

`validate:release` failing is the entire point of this exercise. It is the
mechanism that let the site be built against placeholder content for 27 phases
without any of it reaching production (ADR-006). A passing release validation
before P30 would mean the gate was broken.

### Launch blockers reported

All 7 require content that only Randi can author or supply:

1. Fewer than two Published projects
2. Jury Process Management Integration not Published
3. No active Published Resume
4. Professional Profile is Draft
5. No Published Work Experience
6. No Published Technical Skill
7. No Published AI-Assisted Engineering Practice

### Lighthouse

Chrome 32-bit headless against the live deployment, categories at default
weighting.

| Page | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|
| Home `/` | 96 | 100 | 96 → **100** | 66 |
| Projects Index `/projects` | 96 | 100 | 96 → **100** | 66 |
| Project Detail `/projects/personal-developer-portfolio` | 97 | 100 | 96 → **100** | 66 |

Core Web Vitals, all three pages:

| Metric | Home | Projects | Detail | Target (NFAC-PERF-001) |
|---|---|---|---|---|
| First Contentful Paint | 1.2 s | 0.9 s | 0.9 s | — |
| Largest Contentful Paint | 2.2 s | 1.9 s | 2.0 s | ≤ 2.5 s ✅ |
| Cumulative Layout Shift | 0 | 0 | 0 | ≤ 0.1 ✅ |
| Total Blocking Time | 200 ms | 190 ms | 180 ms | — |
| Speed Index | 1.5 s | 2.2 s | 2.2 s | — |

**Performance exceeds the ≥ 90 threshold (NFAC-PERF-002) on every page**, and
this is before the professional photograph lands. R-04 in the implementation
plan anticipated a large hero image putting that at risk, so re-measure after
the photograph is added rather than assuming the headroom survives.

**Accessibility is 100 on every page.** Automated scanning is not a substitute
for the manual keyboard pass in `release-checklist.md` step 7.

**SEO 66 is deliberate and expected.** The only failing audit is
`is-crawlable: Page is blocked from indexing` — the site carries
`noindex, nofollow, nocache` until launch, because a half-built portfolio being
indexed is worse than not being indexed at all. This score is meaningless until
`isPubliclyLaunchReady()` returns true, and must be re-measured at P31.

Best Practices was 96 on every page from a single missing favicon; see findings.

### Findings and resolutions

**1. Three high-severity advisories — resolved (PR #16)**

`audit:prod` exited 1. `next@16.2.12` reached vulnerable `postcss` (XSS via
unescaped `</style>`, GHSA-qx2v-qp2m-jg93) and `sharp` (libvips
CVE-2026-33327, CVE-2026-33328, CVE-2026-35590, CVE-2026-35591). Both
transitive. Upgraded to `next@16.3.0`, a minor bump, preserving exact pinning.
Result: 0 vulnerabilities.

**2. `check:links` referenced a script that did not exist — resolved (PR #17)**

`npm run check:links` crashed with `ERR_MODULE_NOT_FOUND`.
`scripts/check-links.ts` was declared in `package.json` and wired into
`release:check`, but had never been written. The launch gate therefore contained
a step that could not pass, and `release-checklist.md` step 5 instructed a
reader to run a command that always crashed.

It hid because `check:links` is not part of `npm run check` — only of
`release:check`, which nothing had run end to end until this audit.

**3. `/favicon.ico` returned 404 on every route — resolved (PR #18)**

Found by Lighthouse, not by any existing test. It logged a browser console
error on all three page types and cost four points of Best Practices. Fixed
with a generated `src/app/icon.tsx`.

Worth recording: the Playwright console-error assertions added alongside the
fix do **not** catch this defect. Headless Chromium under automation never
requests `/favicon.ico`, so there is nothing for them to observe. Only Lighthouse
saw it. This is a standing argument for keeping Lighthouse in the release gate
rather than assuming the e2e suite covers the same ground.

**4. `release-audit.yml` had never been dispatched — resolved (this change)**

The workflow was written in P27 and never run. The first dispatch behaved
correctly, but revealed two gaps: it never invoked `check:links`, and its
summary claimed Lighthouse could not be automated because Vercel was not
connected, which stopped being true at P28.

### Pattern across findings 2, 3, and 4

Each was a check that existed on paper and had never been executed in the
configuration that mattered. This is the same shape as two earlier defects in
this project: a build that passed locally and failed in CI on line endings, and
two branches that each passed alone and broke CI on merge.

The lesson is consistent — **a gate that has never run is not a gate**, and the
only way to find out is to run it before you need it to work.

### Deferred, with reasons

| Item | Why not now |
|---|---|
| Automating Lighthouse in CI | Needs a third-party action to drive Chrome. `github-configuration.md` section 5 prefers pinned first-party actions, so this is a deliberate decision, not a side effect of an audit fix |
| Production smoke checks in the workflow | Belongs with P31, where the checklist defines what "verified" means |
| `Protect production` ruleset | Returns 403 on GitHub Free for a private repository. Tracked in `github-configuration.md` section 9 |

### Next

P30 content finalization. Every remaining blocker is content. Two of them —
the professional photograph and `public/resume.pdf` — now surface in
`check:links` as `pending`, so they are visible from the gate rather than only
from release validation.

Re-run this audit at P31 against the launched site, when SEO becomes meaningful
and the photograph makes performance worth re-measuring.

---

## 2026-08-09 — P31 production verification, post-launch

| | |
|---|---|
| Commit audited | `847deda` on `production` |
| Deployment | `https://developer-portfolio-delta-three.vercel.app` |
| Content state | **Launch complete.** Profile, three Work Experience records, both case studies, twelve skills, four AI practices, and the active Resume all Published |
| Purpose | Verify the launched site rather than infer it from a green deployment (NFAC-CICD-004) |

### The gate that had never passed

```text
npm run release:check → exit 0
```

`release:check` failed for the entire build, and that failing was the mechanism
that made developing against placeholder content acceptable (ADR-006). This is
the first time every stage has passed end to end.

| Stage | Result |
|---|---|
| `format:check`, `lint`, `typecheck` | pass |
| `validate:content` | pass |
| `test:run` | pass, 397 tests |
| `build` | pass, both project routes emitted |
| `validate:release` | **pass — first time** |
| `check:links` | pass, no broken link |
| `test:e2e` | pass, 149 tests on three engines |
| `audit:prod` | pass, 0 vulnerabilities |

### Indexing reversed itself, as designed

`isPubliclyLaunchReady()` is derived from content — a Published profile and at
least two Published projects (DEC-030). Publishing the second case study
flipped it with no configuration change, which is what the design was for:
nobody had to remember to enable indexing at launch, and nobody could enable it
early by hand.

Verified live:

| | Before launch | After |
|---|---|---|
| `robots` meta | `noindex, nofollow, nocache` | `index, follow` |
| `robots.txt` | `Disallow: /` | `Allow: /` plus a `Sitemap:` line |
| Sitemap entries | 3 | 4 — both case studies present |

### Lighthouse, launched site

| Page | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|
| Home | 97 | 100 | 100 | **100** |
| Projects Index | 98 | 100 | 100 | **100** |
| Project Detail (professional) | 97 | 100 | 100 | **100** |

Core Web Vitals, Home: LCP **1.6 s**, CLS **0.005**, TBT **180 ms** — inside
NFAC-PERF-001. No failing SEO audit.

**A prediction that did not hold.** Implementation plan risk R-04 anticipated
that a large hero photograph would threaten the ≥ 90 Lighthouse requirement,
and a reading taken immediately after the photograph deployed showed
performance 92 and LCP 2.5 s, exactly at the threshold. That was recorded as
having no headroom left.

Re-measured on a warm deployment the same page scores 97 with LCP 1.6 s. The
earlier figure was a cold-deployment artefact, not a content cost. The useful
correction is about method rather than about the photograph: **a single
measurement taken immediately after a deploy is not a baseline**, and treating
one as such produced a risk assessment that was wrong in the pessimistic
direction.

### Production smoke checks (TD 24.5)

| Check | Result |
|---|---|
| `/`, `/projects`, both case studies, `/resume.pdf` | all 200 |
| `/resume.pdf` content type | `application/pdf` |
| Open Graph title, url, image, type | present; image 200 `image/png` |
| GitHub profile link | 200 |
| LinkedIn profile link | 999 — anti-bot challenge, **requires manual confirmation** |
| Unknown route | 404, and no word suggesting hidden content exists (DEC-047) |
| Security headers | `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` all present |
| Draft markers in rendered HTML | 0 |

### Still outstanding after launch

| Item | Owner | Note |
|---|---|---|
| Manual confirmation of the LinkedIn and email actions | Randi | No automated request can settle either; release-checklist step 5 |
| Repository visibility switch to Public | Randi | The repository is **still private**. The live site is public; its source is not |
| `Protect production` ruleset, secret scanning, push protection, code scanning | Randi | All 403 on GitHub Free while private. They unlock the moment visibility changes, and `github-configuration.md` section 9 requires enabling them **first**, before the URL is sent anywhere |
| P32 rollback drill | Randi | Vercel rollback is interface-only |
| P33 Docker portability | Post-launch | Cannot be verified in the current environment; Docker is not installed |

The gap worth naming: the site is launched and indexable while the repository
that produces it has no enforced branch protection. Nothing prevents a direct
push to `production` today. That has been true for the whole build and was
acceptable while the site was invisible; it is less acceptable now.

---

## 2026-08-10 — Public visibility gate and an accepted risk

| | |
|---|---|
| Repository | Public as of this date |
| Trigger | `github-configuration.md` section 9 |

### An exposure found at the gate, and the decision taken

Plan risk R-05 recorded that an amended commit left an unreachable object
server-side, and said to re-confirm it at the public-visibility gate. Confirmed
there: `ff7e735cce0eab952d3c679256936ae8f26646a6` is served by GitHub and
contains the pre-sanitisation development plan.

The exposure is three internal identifiers belonging to Randi's employer — a
project code, a system name, and a feature code — in two lines of one planning
document. Everything else in that commit is byte-identical to public history:
the diff against the current root is `1 file changed, 2 insertions, 2
deletions`. No credential, customer data, source code, or architecture detail
is involved.

The repository was briefly returned to private while this was assessed, which
closed anonymous access, and then made public again.

**Randi accepted the residual risk rather than requesting garbage collection.**
The decision is recorded here with its evidence so it reads as a judgement
rather than an oversight.

Evidence supporting the decision:

| Question | Answer |
|---|---|
| Reachable from any branch or tag? | No — unreferenced |
| Carried by a network `git clone`? | **No** — verified by cloning and checking |
| Present in the commit list, history, or code search? | No |
| Forks | 0 |
| Repository views during the public window | 0 |
| Discoverable without the exact 40-character SHA? | No |
| Was the SHA ever published? | **No.** The commit was authored and amended while the repository was private, so it never entered GitHub's public event firehose |

The counter-argument, recorded because it was real: the identifiers belong to
an employer rather than to Randi, and the fix — one support request, with the
site unaffected throughout — was close to free. The recommendation at the time
was to request garbage collection. Randi weighed it and chose otherwise.

### A rule this creates

The reason that object is undiscoverable is that it was orphaned **while the
repository was private**. GitHub does not publish events for private
repositories, so the pre-amend SHA was never emitted anywhere.

That protection no longer applies. From now on, **amending or force-pushing a
pushed commit publishes the pre-rewrite SHA permanently**, to event archives
outside this repository's control. Fix forward with a new commit instead. This
is not a style preference; it is the only reason the current exposure is
containable.

### Section 9 checklist, applied

| Item | State |
|---|---|
| `Protect production` ruleset | **Active.** Deletion, force-push, and non-linear history blocked; pull request required with conversation resolution; squash-only merges; `quality` and `e2e` required; branch must be up to date |
| Bypass actors | **None** — the ruleset applies to the owner as well |
| Secret scanning | Enabled |
| Push protection | Enabled |
| Dependabot alerts and security updates | Enabled |
| Code scanning | CodeQL default setup configured |
| Repository topics | 11 set |
| Non-provider secret patterns, validity checks | **Not enabled** — Advanced Security extras requiring a paid plan. Recorded as unavailable rather than as done |

Verified against `GET /repos/.../rules/branches/production`, which returns the
rules GitHub will actually evaluate, rather than trusting that creating the
ruleset was enough.

The prohibition on direct pushes to `production` has been policy since the
first governance commit. As of today it is enforcement.

---

## 2026-08-10 — P32 rollback drill and post-launch closure

### Hosting rollback: verified

Randi promoted the previous deployment in Vercel, confirmed the site served
it, and rolled forward again. Straightforward, with nothing behaving
unexpectedly.

Confirmed independently after the drill: all six public routes return 200,
`index, follow` is intact, the Hero and Work Experience render, the sitemap
holds four entries, and no draft marker appears. The roll-forward restored the
site completely rather than partially, which is the failure mode worth checking
and the reason it was checked rather than assumed.

### Source rollback: not exercised

`docs/release-checklist.md` section 10 defines two paths. Only the hosting one
was run.

That is worth stating plainly rather than recording P32 as complete. TD 25.2 is
explicit: a hosting rollback alone leaves source and production inconsistent.
Vercel would be serving an older build while `production` still contains the
change that caused the problem, so the next merge silently reintroduces it. The
hosting rollback buys time; the source correction is what actually resolves an
incident.

Two things about that path are now different from when the checklist was
written, and both make it *more* important to have rehearsed:

- The `Protect production` ruleset requires a pull request with `quality` and
  `e2e` green. A revert can no longer be pushed directly, so recovery takes at
  least one full CI cycle.
- Amending or force-pushing is no longer available as a shortcut. The
  repository is public, so rewriting a pushed commit would permanently publish
  the pre-rewrite SHA. Reverting forward is the only correct move.

The practical consequence: **the fastest possible source correction is a revert
pull request through CI.** That is a known, bounded cost, but it is not
instant, and discovering it during an incident would be the wrong time.

### Post-launch checklist closed

| Item | State |
|---|---|
| Private vulnerability reporting | **Enabled** — it was still off after the section 9 pass and was caught here |
| Dependabot opening pull requests | Confirmed: five raised, two merged, three closed by the deliberate version ceilings in `dependabot.yml` |
| Repository description and topics | Set; eleven topics |
| LinkedIn and email actions | Confirmed manually by Randi. Neither can be settled automatically — LinkedIn answers any non-browser client with HTTP 999 |

### Standing state

Open pull requests: none. Dependabot, CodeQL, and secret-scanning alerts: zero
each. `validate:release`, `audit:prod`, and `check:links` all pass. CI green on
`production`.

### Outstanding, deliberately

| Item | Status |
|---|---|
| Source rollback rehearsal | Not done. The one gap in P32 |
| P33 Docker portability | Deferred by decision. Vercel does not accept container images, so Docker here would demonstrate portability rather than deliver anything. `architecture.md` already scopes it as a post-launch enhancement and the Handoff lists mandatory Docker as a non-goal |

---

## 2026-08-12 — v1.1 corrective release, closed

| | |
|---|---|
| Commits audited | `68a96d0`, `72854ec`, `61df24b`, `66eae95` on `production` |
| Deployment | `https://developer-portfolio-delta-three.vercel.app` |
| Content state | All launch content Published. No content added or removed in this release |
| Purpose | Close the seven issues in `V1.1_HANDOFF.md`, and record what running them surfaced |

This is the §21 completion report the v1.1 handoff asks for. It is here rather
than in its own file because the four v1 entries above are the record of what
this project found by actually running things, and v1.1 belongs in that
sequence rather than beside it.

### What shipped

| Issue | Outcome | Pull request |
|---|---|---|
| 1 — README accuracy | Corrected before v1.1 formally opened | #41 |
| 2 — Backend-first positioning | Eight locations, not one | #42 |
| 3 — Neutral opportunity wording | `Open to remote opportunities` → `Open to opportunities` | #42 |
| 4 — Shorter About | **No work needed.** See below | — |
| 5 — Homepage hierarchy | Work Experience now precedes Selected Projects | #43 |
| 6 — Project card scanability | Role moved above summary, labelled "My role" | #44 |
| 7 — AI section visual weight | Emphasis background removed, cards denser | #45 |

Suite: 397 tests in 25 files → **408 in 28**. End-to-end unchanged at 149
passed with 1 documented skip, across three engines.

### Issue 4 required no work, and saying so mattered

The handoff lists "About section too long" as an issue. Measured before editing:
the body was already **126 words** against a 100–150 target. The handoff was
describing the earlier, longer summary and had not been updated after it
changed.

Nothing was cut on that basis. The summary did shorten to 110 words, but only
as a consequence of removing the "currently looking for remote…" closer that
Issue 3 required — not to satisfy a length target that was already met.

The handoff's own instruction covers this: it states product intent, the
repository is the technical source of truth, and a conflict is reported rather
than guessed at.

### The positioning lived in eight places, and one of them was not a file

Issue 2 reads as a content edit. It was not. The title was duplicated across
`profile.ts`, `site.ts`, `opengraph-image.tsx`, `media.ts`, the About heading,
`README.md`, `package.json` — and the **GitHub repository description**.

That last one is the instructive case. It is a public, recruiter-visible
surface at the top of the repository page and in search results, and it is a
repository *setting*. A `grep` across the working tree — the check that found
the other seven — could not have found it, because it is not in the tree. It
was caught by reading `github-configuration.md`, which carries the approved
description text, and noticing the live setting still disagreed.

The live setting was updated on 2026-08-12 and the governance document now
matches it.

### Four decisions were being held in place by nothing

The finding that recurred across every issue in this release, stated plainly:
four approved, documented, implemented decisions had **no test**. Each could
have been silently undone by an ordinary refactor with the whole suite green.

| Decision | How it was held | Now |
|---|---|---|
| Homepage section order | Nobody had reordered the JSX | `homepage-order.test.tsx` |
| Project card field order | Presence tests that pass under any sequence | `project-card-order.test.tsx` |
| Social card derives from content | A comment claiming it did | `opengraph-card.test.ts` |
| Corrected-assumption evidence | A conditional branch no fixture triggered | `homepage-sections.test.tsx` |

The social card is the sharpest of the four. Its source comment said it was
generated from configuration *"so it cannot drift out of sync with the name and
positioning shown on the site itself."* Only the name was read; the
professional title and location line were string literals. Because the card
renders to a PNG, no assertion on page text reached them, and the one string a
test *could* have reached — the `alt` export — carried the same stale literal.
It would have gone on advertising the v1 positioning in every link preview
after the site itself had moved on.

The corrected-assumption branch is the quietest. It renders conditionally and
no fixture ever supplied one, so the block had never executed in any test — and
it could have been dropped during the Issue 7 density pass with every check
still passing. It is the least flattering content in the AI section and the
most load-bearing: the difference between claiming AI output is verified and
showing an instance where verification caught something.

Every one of the four new gates was confirmed by breaking what it guards and
observing the failure, not by watching it pass.

### Two approved specifications asserted things that had stopped being true

| Document | What it said | Resolution |
|---|---|---|
| **FAC-PROFILE-001** (P0) | The page must display "Remote-work availability" | Amended to require *availability* without dictating its form. The neutral wording Issue 3 required could not satisfy the criterion as written |
| **PRD 1.2**, **Product Model 1.4/1.5** | Positioning as Backend-Focused Full-Stack Developer, stated as *current* intent | Amended in place |

A P0 acceptance criterion being amended is not routine, and it was raised
explicitly in #42 rather than folded in quietly.

The FAC, UX/UI specification, implementation plan and reference plan still
carry the old positioning. That is deliberate: they are dated records of what
v1 decided, not claims about what is true now.

Six decisions were superseded rather than overwritten, using the ledger's
existing convention, so the original rows keep their text and remain legible:

```text
SUP-002  positioning                SUP-005  homepage section order
SUP-003  target roles               SUP-006  project card order and label
SUP-004  availability wording       SUP-007  AI section visual weight
```

A test named `(FAC-PROFILE-002)` for location and availability was in fact
asserting FAC-PROFILE-001; `-002` is the photograph criterion. Corrected while
amending the requirement it pointed at.

### Issue 7 asked a question, so it got measured

The handoff asked whether the AI section's treatment gave it more weight than
Work Experience or Projects. That is a question, not a premise. Measured at
1280px before any change:

| Section | Height | Share | Background |
|---|---:|---:|---|
| Work Experience | 2079px | 36.1% | muted |
| **AI-Assisted Engineering** | **1206px** | **21.0%** | **muted** |
| Selected Projects | 734px | 12.8% | plain |
| Technical Skills | 656px | 11.4% | plain |

Yes, on two counts: 64% taller than Projects, and one of only two sections
carrying a filled background — so the evidence sections sat on plain background
while the section about *tooling* was promoted alongside employment history.
There is no alternating-band pattern in the page and no recorded rationale for
the two that had one.

After: **1134px, 20.0%, +54% over Projects, plain background.** Verified again
against production after merge. Exactly one section now carries the emphasis
background, and it is Work Experience.

Height parity was not pursued and is explicitly not a goal. Four practices
carrying activity, tool, purpose, human responsibility, verification method and
a corrected assumption is that much content, and reaching 734px would mean
deleting the disclosure the section exists to make. Inlining the three
sub-block headings would have saved a further ~120px, taken from exactly the
content the handoff says to preserve and from its heading semantics. UX 7.8
now records this so it is not relitigated: reduce prominence, not honesty.

### Corrections made during this release

Recorded because the standing rule is to correct plainly rather than quietly.

| Claim | Correction |
|---|---|
| "Five tests will break on the positioning change" | Seven did. Two asserted `/remote/i` and the AI tool names — neither contains the old title, so grep never saw them. Only running the suite found them |
| "`navigation-links.ts` needs the same swap" | Imprecise. Its first entry targets the `/projects` route, not a section anchor, so it is not part of the section order. The swap was still made, for a different reason: the other four entries do mirror the homepage |
| "Nothing asserted the order" (#43) | True of the homepage, not the header. `layout-chrome.test.tsx` already asserted the navigation inventory and caught the change on the first run |
| "Tool disclosure is unguarded" (#45) | It is not. `homepage-sections.test.tsx` already asserted `Claude Code` renders. Only the corrected-assumption branch was uncovered |
| "`check` fails on the merged tree" (#42 verification) | Wrong. A `next start` process left running held a lock on the SWC binary and `npm ci` failed — with its output suppressed. No code problem |

### Standing state

Open pull requests: none. Dependabot, CodeQL, and secret-scanning alerts: zero
each. `npm run check` exit 0 with 408 passing; `npm run test:e2e` exit 0 with
149 passing and 1 documented skip; `audit:prod` exit 0; `check:links` exit 0
with the same two links that always need a human. CI green on `production`.

`validate:release` exits 1 in a plain local shell because `SITE_URL` is unset,
and exits 0 once it is supplied — which is how `release-audit.yml` runs it. An
environment gap, not a content one, but worth writing down so the next person
to see that failure does not go looking for a defect that is not there.

Live verification after each merge covered the rendered document rather than
the source: section order by element id, heading sequence, header link order
including anchors resolving from a Project Detail page, the social card PNG
fetched and viewed, all routes, byte-identical unknown-slug responses, robots
and noindex state, and a sweep confirming **zero** stale positioning strings.

### Outstanding after v1.1

| Item | Status |
|---|---|
| Source rollback rehearsal | **Still not done.** v1.1 merged four pull requests through the normal path and none of them was a `git revert`, so four further opportunities to rehearse it passed unused. Carried forward from P32 and `V2_HANDOFF.md` §9 |
| P33 Docker portability | Deferred by decision, unchanged |
| `remoteAvailability` field name | Now holds "Open to opportunities", so the name is misleading. Renaming touches schema, selectors, components and tests for no reader-visible gain; left to v2 deliberately (SUP-004) |
| Specification drift | The FAC, UX/UI spec, and both plans still describe the v1 positioning as historical record. Intentional, but a reader who opens them cold will need SUP-002 to interpret them |

---

## 2026-08-16 — v2 "Performance Engineering" release, closed

| | |
|---|---|
| Commits audited | `9867be2` … `2ec9d00` on `production` — thirteen squash merges, PRs #47–#59 |
| Deployment | `https://developer-portfolio-delta-three.vercel.app` |
| Content state | All content Published. **No content was added, removed, or reworded in v2** |
| Purpose | Close the v2 UI/UX evolution governed by `V2_HANDOFF.md` and `V2_HANDOFF_PRD.md`, and record what running the gate surfaced |

v2 is a redesign that changed no claims. That is the most important line in this
entry: every employer, date, title, metric and technology on the site is the one
Randi approved in v1, and the two open content questions raised during v2 both came
back "no change". A visual release is exactly where invented detail creeps in to fill
a layout, and none did.

### What shipped

| Phase | Outcome | PR |
|---|---|---|
| — | v2 design analysis, 27 sections, with a measured visual baseline | #47 |
| — | UX/UI specification v2.0, mockups, review gate | #48 |
| 2a | Three surface tokens and a contrast gate — **zero visual change** | #49 |
| 2b | Archivo display face and a nine-step tokenised type scale | #50 |
| 2c | Motion tokens, reduced-motion, three accessibility gaps closed | #51 |
| 2c | Hero points at Experience; "full-stack" dropped from Contact | #52 |
| 3 | The `Section` primitive; hero and header on dark | #53 |
| 4 | Work Experience grouped by employer | #54 |
| 5 | Selected Work as editorial modules; index adapted | #55 |
| 6 | Fast-scan layer on Project Detail | #56 |
| 8 | Page closes on dark; social card palette derived from the tokens | #57 |
| 9 | Responsive widths and 200% zoom gated instead of eyeballed | #58 |
| 7 | Skills and AI Workflow surfaces; SUP-007 finally enforced | #59 |

Suite: **408 tests in 28 files → 436 in 32.** End-to-end **149 → 211** across three
engines, 2 documented skips. Seven new test files, every one added because something
was being held in place by nothing.

### The release gate failed twice, and only one was the repository's fault

`npm run check` and `npm run test:e2e` were green on the merged tree. `npm run
release:check` — those two plus `validate:release`, `check:links` and `audit:prod` —
exited **1**.

**First failure: mine.** `SITE_URL is not set`. Production has it set; the canonical
link, `og:url` and every `sitemap.xml` entry are absolute and correct. I had run the
command without the environment that `release-checklist.md` line 41 documents.
Recorded because the failure text is identical to what a genuinely misconfigured
production would produce, and the difference is only visible if you go and look at
the deployed page instead of reading the error.

**Second failure: real.** `nanoid@3.3.17`, high severity, reached through
`next@16.3.0 → postcss@8.5.23 → nanoid`. Fixed by `npm update nanoid` to **3.3.18**:
postcss declares `^3.3.16`, so the patched version was already inside the permitted
range. Three lines of `package-lock.json`, no Next bump, no `overrides` entry, and
none of the deliberate `dependabot.yml` ceilings touched. `audit:prod` then reported
`found 0 vulnerabilities`.

Worth stating plainly: **`quality` and `e2e` never run `audit:prod`.** All thirteen
v2 pull requests passed CI with that advisory outstanding, because the dependency
audit lives only in `release:check`, which only runs at a release. The vulnerability
was not reachable in a way that mattered for a static portfolio, but the structural
point stands — CI being green for thirteen consecutive merges said nothing at all
about dependency security.

### The performance measurement was wrong the first time

First Lighthouse pass against production: Home **86**, Projects 91, Detail 88 — below
the ≥ 90 of NFAC-PERF-002.

It was taken while `release:check` was building the site and driving three browser
engines on the same machine. The 2026-08-09 entry above records this exact trap in
the opposite direction, where a cold-deployment reading produced a pessimistic risk
assessment that a warm re-measurement disproved. Re-run on an idle machine, three
runs per route:

| Page | Runs | Median | LCP | CLS |
|---|---|---:|---|---|
| Home | 88, 90, 92 | **90** | 2.3–2.4 s | 0 |
| Projects Index | 90, 92, 92 | **92** | 2.0–2.2 s | 0–0.006 |
| Project Detail | 91, 92, 90 | **91** | 2.1–2.3 s | 0 |

Accessibility, Best Practices and SEO: **100 on all three pages.**

NFAC-PERF-001 (P0) passes with room: LCP ≤ 2.4 s against a 2.5 s limit, CLS
effectively zero against 0.1. NFAC-PERF-002 (P1) passes **at the median with no
headroom** — Home's median is exactly 90, and one of its three runs scored 88.

The LCP element is the hero photograph, which the release checklist names as the
first thing to suspect. It transfers at **16 KB**, so payload is not the cost.

v2 added exactly one webfont — Archivo, the display face; Geist was already the body
face in v1.1. The two together transfer **63 KB**, and the stylesheet blocks render
for 150 ms. So the v2-shaped candidate is roughly half of that 63 KB plus whatever
the surface system added to the stylesheet, not the whole of either.

This is not a launch blocker — it is a P1 that passes — but "passes at exactly the
threshold" is worth writing down, because the next change that adds a kilobyte to the
critical path will be the one that breaks it, and it will look like that change's
fault.

### Four documents were describing a product that no longer existed

Not found by a tool. Found by reading the documents the release was supposed to be
closing, which is the only way this class of defect is ever found.

| Document | Said | Was |
|---|---|---|
| `PORTFOLIO_UX_UI_SPEC_v2.0.md` | "Proposed. Awaiting the PRD §78 design review gate" and **"Nothing here is implemented"** | Every rule in it live in production |
| `src/content/media.ts` | "Media Assets — DRAFT … every asset here is Draft, and the referenced files do not exist yet" | Both assets Published; the photograph is production's measured LCP element |
| Decision Ledger, open decisions | Seven items, all "Open Decision" | Four resolved on 2026-08-08 and left unmarked for eight months |
| Decision Ledger, confirmed decisions | Fifty-seven rows | **None** mentioning a surface, a typeface, a type scale, a contrast floor, or motion |

This is v1.1 Issue 1 again — the public `README.md` announcing a site that was "not
yet deployed" long after launch — and it recurred inside a release whose own handoff
opened by cataloguing how stale `V2_HANDOFF.md` had become. The pattern is not
carelessness about documents. It is that **a document's status line is the one part
of it that nothing ever executes.** Prose describing behaviour eventually gets
contradicted by the running site; a header saying "Proposed" is contradicted by
nothing, forever.

All four are corrected in this release, and the seven v2 design decisions are now
DEC-049 through DEC-055 with their approval basis recorded — Randi's merge of the
pull request that implemented each.

**A fifth followed on 2026-08-23**: the README still announced "Version 1 is
deployed" after v2 had shipped. **A sixth surfaced on 2026-08-25** while writing
the gate for the other five — `PORTFOLIO_V2_ANALYSIS.md` still said "No
specification and no implementation code exists yet". That one is the most
instructive of the six: its companion, the v2.0 specification header, was
corrected in this very release, and the sibling document was not checked in the
same pass. Fixing an instance is not the same as fixing the class.

Six instances, all found by reading, none by tooling — so the pattern is now
gated. `tests/docs/status-accuracy.test.ts`
asserts that the README's version claim matches the newest release on record,
and fails rather than passing vacuously if either document is reworded so the
pattern stops matching. It is deliberately narrow: it checks the one fact that
went stale twice rather than trying to police prose, because a gate people learn
to work around is worse than no gate.

### A stated process that was not followed, and should not have been

The v2.0 specification instructed: *"Implementation PRs update citations in the files
they touch."* Seventeen files carrying v0.1 `UX n.n` citations were modified during
v2. **Not one v0.1 citation was replaced.** Seven of the seventeen gained a `UX2`
citation alongside the old one; the other ten gained nothing.

The instruction was not followed, and following it would have made the repository
worse. `globals.css` cites `UX 4.4` precisely in order to record that v0.1
recommended `#64748B`, that the colour measured **4.34:1**, and that it was rejected.
Rewriting that citation to `UX2 2` would delete the reason the token is what it is,
and leave a number with no provenance for someone to later "simplify".

What actually emerged in practice — add the current rule, keep the historical one —
is the correct behaviour, and it happened in seven files without ever being written
down. Some citations point at a governing rule and some are deliberately historical,
and no find-and-replace can tell them apart. So the instruction is now replaced by
the mapping table as the sole resolution mechanism, and the table was completed: it
covered fifteen sections while code cited seven more, meaning a reader following a
citation into v0.1 had no way to learn whether what they found there still applied.

The ten files that gained nothing are not a defect to fix in bulk. They are a reason
the mapping table has to be complete, which it now is.

### A number that was never counted

Both halves of the Layer A rule said the case study made a reader scroll through
"fifteen sections". Counted on the live site: **twelve** `h2` sections on the personal
project, thirteen on the sanitised professional one, the difference being a
conditional screen-reader-only confidentiality heading.

The fifteen came from v0.1 UX 9.5, which does list fifteen ordered items — but three
of them are not deep sections. Technology Stack moved into Layer A during Phase 6,
Confidentiality Note is an `sr-only` heading, and Related Navigation is a `nav`
landmark. The figure was inherited and repeated, never counted.

It mattered here more than a wrong number usually does, because the sentence was
Layer A's own justification. The feature is right; the case made for it overstated
the problem by three sections.

**And then it happened twice more, in the change that corrected it.** The new
specification header said phases 2–9 shipped as "ten pull requests" — it was eleven,
#49 through #59 — and DEC-049 cited "PRs #50–#59" when Phase 2a, which introduced the
surface system, is #49. Both were caught by re-reading the merged files as GitHub
serves them publicly, and both were fixed forward rather than by amending a pushed
commit.

Inherited numbers were never the problem; **unverified** ones are, and writing a
section about unverified numbers confers no immunity. The load-bearing counts in this
entry — seventeen files, seven with `UX2` citations, twelve deep sections, 436 and
211 tests — were each produced by running something and reading its output.

### What v2 gated that v1 did not

| Now enforced | Previously |
|---|---|
| Contrast, 93 pairs against the shipping `globals.css`, in `quality` | axe only, which cannot see a `color-mix` against `transparent` — the cause of v1's second contrast failure |
| AI section never more emphatic than Experience or Selected Work (SUP-007) | **Nothing.** Measured once in pixels during v1.1, then held by nothing at all |
| Homepage surface sequence, and section omission | Nothing |
| Project detail fast-scan order, by real vertical position in a browser | Nothing |
| Reduced motion, including `animation-timeline` | Nothing; a blanket duration override cannot stop a progress-driven timeline |
| Seven viewport widths and 200% zoom | Manual review |
| Type scale tokenisation and `rem`-based `clamp()` | Nothing |

Each was verified by breaking what it guards and watching it fail. SUP-007 is the one
worth naming: promoting AI Workflow to `dark` fails with `expected 3 to be less than
or equal to 1`, and to `neutral` with `expected 2 to be less than or equal to 1`.
Since Phase 3 that assertion had been printing `SUP-007 rank rule not yet enforceable`
because two of its three inputs had no surface yet — so its silence proved nothing
until Phase 7 supplied the third.

### Production verification

| Check | Result |
|---|---|
| `/`, `/projects`, both case studies, `/resume.pdf`, `/sitemap.xml`, `/robots.txt`, `/opengraph-image` | all 200, correct content types |
| `/projects/does-not-exist`, `/projects/draft`, `/admin` | all 404 |
| Surface sequence, read from the deployed page | `dark → dark → light → dark → light → neutral → light → dark → dark`, **0 sections without a surface** |
| Neutral token as served | `--color-background:#eaeff5`, identical to the local capture |
| Identity and positioning | "Backend Developer" throughout; no "full-stack" on the homepage |
| Contact targets | `randifajar2307@gmail.com`, `github.com/randifajar`, `linkedin.com/in/randifajar` — match DEC-014, 015, 016 |
| Draft content reachable | None exists — all 26 content records are `published` |

LinkedIn returns HTTP 999 to automated requests. That is its standard anti-bot
response rather than a broken link, but it does mean no automated check can confirm
it — the checklist's manual "open by hand" step is the only thing that can, and it
remains Randi's to do.

### An exposure I caused while closing the release

Recorded in full because the 2026-08-10 entry set the precedent that an exposure gets
written down, and because this one was mine.

While committing the count corrections above I ran `git add -A docs/`. That swept in
`docs/handoff/V2_HANDOFF_PRD.md` — 2,879 lines, deliberately untracked pending
Randi's decision on whether it is published — and I committed and pushed it to this
public repository as `5045005`.

| | |
|---|---|
| Detected | On re-reading `git status` output in the same command's result |
| Remote branch deleted | Within minutes. No pull request was ever opened |
| Reached `production` | **No.** It existed only on the deleted task branch |
| Still retrievable | **Yes.** `github.com/…/blob/5045005/…` and the raw URL both return 200 |

**What was in it.** Assessed rather than assumed: no credentials, tokens, or keys —
all eight pattern matches are design-token references or the PRD's own list of things
never to publish. No internal or private URLs. No company or entity names. Its
`AC-001`-style identifiers are its own acceptance-criteria numbering, not external
tickets. It refers to the employer only generically, as "all roles are with the same
employer".

So **nothing in it meets the confidentiality definition in `CLAUDE.md`.** What was
breached was consent, not confidentiality: the file was withheld pending a decision
that is Randi's to make, and publishing it took that decision away from him.

**The exposure is permanent.** Deleting the branch removed the file from listings and
search, not from retrieval — an orphaned commit in a public repository stays served by
SHA. This is the same condition the 2026-08-10 entry describes for an amended-away
commit, minus its one mitigation: that one was orphaned while the repository was
private, and this repository is public now.

**The mechanism that was missing.** The file had been safe for the whole of v2 through
nothing but repeated care, in a workflow where every other commit staged paths
explicitly. `git add -A` needed to be wrong exactly once. `.gitignore` now carries the
file with a comment explaining why, which is the difference between an intention and a
control — the same distinction this entry makes about SUP-007 having been "held in
place by nothing" for its whole existence.

**The same mistake also deleted the file.** Committing an untracked file makes it
tracked, and switching back to a branch where it does not exist removes it from the
working tree. So abandoning the bad branch destroyed Randi's local copy of his own
source document — 2,879 lines that exist nowhere in this repository by design. It was
recovered from the orphaned commit's objects, still in the local store, and verified
by hash rather than by eye: blob `354e41ce…`, identical to what was committed, CRLF
line endings intact.

Publishing a private file and deleting it are the same action from Git's point of
view. That is not obvious, and it is the more dangerous half — the exposure was
noticed immediately, the deletion was silent, and had the orphaned commit already
been garbage-collected the file would simply have been gone.

**The test that found it could not have failed.** The first check written for the new
`.gitignore` rule ran `git add -A docs/`, saw the PRD was not staged, and reported the
guard holding. It was not holding; the file was not on disk to stage. A guard tested
against an absent subject is the exact defect this entry spends its length describing
— SUP-007 asserted about sections that had no surface yet, the citation instruction
nobody executed, `check:links` wired into a gate that had never run.

Re-run with the file restored, the rule is genuinely load-bearing: `.gitignore:57`
matches, `git add -A docs/` stages nothing, an explicit `git add` is refused, and
`git add -f` still works so a deliberate decision to publish remains one command away.

Two things follow for Randi, neither urgent, since there is nothing to rotate:

- Decide whether the PRD should be tracked deliberately, or stay out. The
  `.gitignore` line is a guard, not that decision.
- If the orphaned commit matters, GitHub Support can purge unreachable objects on
  request. Otherwise it stands as recorded here.

**Both decided on 2026-08-23.** The PRD is now tracked deliberately, and the
orphaned commit is left to stand. Those answers settle each other: once the file
is published on purpose, `5045005` serves a document that is public anyway, and
the only thing it still records is that it got there by accident first. That is
worth leaving legible rather than tidying away.

### Outstanding after v2

| Item | State |
|---|---|
| Source rollback rehearsal | **Still not done.** v2 merged thirteen more pull requests and not one was a `git revert`, so thirteen further opportunities passed unused. Carried since v1 P32, now across three releases |
| Q9 — project diagram schema field | Deferred. Listed as blocking implementation; implementation completed without it. Nothing to render until a diagram is sanitised (OPEN-006) |
| Q10 — `remoteAvailability` rename | **Closed 2026-08-25: renamed to `availabilityStatement`.** Twice-deferred is a decision by attrition, so it was made deliberately. 8 occurrences across 6 files; no rendered text changed. Both guards break-tested after the rename — removing the field fails typecheck, an empty value fails content validation with `Too small: expected string to have >=1 characters` |
| Home Lighthouse headroom | **Investigated 2026-08-19; no action taken.** Every lever was already pulled — the LCP image carries `priority` and emits a preload, the optimizer returns a *smaller* file than the source (15.8KB vs 20.9KB, measured), both faces are subset to `latin` with metric-matched fallbacks, and the only unused JavaScript is 29KB of a 71KB framework chunk. The one untested lever, dropping the display-face preload, was A/B measured and rejected: no gain outside the noise and a slightly worse LCP. The remaining Lighthouse cost is its simulated throttling of an already-lean page — real TTFB measures 116–358ms against the 753ms it models |
| `audit:prod` outside CI | **Closed 2026-08-18.** A non-blocking `audit` job now runs on every pull request and push, and `security-audit.yml` sweeps daily so an advisory published during a quiet period is caught without waiting for a pull request. Deliberately *not* added to the required checks: an advisory published upstream overnight would otherwise block every merge, including the revert needed during an incident |
| OPEN-003, OPEN-006, OPEN-007 | Third project, safe project visuals, custom domain — genuinely open |
| `V2_HANDOFF_PRD.md` | **Resolved 2026-08-23: published.** Randi decided to track it. Every sibling handoff was already public, and `PORTFOLIO_UX_UI_SPEC_v2.0.md` and `PORTFOLIO_V2_ANALYSIS.md` cite it by section number — so a reader could see "PRD 14 suggests Dark / Neutral" and had no way to check it. Reviewed in full before publishing: no credentials, no internal URLs, no company or entity names, employer referenced only generically, no placeholder markers. Section 55 is a list of claims never to invent |

> **The source rollback rehearsal row above was closed the next day**, 2026-08-17 —
> see the entry below. The row is left as written rather than edited, because it
> records what was true at the v2 close and because "carried across three releases"
> is the more useful fact about it than "done".

---

## 2026-08-17 — source rollback rehearsal, and P32 finally closed

| | |
|---|---|
| Commits audited | `095ddbd` (revert) and `0784b6a` (restore) on `production`, PRs #67 and #68 |
| Deployment | `https://developer-portfolio-delta-three.vercel.app` |
| Content state | Unchanged. No claim, classification or wording was altered at any point |
| Purpose | Execute `release-checklist.md` §10's source-rollback procedure, which had never been run |

The last unexercised item in this project. It was recorded as outstanding at P32
on 2026-08-10, again at the v1.1 close, and again at the v2 close. **Twenty-nine pull
requests were merged in that window and not one of them was a `git revert`** — every
release added opportunities to rehearse the procedure and used none of them.

This is a rehearsal on a healthy site. Nothing was wrong with the commit that was
rolled back.

### Why a visible target, deliberately

Step 3 of the procedure is *"confirm the deployment reflects the revert."* That
assertion is only worth anything if the revert changes what production serves, so a
documentation-only target would have left the rehearsal's central check unexercised —
the precise "gate that never runs" failure this file has now recorded five times.

PR #59 was chosen: user-visible, fully restorable, and harmless while rolled back.
For **16m35s** — 10:48:54 to 11:05:29 UTC — the homepage served Skills and AI Workflow
without their background bands. Everything rendered, read and navigated throughout.

### What it cost, measured rather than estimated

| Interval | Revert (#67) | Restore (#68) |
|---|---|---|
| Local gate before pushing (`check` + `test:e2e`) | 6m25s | 6m25s |
| Push → CI green, i.e. mergeable | **6m55s** | **6m44s** |
| — `quality` | 56s | 1m0s |
| — `e2e` | 5m8s | 4m55s |
| Merge → production actually serving it | **23s** | **31s** |

**A source rollback cannot land in under about seven minutes from push**, or roughly
thirteen from decision if the local gate runs first as `CLAUDE.md` requires.
Deployment is negligible — under half a minute — so essentially the entire cost is
the required CI cycle that the `Protect production` ruleset makes unavoidable.

Both figures were taken twice and agree. That is the number P32 said should not be
discovered mid-incident, and it is no longer an assumption.

### The restore was provably exact

```text
git diff --stat 3109144 HEAD   →   (empty)
```

After both merges, the `production` tree is **byte-identical** to the commit that was
live before the rehearsal began. Not "equivalent", not "looks right" — identical.
The live surface sequence matches the 09:32:08 baseline exactly:
`dark dark light dark light neutral light dark dark`, zero sections without a surface.

### Five findings, in order of how much each would hurt during a real incident

**1. A flaky required check can block an emergency rollback.** `quality` is required
on precisely the pull request you would need to merge fastest. During the rehearsal
`tests/components/experience-grouping.test.tsx` failed twice in one run: a 5000ms
vitest timeout, then `Found multiple elements with the text: 2024 — Present` because
the timed-out test left its DOM mounted. One root cause, two failures.

**Then it reproduced, on the restored production tree**, with an identical signature —
the same two tests, the same 5000ms timeout, the same cascade. `release:check` on
`0784b6a` exited 1 with 434/436. Two occurrences in roughly a dozen full-suite runs;
never once when the file is run alone.

That second occurrence is what turned it from an anomaly into a diagnosis:

- `vitest.config.mts` sets no `testTimeout`, so the limit is vitest's default
  **5000ms**.
- `renderWith` calls `vi.resetModules()` before a dynamic `import()` of the
  component. Resetting the module registry forces Vite to re-transform and
  re-evaluate the whole component subgraph **on every single test**, which is the
  slow part — and under full-suite parallelism it can cross 5s.
- When the test aborts mid-`render`, the mounted DOM survives into the next test.
  Testing Library's auto-cleanup is registered (`globals: true`), but a timed-out
  test does not get to it. So `getByText("2024 — Present")` then finds two.

Six test files use the `vi.resetModules()` + dynamic-import pattern; only this one
has been observed failing, presumably because it renders the heaviest component.

**It has never been observed failing in CI.** Both occurrences were local, and
GitHub's `quality` job passed on the very commit where the local `release:check`
failed. That narrows the practical risk without removing it: the difference between
the two environments has not been established either, so "CI is safe" is an
observation across a handful of runs, not a property. A margin that depends on the
runner being fast enough is the same shape as a contrast ratio that passes by 4%.

The structural point is the one that matters, and it demonstrated itself: **a
nondeterministic failure in a required check converts a seven-minute rollback into an
unbounded one.** This finding was written after the first occurrence, and the second
occurrence then blocked the verification of the rehearsal's own restore commit.

**Fixed the same day, in its own change.** The cause was reproduced deterministically
before anything was altered: a test that times out with an async render in flight
mounts DOM after cleanup has run, so the next test finds it. Forcing that condition
produced both failures verbatim — `Test timed out`, then `Found multiple elements with
the text: 2024 — Present`.

Two mitigations were tried and one was discarded:

- **`beforeEach(cleanup)` — rejected.** It looks like the obvious fix and the probe
  disproved it. The next test begins almost immediately after an abort, so the
  pre-test cleanup runs *before* the delayed orphan lands. Shipping it would have
  added a hook that reads as protection and is not.
- **Remove the per-test dynamic import — kept.** `experience-grouping.test.tsx` now
  imports the component once and swaps a `vi.hoisted` fixture underneath it. The
  first test drops from **1118ms to 342ms**, and the module load moves out of the
  test body entirely, where no single test's timeout applies.

`testTimeout` is also now set explicitly to 20000ms rather than inherited from
vitest's 5000ms default, because the files that load a module by a runtime-computed
name cannot be restructured the same way — `homepage-section-omission.test.tsx` does
six dynamic imports, worst case 573ms.

Verified by breaking what it guards: global-instead-of-consecutive grouping fails the
returning-employer test, never grouping fails two more, and marking every role current
fails the fourth — so the restructured plumbing still bites. Ten consecutive
full-suite runs passed 436/436, which is corroboration rather than proof at a base
rate of roughly two in twelve; the mechanical argument is the stronger one.

**2. A revert is all-or-nothing.** #59 bundled a presentational change with two
decision records, so rolling back the visuals also rolled back the Docker and Claude
Code comments and the SUP-008/SUP-009 ledger rows. No content claim changed — but in
a real incident that means discarding records you wanted to keep, and finding out
while under pressure. It argues for keeping decision records in separate commits from
the changes they explain.

**3. Production propagation is not atomic.** Two fetches seconds apart returned
different builds — one reverted, one not — before settling; eight consecutive fetches
afterwards agreed. A single check is not evidence that a rollback has taken effect.
This nearly entered this document as a contradiction rather than a finding, because
the first two readings disagreed and the obvious move was to trust the more recent
one.

**4. Anchors survived, but by the luck of the markup.** Reverted, `id="skills"` and
`id="ai-workflow"` sit on the `<h2>` rather than the `<section>` — the pre-#59
arrangement — so all six navigation targets resolved and the rolled-back state was
cosmetic. Had those ids lived only on the wrapper the rollback would have broken
navigation, and **nothing in the suite asserts where an anchor lives.**

**5. The rank rule degrades honestly.** With its input reverted away,
`section-surface.test.tsx` printed to stderr:

```text
SUP-007 rank rule not yet enforceable — awaiting: AI Workflow (Phase 7)
```

It did not pass silently. That behaviour was designed in Phase 3 and has now been
proved by an actual revert instead of by construction — which is the whole argument
of this file applied to itself.

### Verification

| Check | Revert (#67) | Restore (#68) |
|---|---|---|
| `npm run check` | exit 0, 436 passed | exit 0, 436 passed |
| `npm run test:e2e` | exit 0, 211 passed, 2 skipped | exit 0, 211 passed, 2 skipped |
| CI on the branch | `quality` 56s, `e2e` 5m8s, both pass | `quality` 1m0s, `e2e` 4m55s, both pass |
| CI on the merged commit | `CI` success, `CodeQL` success | `CI` success, `CodeQL` success |
| `release:check` on the merged tree | — | **exit 1, 434/436** — the flake in finding 1, not a defect in the restore |
| Production, post-merge | 7 sections, 2 without a surface, 5 fetches agreeing | matches the baseline exactly, 6 fetches agreeing |

The restore's merged-tree `release:check` failure is recorded rather than re-run into
a green result. The restored tree is byte-identical to a commit that has passed the
full gate repeatedly, and the two failing tests pass when run alone — so the failure
is the flake, not the restore. Re-running until green and reporting only that number
would have hidden the single most useful thing this rehearsal found.

All four candidate commits were tested for revert cleanliness beforehand — #62, #59,
#58 and #57 — and all four applied without conflict despite #59 being four commits
back.

### P32 is closed

`release-checklist.md` §10 has now been executed end to end, in both directions,
against the live site, with every interval measured. The hosting rollback was
verified on 2026-08-10; the source rollback is verified today. TD 25.2's requirement
that the two stay consistent is satisfied by having exercised both.

---

## 2026-11-17 — security hotfix, and an audit nobody watched

| | |
|---|---|
| Commits audited | `dd4e9c1` (#92) and `4843051` (#93) on `production` |
| Deployment | `https://randi-fajar-wicaksono.vercel.app` — see the URL section below |
| Content state | Unchanged. No claim, classification or wording moved |
| Purpose | Record two incidents found on returning after twelve weeks without a pull request, and what fixing them surfaced |

### The gate worked. Nobody read it.

`security-audit.yml` was added on 2026-08-18 (#71) precisely so that an advisory
published during a quiet period would still be caught. It did exactly that:

| | |
|---|---|
| First failure | 2026-09-03 |
| Last success before the fix | 2026-09-07 |
| Consecutive daily failures before the fix | **69** |
| First success after the fix | 2026-11-17 |

It was not the only signal. The per-pull-request `audit` job in `ci.yml` was
also red on Dependabot #83 and #85 in October. Two independent warnings, both
correct, both in places nobody was looking.

The design decision behind that is recorded in `github-configuration.md` section
4 and was mine: the audit was made deliberately non-blocking, so that an advisory
published overnight could never hold up the revert needed during an unrelated
incident. That reasoning still stands. What it relied on was GitHub's failure
email reaching someone, and for eleven weeks it did not.

**A gate that reports to nobody is the same defect as a gate that never runs.**
This file has recorded the second kind six times. This is the first instance of
the first kind, and it is subtler, because every check involved was green or red
exactly when it should have been. The workflow did its job; the loop it was meant
to close was never closed.

### What it had been reporting

Production ran `next` 16.3.0 throughout. By November it carried critical
advisories including unauthenticated remote code execution in the Image
Optimization API (AVIF and SVG inputs), remote code execution in `next/og`
`ImageResponse`, and server-side request forgery in image optimization. This site
uses both `next/image` and `next/og`.

Some of the advisories cannot apply on Vercel — the Windows-hosted and
self-hosted cache-poisoning ones — but the image-optimization and `next/og` ones
touch code paths the site exercises, and Vercel's internals cannot be verified
from here, so the deployment was treated as exposed for the whole window.

Fixed in #92: `next` 16.4.6 (bringing `sharp` 0.35.5), `zod` 4.6.7, and
`source-map-js` 1.2.2. `audit:prod` went from 1 critical and 3 high to zero.
Rendered output was compared against a 16.3.0 build of the same commit rather
than trusted to the suite: visible text identical on every route, and the
`next/og` social card a byte-identical PNG.

`zod` had no Dependabot pull request at all. It was found only because the audit
was read directly.

### The URL that changed hands

The Vercel project was renamed on 2026-08-25. That released its old automatic
alias, `developer-portfolio-delta-three.vercel.app`, which first returned
`404 DEPLOYMENT_NOT_FOUND` and was later assigned to an unrelated developer's
portfolio — almost certainly an innocent reuse of a freed name, not a takeover.

The live site, now at `randi-fajar-wicaksono.vercel.app`, still declared the old
address as its canonical URL, its `og:url`, and in every sitemap entry, because
`SITE_URL` in Vercel's production environment had not moved. The README's
**Live:** link pointed there too. So search engines, link previews, and anyone
arriving from GitHub were being sent to a stranger's site.

Resolved 2026-11-17 by setting `SITE_URL` to the Vercel URL and redeploying,
then confirmed on the live site across three separate fetches: canonical,
`og:url`, `og:image`, all four sitemap entries, and `robots.txt` agree. The
README link is corrected in this change.

**Nothing in the gate could have caught it.** `check:links` validates links found
in content — GitHub, LinkedIn, mailto, local assets — and never tests the site's
own address, which is why `release:check` passed while production's canonical
pointed at a 404 and later at someone else's site. The README status-accuracy test
checks a version number, not a URL. A check that the deployed site answers at
its declared `SITE_URL` would have, and does not yet exist.

The historical entries above, and the handoff documents, still name the old URL.
They record what was true when they were written and are deliberately unchanged.

### Twelve Dependabot pull requests, and why most were closed

Merging them one at a time would have cost twelve sequential update-and-CI cycles
under the strict up-to-date rule, and **would not have cleared the audit**:

- #78 took `next` to 16.3.1, still inside the critical range
- #82 took `sharp` to 0.35.4, below the 0.35.5 fix
- #87 fixed only the 1.x copy of `brace-expansion`; a 5.x copy needed 5.0.12
- #76 and #74 stopped at `vitest` 4.1.11; `@vitest/mocker` needed 4.1.12

#92 and #93 replaced them. Each closed pull request carries a comment saying what
superseded it and why it would not have fixed its advisory.

### A correction to #93

#93 described the dev-tooling result as "14 → 1". That compared two different
units. npm counts *flagged packages*, and the 14 was that count; measured the
same way the result was 7 — a single `minimatch` advisory counted once for itself
and once for each of the six typescript-eslint packages that depend on it. In
*distinct advisories* the result was 14 → 1. The pull request is merged, so the
correction lives here.

That one remaining advisory was accepted in #93 because no upstream fix existed:
the newest typescript-eslint required `minimatch ^10.2.2`, and `npm audit fix
--dry-run` changed nothing despite npm reporting a fix as available.
typescript-eslint 8.73.0 shipped the next day accepting `minimatch ^11.0.1`, and
Dependabot opened #94 for it. Reviewed: development dependencies only, `npm
audit` with dev included reports zero, and the selector-layer lint rule still
fires. Merged the same day as `c77fdf6`, which left `npm audit` — production and
development dependencies both — reporting zero for the first time since
September.

### Running gates concurrently is not safe on this machine

The first merged-tree `release:check` on `4843051` exited 1 with 210 of 211
passing. Firefox crashed in its software compositor — `RenderCompositorSWGL
failed mapping default framebuffer` — with no assertion failing. It ran alongside
a dependency review in a separate worktree, on the stated assumption that a
separate checkout could not interfere. It shares the CPU, and load is what makes
this crash appear. Re-run alone: 211 passed, zero crash markers.

### Outstanding

| Item | State |
|---|---|
| Audit failures reach a person | **Closed** by #97 (`5c31170`). A failing scheduled audit now opens an issue assigned to the owner and the first passing run closes it. Proven on GitHub, not only locally: a drill run opened #96 and the next normal run closed it. Re-prove at any time by dispatching the workflow with `drill` checked |
| Site answers at its declared `SITE_URL` | **Closed** by #142 (`2f0f6b3`), live since #144. The check that would have caught the URL incident now runs after each Production deployment and once a day, and a failure opens an issue (DEC-077) |
| #94, typescript-eslint 8.73.0 | **Closed** — merged as `c77fdf6`. Full audit, dev included, reports zero |
| CV, LinkedIn, applications | Outside the repository. Any copy of the old URL now opens someone else's portfolio |
| `eslint-config-next` 16.3.0 alongside `next` 16.4.6 | No advisory; noted so the mismatch reads as known |

---

## 2026-11-22 — v3 "Cinematic Blue Editorial" release

| | |
|---|---|
| Commits audited | `0d8b998` … `257d728` on `staging`, twenty squash merges (PRs #99–#118), and the pull request that adds this entry |
| Deployment | `https://randi-fajar-wicaksono.vercel.app`, through one promotion pull request, `staging` → `production` |
| Content state | Changed, deliberately: the current role, the positioning, and the V3 records. Every change came from Randi; see "Content changes" |
| Purpose | Release V3, built under `docs/plans/2026-11-18-v3-implementation-plan.md`, and record what building and gating it surfaced |

V3 is the first release assembled on `staging` (`git-workflow.md` §2, added
2026-11-18). Every phase merged there while `production` stayed on `25a31d5`, so the
live site was never half old and half new.

### What shipped

| Phase | Outcome | PR |
|---|---|---|
| — | `staging` established as the pre-production branch | #100 |
| P0 | The current role brought up to date; the availability statement removed | #99 |
| P1 | V3 decisions recorded; UX/UI specification v3.0 | #101 |
| P2 | The 2026-11-19 content decisions; V3 content records; project overviews and résumé variants | #102, #103, #104 |
| P3 | Design system | #105 |
| P4 | Header, footer, and mode routes | #106 |
| P5 | Overall page with the persistent mode hero; AI practice records and the neutral surface retired | #107, #108 |
| P6 | Backend and Infrastructure pages | #109 |
| P7 | Projects index with a discipline filter; case-study restyle | #110 |
| P8 | Mode-change animation, hero entrance, pointer light, reveal; pinned career sequence | #111, #112 |
| P9 | Mode routes in the sitemap; a social card per mode | #113 |
| P10 | Header and hero hardening; the release held for the photograph | #114 |
| — | The v2 documents describe the design reference generically | #115 |
| — | The plan's status brought up to date | #117 |
| — | CI's browser install bounded and retried | #116 |
| I1, I2 | The hero portrait; the résumé decision | #118 |

### Content changes

Unlike v2, V3 changed claims, and each came from Randi:

- **The current role.** AI Delivery Engineer on the infrastructure team since
  August 2026; Backend Developer ends July 2026 (P0). The availability statement is
  removed (SUP-011).
- **The positioning.** Software Engineer · Backend & Infrastructure (SUP-010).
- **Smaller corrections.** The company is spelled "Zettabyte Pte Ltd" (DEC-063).
  The target-roles list is removed (SUP-017). Docker, Linux, Jenkins, and AWS are
  professional experience (SUP-018).
- **Proposed wording.** The profile statement, the engineering headline, and the
  transition sentence were approved on 2026-11-19 (OPEN-009).
- **Infrastructure detail.** Tools are named; how the employer's systems are wired
  is not (DEC-064).
- **Not shipped.** The six project overviews stay Draft until Randi confirms their
  titles (OPEN-011).

### How it was gated

- **Every phase.** `npm run check` and `npm run test:e2e` ran locally, never
  concurrently, and `quality` and `e2e` ran in CI.
- **Who merged.** Randi merged P0 to P4 (#99–#106). From P5 on, Claude merged into
  `staging` under approvals Randi gave in the conversation: a standing one on
  2026-11-20 for the implementation phases, and one per pull request after that.
  Each of those merges was confirmed to produce the tree that had been tested. The
  promotion to `production` is his.
- **Release validation.** It failed from P10 until the photograph arrived (#118), by
  design: a release rule refused the hero's placeholder.
- **The final gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, on the tree being promoted. Its output is recorded in the promotion
  pull request, since this entry is part of that tree.

### What building it surfaced

1. **A test asserted a width the specification never named.** P10's header test
   also checked 375 px. Chromium on Windows kept the header on one row there;
   Chromium on Linux, in CI, wrapped it (#114). The test now asserts only the widths
   UX3 5 names, 390 and 360 px.
2. **The browser install could take the whole `e2e` job.** On #114 a slow Ubuntu
   mirror, at about 50 kB/s, used the job's 25 minutes before any test ran, and
   GitHub reported the job as "cancelled". #116 bounds the step and retries it. Its
   first `staging` run installed in 101 s, on the first attempt.
3. **Load on a shared machine failed a test again.** A local `e2e` run for #117
   failed one Chromium navigation test while another session's gate ran on the same
   machine. On a quiet machine the same tree passed, and that test failed in none of
   the ten CI runs checked. The 2026-11-17 entry records the same class of failure.
4. **Public text named what it should not.**
   - #99's description quoted the proxy and AWS email-service names that #99 itself
     had generalised. It was edited, and Randi deleted its four earlier revisions
     from GitHub's edit history.
   - Three v2 documents named the design reference; #115 describes it generically.
   - The old text of the three documents stays in git history, which is not
     rewritten, and copies of the old description may exist outside GitHub.

### Decisions taken at the release

- **The hero portrait** (OPEN-010, resolved 2026-11-21). A larger version of the v2
  portrait, committed without its embedded metadata chunk at Randi's request, and
  otherwise pixel-identical to the file he supplied.
- **The résumé** (D6, decided 2026-11-21). The v2 PDF stays the only résumé, as it
  is. Its phone number stays public, and it still lists the backend role as current
  while the site shows the infrastructure role from August 2026.
  - The Résumé menu lists the backend résumé alone.
  - `/resume.pdf` keeps its address, so no redirect was needed.
- **Content and design calls** (DEC-065 to DEC-070, 2026-11-22). Case-study
  sections keep their plain names. "Not an SRE title" is stated on the
  Infrastructure page only. V3 shows no skill classification (FAC-SKILL-002
  amended). Mode labels stay in title case. Infrastructure work keeps the present
  tense for ongoing work. The Not Found page keeps its v2 layout.
- **`Protect staging`**, created 2026-11-21 (ruleset 27785593). It blocks deletion
  and force pushes, and nothing more, so the sync merge from `production` can still
  be pushed.

### Production verification

**Live on 2026-11-22.** Randi merged the promotion (#120) at 22:13 (UTC+7) as
`904eb85` on `production`. Its tree is identical to `staging`'s (`78156c3`), and
Vercel reported the Production Deployment complete at 22:13:48. CI passed on
`904eb85`: `quality`, `e2e`, and `audit`.

`release-checklist.md` step 9 ran twice against
https://randi-fajar-wicaksono.vercel.app, at 22:15 and 22:25, since builds can
differ before propagation settles. The site gave the same result in both runs:

| Check | Result |
|---|---|
| `/`, `/backend`, `/infrastructure`, `/projects`, both case studies: 200, V3 headings, canonical on the production domain | Pass |
| `/projects` lists both Published case studies, and each opens directly | Pass |
| `/resume.pdf` and the hero portrait are byte-identical to the files in `904eb85`; the portrait carries no metadata chunk and loads through `/_next/image` | Pass |
| An unknown route, an unknown project slug, and an overview's id used as a slug: 404, "Page not found" | Pass |
| No Draft overview title, summary, or contribution in any page's HTML, its DOM text, or the client JavaScript it loads | Pass. Two overview titles are also Backend work-area titles, and appear on `/backend` only |
| GitHub, LinkedIn, and the email address are linked from every page; the GitHub profile answers 200 | Pass |
| The sitemap lists exactly the six Published pages, each 200; `robots.txt` allows the site and names the sitemap | Pass |
| No horizontal overflow at 320 px, on every page above | Pass |
| Page text: no phone number, no email address but the public one, and none of the design reference's names, the service names DEC-064 keeps out of public text, or the internal application names | Pass |
| `/`, `/backend`, `/infrastructure`: complete Open Graph and Twitter metadata, and a 1200×630 card of the declared size | Pass |
| `/projects` and both case studies: a social card | **Not met**, below |

One check changed between the runs, and it was the script, not the site. In the
first run, the email check read the DOM text with no space between elements, so
"Get in touch.", the address, and "Copy" fused into one token and the check
failed. The page HTML held only the public address. The corrected check passed in
the second run.

**`/projects` and the case studies have no social card.** Plan 3.9 lists Open
Graph images for both. P9 built cards for the two mode routes only, and no test
covers the other pages. Their metadata sets Open Graph fields without an image,
and neither route has a card of its own, so a shared link to them previews
without one. The projects index also sets no Twitter fields, so its preview on X
carries the home page's title and description. The code behind both is unchanged
since v2, on the same Next.js version and lockfile, so the gap is older than V3.
Separately, the cards' text shows uneven word spacing in places, for example
between "Software" and "Engineer". Both are listed under "Outstanding after v3".

`staging` was then synced with `production` (`git-workflow.md` §10): `2b0ac97`, a
merge commit with no file changes, pushed after `npm run check` and
`npm run test:e2e` passed on it.

Not checked by Claude: LinkedIn and the email action, which need a human
(LinkedIn answers automated requests with HTTP 999), and how each platform
renders a shared link.

**The remaining checklist steps, completed the same evening:**

- **Step 3, content approval.** Randi read the published text and confirmed that
  every claim is true.
- **Step 5, links by hand.** Randi opened LinkedIn, GitHub, and the email action;
  all three work.
- **Step 8, performance.** Run by Claude at Randi's request, through PageSpeed
  Insights (Lighthouse 13.6.0) at 23:22, against production rather than the
  preview, since V3 was live. One run per page:

| Page | Device | Performance | Accessibility | Best Practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|
| `/` | Mobile | 97 | 100 | 100 | 100 | 1.2 s | 0 | 10 ms |
| `/` | Desktop | 100 | 100 | 100 | 100 | 0.5 s | 0 | 10 ms |
| `/projects` | Mobile | 100 | 100 | 100 | 100 | 0.9 s | 0 | 20 ms |
| `/projects` | Desktop | 100 | 100 | 100 | 100 | 0.2 s | 0 | 10 ms |
| `/projects/jury-process-management-integration` | Mobile | 100 | 100 | 100 | 100 | 0.9 s | 0 | 10 ms |
| `/projects/jury-process-management-integration` | Desktop | 100 | 100 | 100 | 100 | 0.2 s | 0 | 10 ms |

LCP of at most 2.5 s, CLS of at most 0.1, and a Performance score of at least 90
hold on every page (NFAC-PERF-001, NFAC-PERF-002). INP has no measurement yet: the
Chrome User Experience Report holds too little real-world data for these pages,
and Total Blocking Time, the lab's stand-in, is 10–20 ms. The one slow figure is
the home page's Speed Index on mobile: 4.4 s, against 0.9 s for the other two
pages on mobile. Its cause was not investigated.

### Outstanding after v3

| Item | State |
|---|---|
| Content approval, checklist step 3 | **Done** 2026-11-22. Randi confirmed every claim is true |
| LinkedIn, GitHub, and the email action, step 5 | **Done** 2026-11-22, by Randi, by hand |
| Lighthouse, step 8 | **Done** 2026-11-22, against production; see "Production verification". INP waits for real-user data |
| Overview titles (OPEN-011) | **Live** since the promotion of 2026-11-28 (#144); see that entry. Decided 2026-11-26: five are Published, and the AI-assisted one stays Draft by Randi's decision |
| Social cards for `/projects` and each case study (plan 3.9) | **Closed** in production by #129 (`aebefd3`) on 2026-11-26; see that entry. Built in #123 (`e98aa3b`). Claude merged it at Randi's request, given in the conversation, on 2026-11-23 at 00:45 (UTC+7), and `staging`'s tree after the merge is the one tested. `/projects` and each Published case study now have their own 1200×630 card, served as `og:image` and `twitter:image`. The projects index also has Twitter fields of its own. CI passed on `e98aa3b`: `quality`, `audit`, and `e2e` (353 passed, 4 skipped). #123 left three privacy checks unbroken, because the session that built it was refused the edits that break them. After the merge, at Randi's choice, a second Claude session broke each check on the merged tree (`a99371a`) and restored every edit. All four breaks failed as they should; #124 lists them. They also showed that `dynamicParams = false` is what makes a card's 404 the site's 404 page. With it set to true, the handler's own `notFound()` answers instead, with an empty body. The cards were not viewed on the staging Preview, which needs a Vercel login |
| Card headlines not bold | **Fixed** 2026-11-27 (DEC-078, backlog item 5), and live since the promotion of 2026-11-28 (#144). Finding, in #123: no card headline rendered bold. Cause: `next/og` (`@vercel/og` 1.0.1 in Next.js 16.4.6) bundles only Geist Regular and registers it for weight 700 as well, so `fontWeight: 700` drew the regular face. Fix: the cards pass the renderer Geist Regular and Bold from the official release (`vercel/geist-font` v1.9.2, unmodified, SIL Open Font License, in `src/assets/fonts/geist`), read at build time. Both weights are needed, because giving the renderer any font replaces its built-in one. Verification: the files match the release tag's git blobs; their own tables say Geist Regular 400 and Geist Bold 700 with embedding permitted; a test reads those tables and failed when the Bold entry was pointed at the Regular file. All six cards were rendered and compared with production's. Each changed only in its headline band (0.9 to 4.1 % of pixels), the regular text did not change, and every card stayed 1200×630 |
| Uneven word spacing on the cards | **Deferred** 2026-11-27 (DEC-078, backlog item 6). The cause was found in #123: Satori, which `next/og` bundles, positions each word by its unkerned width but draws it with kerning, so the gap after a word grows by that word's own kerning, about 5–6 px after "Software" and after "Yogyakarta,". Checked on 2026-11-27: Next.js 16.4.6, the newest 16.x release, bundles `@vercel/og` 1.0.1 with Satori 0.29.0. Satori 0.46.0 (2026-10-09) added a `fontKerning` property, which might even out the gaps by turning kerning off; that is untested. No compatible Next.js release bundles it, and the standalone `@vercel/og` (1.0.3) uses Satori 0.33.5. Using a newer Satori would mean a new dependency and moving the cards off `next/og`, which DEC-078 rules out. Revisit when a Next.js release bundles Satori 0.46 or later |
| Safe project visuals (OPEN-006), custom domain (OPEN-007) | **Decided** 2026-11-26. Original technical diagrams where they support a case study, each reviewed before publication (DEC-076, backlog item 11). The first two, one for each case study, were approved as proposals on 2026-11-28, and are **live** since the promotion of 2026-11-30 (#153); see that entry. The Jenkins case study's, the third, is live with it since 2026-12-21 (#212). The custom domain stays deferred (DEC-077), and on 2026-11-30 the naming migration and the custom domain were deferred until further notice (DEC-083) |
| The v2 résumé lists Backend Developer as current | **Closed** in production by #216 (`6e6d82c`) on 2026-12-23; see that entry. By Randi's decision (D6), revised on 2026-11-26 and 2026-11-27 (DEC-073): two variants, from PDFs he supplies, with the v2 PDF staying until then (backlog item 12). Since 2026-11-30 the approved backend résumé could replace it as soon as it was ready (DEC-084), and both PDFs follow DEC-090: accurate dates, the approved project titles, and the portfolio's wording. On 2026-12-22 Randi revised both and confirmed the exact files (DEC-094). #215 published them on `staging`, and #216 took them live after his Staging Preview review. `/resume.pdf` now redirects permanently to the backend résumé |

Randi decided these items on 2026-11-26, together with a few new ones. The decisions, and the work
they lead to in priority order, are in `docs/plans/2026-11-26-v3-improvement-backlog.md`. Each
row above changes when its item lands.

## 2026-11-26 — promotion: the social cards and Tailwind 4.3.5

| | |
|---|---|
| Promoted | `staging` (`18d4668`) to `production` as `aebefd3`, through #129 |
| Merged | By Claude at Randi's instruction, given in the conversation, on 2026-11-26 at 00:46 (UTC+7) |
| Tree | `7b7ad7f`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | Unchanged. Nothing under `src/content` or `public` differs from the previous production release |
| Purpose | Take the social cards and the Tailwind update live, with the release records and a test fix that were already on `staging` |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #123 | `/projects` and each Published case study get their own social card | `e98aa3b` |
| #128 | Tailwind and its compiler from 4.3.3 to 4.3.5, and a Dependabot group for its packages | `18d4668` |
| #127 | The mode-change end-to-end test waits out the section's rise before clicking | `a294599` |
| #121, #122, #124 | Release records | `4a8d729`, `6828b01`, `306774e` |

#126 (tsx 4.23.15) was already in production: a Dependabot pull request merged there on
2026-11-25.

Visitors see two changes: link previews for `/projects` and the case studies, and
CSS compiled by Tailwind 4.3.5. A build-to-build comparison in #128 found two
differences in that CSS, both internal to Tailwind, and 49 of 49 full-page
screenshots identical across Chromium, Firefox and WebKit. The one new wording is
"Case study", in the kicker of the case-study cards.

### How it was gated

- `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run release:check` on the
  tree being promoted: exit 0. 36 test files with 508 tests passed, the build
  succeeded, release validation passed, no public link was broken (LinkedIn and the
  email link need a human), the end-to-end suite passed with 353 passed and 4
  skipped, and `audit:prod` found 0 vulnerabilities.
- CI on #129 (run 45657789253, `18d4668`) and on `aebefd3` (run 45668242005):
  `quality`, `audit` and `e2e` passed on both, with 353 passed and 4 skipped.

### Production verification

`release-checklist.md` step 9 ran at 00:47 and again at 01:00 (UTC+7), since builds
can differ before propagation settles. The site gave the same result in both runs:

| Check | Result |
|---|---|
| The smoke checks: pages, case studies, metadata, 320 px, Not Found | 37 of 37 |
| The supplementary checks: links, Draft content, served files against the commit, social cards, confidentiality | 71 of 71 |
| Social cards on `/projects` and both case studies | Present, 1200×630, with complete Open Graph and Twitter metadata |
| The three card images served | Byte-identical in both runs, and to a local render of the promoted build |

The V3 release's supplementary run had 68 of 71, and the three failures were these
cards. They pass now.

`staging` was then synced with `production` (`git-workflow.md` §10): `15521f3`, a
merge commit with no file changes, pushed after `npm run check` and
`npm run test:e2e` passed on it (508 tests; 353 passed, 4 skipped).

Not checked by Claude:

- The staging Preview, which sits behind the Vercel login. No review of it was
  recorded before the merge; Randi asked for the merge with that box unticked.
- How each platform renders a shared link.
- LinkedIn and the email action, which need a human. Nothing about them changed.

Everything under "Outstanding after v3" other than the social cards row is
unchanged.

## 2026-11-28 — promotion: the completed role, five project overviews, and the smoke check

| | |
|---|---|
| Promoted | `staging` (`3f3cc90`) to `production` as `686ad07`, through #144 |
| Merged | By Claude on 2026-11-28 at 00:29 (UTC+7), with Randi's approval given in the conversation shortly before. He wrote "all approved" in reply to a list of what was waiting on him, whose first item was this promotion: "It needs your Staging Preview review, your approval of the "Most recent role" wording, and your go-ahead." |
| Tree | `7bab819`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | Changed: the employment records and their wording (DEC-072), five project overviews (OPEN-011), and the Résumé row's wording (DEC-074). The résumé PDF is unchanged |
| Purpose | Stop the live site calling an ended role current, after Randi's last working day on 27 November 2026, and take the first V3 improvements live |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #137 | The AI Delivery Engineer role ends in November 2026. "Most recent role" replaces "Current role", and the role's work is in the past tense (DEC-072) | `4dc1264` |
| #135 | Five project overviews are Published. The AI-assisted one stays Draft | `b6d1ded` |
| #138 | The Résumé row's wording comes from the published résumés: "Résumé — Backend engineering résumé." (DEC-074) | `c60392b` |
| #139 | The social-card headlines are drawn in Geist Bold (DEC-078) | `0908d52` |
| #142 | The post-deployment smoke check, `npm run smoke:live`, and its workflow (DEC-077) | `2f0f6b3` |
| #133 | Dependabot uses its default labels | `981dace` |
| #132, #134, #136, #140, #141, #143 | Records: the previous promotion, the improvement backlog, the decisions, the README as Randi W01, the Staging Preview checklist, and the naming proposal | `c54508d`, `3a1979d`, `5c089a9`, `813024a`, `4850a3b`, `3f3cc90` |

#130 and #131, two Dependabot updates, were already in production: they were merged there
on 2026-11-26.

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted, passed:
  - `check`: 37 test files with 533 tests passed, and the build succeeded;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite, one engine per call: 353 passed, 4 skipped;
  - `audit:prod`: 0 vulnerabilities.
- **CI.** On #144 (run 46040942515, `3f3cc90`) and on `686ad07` (run 46042232628),
  `quality`, `audit` and `e2e` passed, with 353 passed and 4 skipped, and CodeQL passed.
- **A confidentiality scan.** It covered the 2,121 lines the promotion added, and the commit
  messages since the previous promotion. It looked for the design reference's names, the
  service names DEC-064 keeps out of public text, the internal application names,
  phone-like numbers, and email addresses other than the public one. It found none. The same
  scan, run on the lines #115 removed, found 38.

### Production verification

`release-checklist.md` step 9 ran at 00:30 and again at 00:40 (UTC+7). Both runs gave the
same result:

| Check | Result |
|---|---|
| `npm run smoke:live`: each Published page answers at the canonical address and declares it, and so do the sitemap and `robots.txt`; the résumé is a PDF; an unknown route is a 404; no Draft title shows | 29 of 29 |
| This release's changes: no "Current role" on any mode page; "Most recent role" on Overall and Infrastructure; the role's dates in the past tense on Backend; the headline unchanged; no availability statement; the five overviews on `/projects`, none of them a link; the Draft overview absent from every page's HTML and DOM; the Résumé row; every card 1200×630; no overflow at 320 px | 51 of 51 |
| The supplementary checks: contact links, Draft content in the HTML, the DOM text, and every client JavaScript file, Not Found, the sitemap, social-card metadata, served files against the commit, and confidentiality | 58 of 58 |
| The six cards served | Byte-identical across the two runs, with bold headlines |

The second row's checks were also run against production before the merge, as a break test.
12 of the 51 failed there, each on something this release changes.

### The smoke-check workflow's first runs

The workflow runs from `production`, so it ran for the first time after this merge:

- **After the Production deployment** (run 46042290882): 29 of 29 checks passed.
- **The drill** (run 46043810148), dispatched with `drill` checked: it skipped the check,
  failed on purpose, and opened #147, labelled `smoke-check-drill` and assigned to the owner.
- **A normal run** (run 46043879418): it passed, and closed #147 with a comment.

The alert has fired once and reached a person, so it is known to work.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `ca49544`, a merge
commit with no file changes, pushed after `npm run check` and the end-to-end suite passed on
it (533 tests; 353 passed, 4 skipped).

### Since the merge

Dependabot reads its configuration from `production`. Within two minutes of the merge it
opened #145 and #146, each with its default labels and without the warning #133 removed.
Neither is part of this release, and both wait for Randi.

### Not checked by Claude

- The staging Preview, which sits behind the Vercel login. Randi's approval answered a list
  whose first item named his review of it.
- How each platform renders a shared link.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-11-30 — promotion: the case-study diagrams and the hero photograph's rise

| | |
|---|---|
| Promoted | `staging` (`7eda5d5`) to `production` as `99ebb5e`, through #153 |
| Merged | By Claude on 2026-11-30 at 12:19 (UTC+7), with Randi's approval given in the conversation shortly before. He wrote "approved. please go ahead" in reply to Claude's report that ended: "The next promotion still needs your Preview review and go-ahead." |
| Tree | `2dbe2fe`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | Changed: both case studies gain a `diagram` (DEC-076), whose words restate their published text. No other text, claim, or résumé changes |
| Purpose | Take the approved diagrams live (backlog item 11), and stop the home page's photograph fading in (backlog item 9, DEC-081) |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #150 | Both case studies draw their approved diagram under Architecture and Workflow, from a new `diagram` field (DEC-076) | `d2a881a` |
| #149 | The hero photograph rises without fading, as the hero's text does (DEC-081) | `af4777b` |
| #152 | Dependabot groups `react`, `react-dom`, `@types/react` and `@types/react-dom` into one pull request | `e588074` |
| #148 | Records: the previous promotion, and backlog items 3, 4 and 8 corrected | `a8d5454` |

#145 and #151, two Dependabot updates, were already in production: they were merged there
on 2026-11-28 and 2026-11-30.

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted, passed:
  - `check`: 38 test files with 551 tests passed, and the build succeeded;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite: 389 passed, 4 skipped. Each engine ran in two halves with one
    worker, as CI runs it, because the laptop was short of memory;
  - `audit:prod`: 0 vulnerabilities.
- **CI.** On #153 (run 46357671013, `7eda5d5`) and on `99ebb5e` (run 46358794759),
  `quality`, `audit` and `e2e` passed, with 389 passed and 4 skipped, and CodeQL passed.
- **A confidentiality scan.** It covered the 1,165 lines the promotion added, and the commit
  messages since the previous promotion's sync. It looked for the design reference's names,
  the service names DEC-064 keeps out of public text, the internal application names,
  phone-like numbers, and email addresses other than the public one. It found none. The same
  scan, run on the lines #115 removed, found 38.

### Production verification

The Production deployment succeeded 27 seconds after the merge. `release-checklist.md` step 9
ran at 12:22 and again at 12:33 (UTC+7). Both runs gave the same result:

| Check | Result |
|---|---|
| `npm run smoke:live`: each Published page answers at the canonical address and declares it, and so do the sitemap and `robots.txt`; the résumé is a PDF; an unknown route is a 404; no Draft title shows | 29 of 29 |
| This release's changes: the served stylesheet gives the photograph the rise and no fade; with motion allowed, the photograph's only animation is the rise, and nothing in the hero's entrance fades; each case study draws one diagram, captioned with its record's title and named by its description, with the gated build's words, under Architecture and Workflow; the wide layout only at 1280 px and the one-column layout only at 390 px, with no overflow at either | 26 of 26 |
| The previous promotion's checks, which still hold: the completed role, the overviews, the Résumé row, every card 1200×630, no overflow at 320 px | 51 of 51 |
| The supplementary checks: contact links, Draft content in the HTML, the DOM text, and every client JavaScript file, Not Found, the sitemap, social-card metadata, served files against the commit, and confidentiality | 58 of 58 |
| The six cards served | Byte-identical across the two runs |

The second row's checks were written for this release and run against production before the
merge, as a break test. 18 of the 26 failed there, each on something this release changes; the
other 8 passed. The Smoke Check workflow also ran after the Production deployment (run
46358846495) and passed.

### Mobile speed (backlog item 9)

PageSpeed Insights, mobile (Lighthouse 13.6.0, emulated Moto G Power, Slow 4G), against
production after the merge, between 12:41 and 12:55 (UTC+7). Each run is a separate analysis:

| Page | Run | Performance | FCP | LCP | TBT | CLS | Speed Index |
|---|---|---|---|---|---|---|---|
| `/` | 1 | 97 | 1.2 s | 2.0 s | 0 ms | 0 | **4.2 s** |
| `/` | 2 | 99 | 0.9 s | 2.0 s | 50 ms | 0 | **2.4 s** |
| `/` | 3 | 99 | 0.9 s | 2.0 s | 30 ms | 0 | **1.1 s** |
| `/backend` | 1 | 100 | 0.9 s | 0.9 s | 20 ms | 0 | 0.9 s |
| `/backend` | 2 | 100 | 0.9 s | 0.9 s | 10 ms | 0 | 0.9 s |
| `/backend` | 3 | 100 | 0.9 s | 0.9 s | 40 ms | 0 | 0.9 s |
| `/infrastructure` | 1 | 100 | 0.9 s | 0.9 s | 0 ms | 0 | 0.9 s |
| `/infrastructure` | 2 | 100 | 0.9 s | 0.9 s | 50 ms | 0 | 0.9 s |
| `/infrastructure` | 3 | 100 | 0.9 s | 0.9 s | 40 ms | 0 | 0.9 s |

A fourth analysis of `/`, started at about 12:43, never displayed, and its result could not be
retrieved.

**What the runs show.** Before the change, the home page's Speed Index was 4.7, 1.4 and 1.4 s
(backlog item 9), and the fade was taken to be the cause of the variance (DEC-081). After it:

- the Speed Index still varies, from 1.1 to 4.2 s, with a median of 2.4 s against 1.4 s;
- the LCP is 2.0 s in every run, against 1.2 s measured at the V3 release (2026-11-22, one run),
  and the report names the photograph as the LCP element.

Backend and Infrastructure are unchanged at 0.9 s. Every figure is within NFAC-PERF-001 and
NFAC-PERF-002: an LCP of at most 2.5 s, and a Performance score of at least 90.

**Corrected the same day.** This entry first read these runs as "the change did not steady the
home page", and offered an unverified explanation for the LCP. The investigation in the next entry
found otherwise:

- **The swing is PageSpeed's own.** In some runs its browser paints nothing for 0.8–1.7 s after
  the page has loaded, on pages with and without the photograph. Two of the three runs of `/`
  above had that delay. Without it, the home page measures 0.9–1.1 s, as the other pages do.
- **The 2.0 s LCP is the photograph, now counted.** Chrome does not count an image whose first
  paint is fully transparent, which could happen to the photograph while it faded in.

Item 9 is closed; see the next entry.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `3e20911`, a merge commit
with no file changes, pushed after `npm run check` and the end-to-end suite passed on its tree
(551 tests; 389 passed, 4 skipped), each engine in two halves with one worker.

Firefox's first half failed twice before that, while the laptop's CPU stood at 93–100% with
other applications running. Every failure was a timeout:

- a browser context that took too long to close;
- an accessibility scan that ran past 30 seconds;
- a click whose navigation did not arrive within 5 seconds.

It passed on the third run, once the load fell. The same tree had passed the full gate twice
earlier that day, and in CI three times.

### Since the merge

Dependabot reads its configuration from `production`, so #152's group took effect at the merge:

- **Within two minutes of the merge,** Dependabot opened #154, which updates the React group
  together: `react` and `react-dom` from 19.2.8 to 19.3.1, `@types/react` to 19.3.3, and
  `@types/react-dom` to 19.3.0.
- **It closed #146**, which could not install, as superseded by #154.
- **It also opened #155**, Prettier 3.10.1.

Both pass CI, and both wait for Randi.

### Not checked by Claude

- The staging Preview, which sits behind the Vercel login. Randi's approval answered a report
  that ended by asking for his review of it.
- How each platform renders a shared link. No card changed.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-11-30 — backlog item 9 closed: the Speed Index swing is PageSpeed's own

| | |
|---|---|
| Question | Why the home page's mobile Speed Index still varied after #153 (4.2, 2.4 and 1.1 s), and why its LCP rose to 2.0 s |
| Answer | The swing comes from a late first paint inside PageSpeed's browser, on any page. The 2.0 s LCP is the photograph, now counted. The fade's removal worked |
| Decision | No page change. PageSpeed's mobile figures are read as the median of at least five runs, and a run whose first paint comes after the page has loaded is treated as noise (DEC-082). Randi chose this on 2026-11-30 |
| Repository change | Records only: this entry, the correction in the previous entry, backlog item 9, DEC-082, and `release-checklist.md` step 8 |

### How it was measured

- **PageSpeed's own data.** Each PageSpeed report contains the full Lighthouse result, including
  the timings PageSpeed's browser observed before it simulated a slow phone. They were read for
  every run.
- **Distinct runs only.** PageSpeed merges simultaneous analyses of one address into a single run
  under several report IDs. Such duplicates were counted once.
- **Local experiments in Chrome 158**, against production. PageSpeed uses Chrome 157.

### The swing is a late first paint in PageSpeed's browser

PageSpeed, mobile, production, 2026-11-30. The control pages share nothing with this site.

| Page | Runs | Simulated Speed Index (ms) | Runs whose first paint came after the page had loaded |
|---|---|---|---|
| `/` | 5 | 901, 1,054, 2,266, 2,385, 4,228 | 3 |
| `/backend` | 4 | 901, 901, 901, 937 | 0 |
| `/infrastructure` | 4 | 901, 901, 901, 2,382 | 1 |
| Jury case study | 2 | 901, 2,257 | 1 |
| Portfolio case study | 3 | 901, 901, 2,178 | 1 |
| example.com, example.org, example.net | 3 | 754, 754, 755 | 0 |

- **Every run with a late first paint scored 2.2–4.2 s, and every other run 0.9–1.1 s,** on every
  page.
- **PageSpeed simulates the mobile Speed Index from what its browser observed.** Across these runs
  the reported value rose by about 1.4–1.5 ms for each millisecond observed.
- **The late paint is not the page's doing.**
  - In the slowest run of `/`, 1.7 s passed between the page finishing loading and its first paint.
    That gap held 45 ms of main-thread work, and no request was pending but Next's background
    prefetches.
  - In the late run of `/infrastructure`, which has no photograph, 0.8 s passed with 94 ms of work.
  - The HTML has no render-blocking hints.
- **It does not reproduce locally.** In Chrome 158 without a GPU and with the CPU slowed 4×, 15
  loads of `/`, `/backend` and the jury case study painted before they finished loading, all but
  one, which painted 18 ms after.
- **Not settled:**
  - why PageSpeed's browser holds back the first frame;
  - whether something this site's pages share makes it likelier. The control pages had no delay in
    3 runs, which at this rate could be chance.

### The fade's removal worked

Without the late paint, the home page measures 0.9–1.1 s, the same as the other pages. Before the
change, its two runs without a high outlier measured 1.4 s (backlog item 9).

### The 2.0 s LCP is the photograph, now counted

- **PageSpeed names the photograph as the LCP element,** 412×455 px on a phone.
- **Chrome does not count an image whose first paint is fully transparent.**
  - With the old fade injected, Chrome 158 skipped the photograph in 1 of 4 runs, and the headline
    became the LCP.
  - Without the fade, it counted the photograph in all 6 runs, in Chrome 158 and Chromium 151.
- **In PageSpeed's lab the photograph usually arrives before the first paint:** 172 ms against a
  244 ms first paint in run 3 of `/` after #153. While it faded in, it was then first painted at
  opacity 0.

The photograph is drawn when it was before; the measurement now includes it. 2.0 s is within
NFAC-PERF-001's 2.5 s.

### `fetchpriority="high"` was tried and not adopted

Lighthouse's one flag on the photograph is that its preload should carry `fetchpriority="high"`.
It was tried locally in Chrome 158, under PageSpeed's throttling, in four alternating pairs:

| | Without | With `fetchpriority="high"` |
|---|---|---|
| Photograph requested at | Low priority | High priority |
| Photograph finished (median) | 1,198 ms | 1,164 ms |
| LCP (median) | 1,748 ms | 1,756 ms |

No change was made.

### Corrections

- **The previous entry** read the promotion's runs as "the change did not steady the home page".
  It is corrected there.
- **DEC-081** gave the fade as the cause of the swing between 1.4 and 4.7 s. DEC-082 corrects
  that.

## 2026-11-30 — promotion: the records of the diagrams promotion and backlog item 9 (documentation only)

| | |
|---|---|
| Promoted | `staging` (`ab9a99d`) to `production` as `e607016`, through #158 |
| Merged | By Claude on 2026-11-30 at 18:35 (UTC+7), after Randi's Staging Preview review. He wrote "Preview reviewed, approved. merge #158 and sync staging" |
| Tree | `2127999`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | Unchanged. Four documentation files only |
| Purpose | Take the records of #156 and #157 to `production`, the repository's default branch, where readers see the documents (DEC-086) |

### What went out

| PR | What it records | Commit on `staging` |
|---|---|---|
| #156 | The promotion of 2026-11-30 (#153) | `ace2fb5` |
| #157 | Backlog item 9 closed: its investigation, the correction of the promotion entry and DEC-081, DEC-082, and release checklist step 8 | `ab9a99d` |

#155 and #154, two Dependabot updates, were already in production: they were merged there on
2026-11-30.

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted, passed:
  - `check`: 38 test files with 551 tests passed, and the build succeeded;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite: 389 passed, 4 skipped, each engine in two halves with one worker;
  - `audit:prod`: 0 vulnerabilities.
- **CI.** On #158 (run 46407262907, `ab9a99d`) and on `e607016` (run 46410697952), `quality`,
  `audit` and `e2e` passed, with 389 passed and 4 skipped, and CodeQL passed.
- **A confidentiality scan.** It covered the 260 lines the promotion added, and the commit
  messages since the previous promotion's sync. It found none of the names and numbers it looks
  for. The same scan, run on the lines #115 removed, found 38.
- **The site does not change.**
  - Before the merge, a check written for this promotion compared production with the build being
    promoted, route by route. It covered the visible text, the title, the canonical address, the
    description and social tags, the status, `robots.txt` and the sitemap: 37 of 37 matched.
  - Its break test changed one character of the home page's text, and it failed on exactly that
    comparison.

### Production verification

The Production deployment succeeded 21 seconds after the merge. The checks ran at 18:36 and again
at 18:47 (UTC+7). Both runs gave the same result:

| Check | Result |
|---|---|
| `npm run smoke:live` | 29 of 29 |
| The same site as before the merge: every route's visible text, title, canonical address, description and social tags, and status, and `robots.txt` and the sitemap, against a snapshot of production taken a minute before the merge | 37 of 37 |
| The checks written for #153: the photograph's entrance and both case studies' diagrams | 26 of 26 |
| The checks written for #144: the completed role, the overviews, the Résumé row, the cards' size, no overflow at 320 px | 51 of 51 |
| The supplementary checks, including the served files against the commit | 58 of 58 |
| The six cards served | Byte-identical across the two runs, and to the cards served before the promotion |

The Smoke Check workflow ran after the Production deployment (run 46410754779) and passed.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `9552b05`, a merge commit
with no file changes. It was pushed after `npm run check` and the end-to-end suite passed on it
(551 tests; 389 passed, 4 skipped).

### Not checked by Claude

- The staging Preview, which Randi reviewed through his Vercel account before approving the
  merge.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-11-30 — promotion: the corrected Jenkins troubleshooting wording

| | |
|---|---|
| Promoted | `staging` (`fd77fb5`) to `production` as `67b8eae`, through #161 |
| Merged | By Claude on 2026-11-30 at 23:33 (UTC+7), after Randi's Staging Preview review. He wrote "Preview reviewed, approved. merge #161 and sync staging" |
| Tree | `d849138`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | One sentence changes, in the Jenkins work area on `/infrastructure` (DEC-087). The rest is documentation |
| Purpose | Correct a professional claim on the live site without waiting for the Jenkins case study (DEC-089) |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #159 | Records DEC-083 to DEC-086, and the release audit's record of #158 | `b8135a1` |
| #160 | The Jenkins troubleshooting line reads "Investigated and helped resolve WebSocket connectivity, reverse-proxy configuration, file-permission, and environment PATH issues.", in the experience record and on the Infrastructure page (DEC-087) | `fd77fb5` |

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted, passed:
  - `check`: 38 test files with 552 tests passed, and the build succeeded;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite: 389 passed, 4 skipped, each engine in two halves with one worker;
  - `audit:prod`: 0 vulnerabilities.
- **CI.** On #161 (run 46461044047, `fd77fb5`), `quality`, `audit` and `e2e` passed, with 389
  passed and 4 skipped, and CodeQL passed. On `67b8eae` (run 46463290881), `quality`, `audit` and
  `e2e` passed, with 389 passed and 4 skipped.
- **A confidentiality scan.** It covered the 137 lines the promotion added, and the commit
  messages since the previous promotion's sync. It found none of the names and numbers it looks
  for. The same scan, run on the lines #115 removed, found 38.
- **One sentence changes, and nothing else.**
  - Before the merge, a check written for this promotion compared production with the build
    being promoted, route by route. It covered the visible text, the title, the canonical address,
    the description and social tags, the status, each page's social card byte for byte,
    `robots.txt` and the sitemap. It applied the one expected change to production's side first.
    47 of 47 matched.
  - Two break tests. With one character of the home page's text changed, it failed on exactly
    that comparison. Without the expected change, it failed on exactly the Infrastructure page's
    text, at that sentence.
  - Its first run failed once, on the home page. The footer's "Copy address" button renders only
    after hydration, and the live page was read before it had. The check now waits for that
    button on every page. The failure came from the check's timing, not from the site.

### Production verification

The Production deployment succeeded 24 seconds after the merge. The checks ran at 23:34 and again
at 23:37 (UTC+7). Both runs gave the same result, and the six social cards served were
byte-identical across them:

| Check | Result |
|---|---|
| `npm run smoke:live` | 29 of 29 |
| This promotion's comparison, against a snapshot of production taken before the merge: only the expected sentence differs, and each page's social card is byte-identical | 47 of 47 |
| The checks written for #153: the photograph's entrance and both case studies' diagrams | 26 of 26 |
| The checks written for #144: the completed role, the overviews, the Résumé row, the cards' size, no overflow at 320 px | 51 of 51 |
| The supplementary checks, including the served files against the commit | 58 of 58 |

The Smoke Check workflow ran after the Production deployment (run 46463372881) and passed.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `9ae5365`, a merge commit
with no file changes. Its tree is `d849138`, the tree on which the release gate and #160's gate had
both passed, so it was pushed without running them a third time. CI on the push (run
46463785772) passed: `quality`, `audit`, and `e2e` with 389 passed and 4 skipped.

### Not checked by Claude

- The staging Preview, which Randi reviewed through his Vercel account before approving the
  merge.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-12-08 — promotion: controls named by the text they show

| | |
|---|---|
| Promoted | `staging` (`ae5032d`) to `production` as `d2be64c`, through #172 |
| Merged | By Claude on 2026-12-08 at 13:39 (UTC+7), after Randi's Staging Preview review. He wrote "Preview reviewed, approved. merge #172 and sync staging" |
| Tree | `9fac0e8`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | Nothing changes on screen. Accessible names change in two places (DEC-092): the mode switch's Infrastructure link is named "Infra" below 640 px, and each Explore further row is named by its label and its line of description. The profile's headline and summary change in their records, which no page renders (SUP-019). The rest is documentation, tests, development dependencies and Dependabot's configuration |
| Purpose | Name each control by the text it shows (WCAG 2.5.3, Label in Name), and take the records of 2026-11-30 to 2026-12-07 to `production` (DEC-079) |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #171 | Each control is named by the text it shows (DEC-092). The mode switch's Infrastructure link is named "Infra" below 640 px, where that is its label. Each Explore further row is named by its label and its line of description, which is no longer a separate description. `@axe-core/playwright` and `axe-core` go to 4.14.1, whose scans check Label in Name on every page | `c69f995` |
| #170 | Dependabot groups `vitest` and `@vitest/*` into one pull request | `9ee7e48` |
| #165 | FAC-PROFILE-001 and FAC-PROFILE-003 no longer expect the headline and summary on the homepage | `b82c1bb` |
| #164 | The profile's headline and summary become Randi's confirmed wording, as content records that no page renders (OPEN-001, OPEN-002, SUP-019) | `2087e04` |
| #163 | Records: Randi's decisions of 2026-12-01 | `bbe91d7` |
| #162 | Records: DEC-088 to DEC-091, and the promotion #161 | `b66040a` |

#168 and #169, two Dependabot updates, were already in production: they were merged there
on 2026-12-07.

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted after a clean
  `npm ci`, passed:
  - `check`: 38 test files with 553 tests passed, and the build succeeded;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite: 395 passed, 4 skipped, each engine in two halves with one worker;
  - `audit:prod`: 0 vulnerabilities. `npm ci` reported 0 across all dependencies.
- **CI.** On #172 (run 48001736852, `ae5032d`) and on `d2be64c` (run 48004048429),
  `quality`, `audit` and `e2e` passed, with 553 tests, and 395 passed and 4 skipped. CodeQL
  passed.
- **A confidentiality scan.** It covered the 392 lines the promotion added, and the commit
  messages since the previous promotion's sync. It found none of the names and numbers it looks
  for. The scan was written again for this promotion, because the earlier script no longer
  existed. On the lines #115 removed it found 37, where the earlier one found 38.
- **Nothing changes on screen, and the names change as intended.** A check written for this
  promotion read production and the gated build at 1280 px and at 360 px:
  - All 81 comparisons matched. For all seven public routes, Not Found included, it compared
    the status, the title, the canonical address, the description and social tags, and the
    social card byte for byte. At both widths it compared the visible text, the accessibility
    tree outside the two changed places, and those two places as pixels. It also compared
    `robots.txt` and the sitemap.
  - All 32 checks of the names passed on the gated build: the mode switch on every route, the
    four Explore further rows, and axe-core 4.14.1's Label in Name rule on every route, at both
    widths.
  - Four break tests. On production before the merge, the name checks failed 19 of 32, exactly
    where the release changes something. Compared whole, the accessibility trees differed in 8
    of 81 comparisons, exactly where the names changed. With one character of the home page's
    text changed, 1 of 81 failed. Read twice from the gated build, the two readings matched in
    all 81 comparisons.

### Production verification

The Production deployment succeeded 28 seconds after the merge. The checks ran at 13:40 and again
at 13:41 (UTC+7), with the same results:

| Check | Result |
|---|---|
| `npm run smoke:live` | 29 of 29 |
| This promotion's name checks: the mode switch, the Explore further rows, and axe-core's Label in Name rule | 32 of 32 |
| This promotion's comparison of production with the gated build, the whole accessibility tree included | 81 of 81 |

The Smoke Check workflow ran after the Production deployment (run 48004109168) and passed.

The checks written for earlier promotions were not run, because their scripts no longer existed.
This release changed nothing they covered, and production now serves the gated build, whose
end-to-end suite passed.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `16e6791`, a merge commit
with no file changes. Its tree is `9fac0e8`, the tree the release gate passed on, so it was
pushed without running the gate again. CI on the push (run 48004355787) passed: `quality`
with 553 tests, `audit`, and `e2e` with 395 passed and 4 skipped.

### Since the merge

Dependabot reads its configuration from `production`, so #170's group took effect at the merge:

- **About a minute after the merge,** Dependabot opened #173, which updates the Vitest group
  together: `vitest` and `@vitest/coverage-v8` from 4.1.12 to 5.1.2.
- **It closed #166 two minutes after the merge,** since `production` now has
  `@axe-core/playwright` 4.14.1.
- **It also opened #174**, `eslint-config-next` 16.5.0.

Dependabot's log for that run lists ten more pull requests as created, among them `next`
16.5.0, but GitHub opened none of them. It held back `next` 16.5.1, published the day before,
for its cooldown.

Randi approved #173 and #174 the same day, after Claude reviewed each:

- **#173** merged into `production` as `47b3c7d`, and `staging` was synced as `ffdec34`. Vitest
  5 matches `coverage.include` exactly, so the coverage report had stopped measuring the social
  card, the one component in the domain layer. #176 restored it in `staging` (`c6c4a2f`).
- **#174** merged into `production` as `e9aac9d`, and `staging` was synced as `fb8eb09`.

Both change development dependencies only. Each sync was pushed after the full gate passed on
its tree.

### Not checked by Claude

- The staging Preview, which Randi reviewed through his Vercel account before approving the
  merge.
- The new names with a real screen reader. For the check above, Playwright and axe-core read
  them in Chromium. The end-to-end suite asserts them in Chromium, Firefox and WebKit.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-12-08 — promotion: the record of #172 and the coverage pattern (no change to the site)

| | |
|---|---|
| Promoted | `staging` (`19e9289`) to `production` as `b277305`, through #177 |
| Merged | By Claude on 2026-12-08 at 22:30 (UTC+7), after Randi's Staging Preview review. He wrote "Preview reviewed, approved. merge #177 and sync staging" |
| Tree | `3e9c471`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | Unchanged. Two documentation files, and the coverage configuration, which only `npm run test:coverage` reads |
| Purpose | Take the record of the promotion #172 and the coverage pattern to `production`, the repository's default branch, where readers see the documents. Randi asked for this promotion on 2026-12-08. Like #158 (DEC-086), it carries maintenance only, which DEC-079 otherwise holds for the next approved improvements |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #176 | The coverage report measures the social card again. Vitest 5 matches the coverage patterns exactly, so the domain layer's pattern now names `.tsx` files too | `c6c4a2f` |
| #175 | Records: the promotion #172, its sync, and the Dependabot updates #173 and #174 that followed it. The backlog's lines for #162 and #172 | `19e9289` |

#173 and #174, two Dependabot updates, were already in production: they were merged there on
2026-12-08.

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted after a clean
  `npm ci`, passed:
  - `check`: 38 test files with 553 tests passed, and the build succeeded;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite: 395 passed, 4 skipped, each engine in two halves with one worker;
  - `audit:prod`: 0 vulnerabilities. `npm ci` reported 0 across all dependencies.
- **CI.** On #177 (run 48064271135, `19e9289`) and on `b277305` (run 48094494311), `quality`,
  `audit` and `e2e` passed, with 553 tests, and 395 passed and 4 skipped. CodeQL passed.
- **A confidentiality scan.** It covered the 124 lines the promotion added, and the commit
  messages since the previous promotion's sync. It found none of the names and numbers it looks
  for. On the lines #115 removed it found 37.
- **The build is the same as production's.** Production's tree (`e9aac9d`) and the promoted
  tree, each built from a clean `.next` with the same `SITE_URL`, gave the same 206 files under
  `.next/static` and `.next/server/app`, byte for byte once the build ID is set aside. They are
  every route's HTML and payload, Not Found included, every script, the stylesheet, the fonts,
  the social cards, `robots.txt` and the sitemap. Built again with Next's build cache, each tree
  gave the same 206 files. The next section says why this was needed.
- **Production serves the same site as the gated build.** The comparison written for the
  previous promotion read both at 1280 px and at 360 px: all 81 comparisons matched, the whole
  accessibility tree included. With one character of the home page's text changed, 1 of 81
  failed.

### A documentation change can change the site

`src/app/globals.css` imports Tailwind without naming its sources. Tailwind therefore reads
every file git does not ignore, `docs/` included, and writes a rule for each class name it
recognises. A documentation-only change can change the site's stylesheet.

The break test: one class name in Tailwind's notation, a top margin of 13.37 px, was added to
this file and the tree was built again. 48 of the 206 files differed: the stylesheet, which
gained exactly that one rule and so took a new name, and the 47 files that name it, the routes'
HTML, payloads and manifests.

"Nothing changes on the site" is therefore a claim to check for a documentation-only promotion,
not one to assume. This promotion checked it by comparing builds. The release checklist does
not ask for that comparison.

### Production verification

The Production deployment succeeded 23 seconds after the merge. Since the build did not change,
the checks would also pass against the previous deployment. The build ID in production's pages
had changed by the first check, and it stayed the same through both runs, so they read the new
deployment. The checks ran at 22:32 and again at 22:33 (UTC+7), with the same results:

| Check | Result |
|---|---|
| `npm run smoke:live` | 29 of 29 |
| The comparison of production with the gated build, the whole accessibility tree included | 81 of 81 |

The Smoke Check workflow ran after the Production deployment (run 48094580755) and passed.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `aa20f23`, a merge commit
with no file changes. Its tree is `3e9c471`, the tree the release gate passed on, so it was
pushed without running the gate again. CI on the push (run 48094587491) passed: `quality`
with 553 tests, `audit`, and `e2e` with 395 passed and 4 skipped.

### Not checked by Claude

- The staging Preview, which Randi reviewed through his Vercel account before approving the
  merge.
- The build Vercel made, file by file. The builds were compared on this machine, and production
  by what it serves.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-12-09 — promotion: the record of #177 and the build comparison (no change to the site)

| | |
|---|---|
| Promoted | `staging` (`58fd2e9`) to `production` as `e9baf29`, through #181 |
| Merged | By Claude on 2026-12-09 at 10:08 (UTC+7), after Randi's Staging Preview review. He wrote "Preview reviewed, approved. merge #181 and sync staging" |
| Tree | `c2d4bd6`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | Unchanged. Documentation, and a tool that runs only when someone runs `npm run compare:builds` |
| Purpose | Take the record of the promotion #177 and the build comparison to `production`, the repository's default branch, where readers see the documents. Randi asked for this promotion on 2026-12-09. Like #158 (DEC-086) and #177, it carries maintenance only, which DEC-079 otherwise holds for the next approved improvements |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #179 | The release checklist's promotion step 4 and its section "When nothing on the site should change": a promotion of documentation, tests or tooling shows that its build is the same as production's. `npm run compare:builds` makes the comparison (`scripts/compare-builds.ts`, `src/domain/deployment/build-comparison.ts`), with 7 unit tests | `58fd2e9` |
| #178 | Records: the promotion #177 and its sync, and the finding that a documentation change can change the stylesheet. The backlog's line for #177 | `cd8b853` |

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted, passed. Instead of a
  fresh `npm ci`, `node_modules` was checked against the tree's lockfile: all 562 installed
  packages matched by version and integrity, none missing and none extra.
  - `check`: 39 test files with 560 tests passed, and the build succeeded. Two steps needed a
    second run, both for reasons outside the tree:
    - The unit tests first ran 36 files with 493 tests, all passing, but 3 files never started:
      their workers timed out while the machine was busy. Run again with one worker, all 39
      files and 560 tests passed.
    - Lint first ran with `.claude/worktrees/` left out. Another session's worktree sat inside
      the checkout, where git ignores it, and `eslint .` linted the build output there. Once
      that output was gone, `npm run lint` ran as defined and passed.
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite: 395 passed, 4 skipped, each engine in two halves with one worker.
    Before and after each half, the server on port 3000 was checked to serve this build, since
    another session on the machine used that port;
  - `audit:prod`: 0 vulnerabilities.
- **CI.** On #181 (run 48165640706, `58fd2e9`) and on `e9baf29` (run 48218565675), `quality`,
  `audit` and `e2e` passed, with 560 tests, and 395 passed and 4 skipped. CodeQL passed on #181.
- **A confidentiality scan.** It covered the 467 lines the promotion added, and the commit
  messages since the previous promotion's sync. It found none of the names and numbers it looks
  for. On the lines #115 removed it found 37.
- **The build is the same as production's, checked with the tool the promotion carries.**
  Production's tree (`b277305`) and the promoted tree, each built from a clean `.next` with the
  same `SITE_URL`, gave the same 206 files under `.next/static` and `.next/server/app`, byte for
  byte once the build ID is set aside: `npm run compare:builds -- compare` exited 0. The
  previous promotion's break test was repeated with the tool. With one class name in Tailwind's
  notation, a top margin of 13.37 px, added to this file, a third build differed: the
  stylesheet took a new name, and 47 files that name it changed with it, the seven routes' HTML
  and payloads (35), their client-reference manifests (6) and their trace files (6). The
  comparison exited 1. The class name was never committed.
- **Production serves the same site as the gated build.** The comparison written for the
  promotion #172 read both at 1280 px and at 360 px. The first reading of the gated build
  differed from production in one of 81 comparisons, the home page's header as pixels at
  1280 px. A second reading of the same build differed from the first in exactly that
  comparison and matched production in all 81, and production read twice matched itself. With
  one character of the home page's text changed, that comparison failed.

### Production verification

The Production deployment succeeded 23 seconds after the merge. The build is the same as the
previous one, so the checks would also pass against the previous deployment. The build ID in
production's pages changed from `8piNZRtomT7vK5LqytE7_` to `bnwuRXYhtGaWLikNPhhIh` within about a
minute of the merge, and it was the same before and after each reading, so the checks read the
new deployment. They ran from 10:09 to 10:11 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live` | 29 of 29 |
| The comparison of production with the gated build, the whole accessibility tree included, read twice | 81 of 81, both times |
| The same comparison of production before the merge with production after it | 81 of 81 |
| With one character of the home page's text changed | 80 of 81: exactly that comparison failed |

The Smoke Check workflow ran after the Production deployment (run 48218613866) and passed.

### The merge commit's title

The title given to GitHub for the squash commit left out the pull request's number, and GitHub
adds none when a title is given. Every other pull request merged into `production` gives its
number in the commit's title; `e9baf29` does not. A pushed commit on `production` is never
amended, so it stays that way. GitHub still links `e9baf29` to #181.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `aacf1b7`, a merge commit
with no file changes. Its tree is `c2d4bd6`, the tree the release gate passed on, so it was
pushed without running the gate again. CI on the push (run 48218696443) passed: `quality`
with 560 tests, `audit`, and `e2e` with 395 passed and 4 skipped.

### Held while the promotion was open

#180, which limits the files Tailwind reads for class names to `src/`, was ready while the
promotion was open. It was held until the promotion had merged and `staging` had been synced:
the promotion's head was `staging` itself, so a merge there would have changed the promotion
after its release gate. #180 changes the stylesheet, so it is not part of this promotion. It
merged into `staging` after the sync, at 10:19 (UTC+7), as `751efb2`, and goes to `production`
with a later promotion.

### Not checked by Claude

- The staging Preview, which Randi reviewed through his Vercel account before approving the
  merge.
- The build Vercel made, file by file. The builds were compared on this machine, and production
  by what it serves.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-12-09 — promotion: Tailwind reads src/ only, and the record of #181 (no visible change)

| | |
|---|---|
| Promoted | `staging` (`af7712c`) to `production` as `063d118`, through #183 |
| Merged | By Claude on 2026-12-09 at 12:50 (UTC+7), after Randi's Staging Preview review. He wrote "Preview reviewed, approved. merge #183 and sync staging" |
| Tree | `c6cea08`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | Unchanged. The stylesheet lost nine rules that no element uses |
| Purpose | Take #180 to `production`, so that a change to documentation or tests can no longer change the site's stylesheet, with the record of the promotion #181. Randi asked for this promotion on 2026-12-09. Like #158 (DEC-086), #177 and #181, it carries maintenance only, which DEC-079 otherwise holds for the next approved improvements |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #180 | `src/app/globals.css` names `src/` as Tailwind's only source, so Tailwind no longer reads `docs/`, `tests/` or the other files git tracks for class names. A test asks Tailwind where it reads. The release checklist's build comparison moves its break test into `src/` | `751efb2` |
| #182 | Records: the promotion #181, and the backlog's line for it | `af7712c` |

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted, passed. `npm ls`
  found nothing missing, invalid or extraneous, and no package file differed from
  `production`'s:
  - `check`: 40 test files with 562 tests passed, and the build succeeded;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite: 395 passed, 4 skipped, each engine in two halves with one worker.
    Before and after each half, the server on port 3000 was checked to serve this build;
  - `audit:prod`: 0 vulnerabilities.
- **CI.** On #183 (run 48236616567, `af7712c`) and on `063d118` (run 48239058604), `quality`,
  `audit` and `e2e` passed, with 562 tests, and 395 passed and 4 skipped. CodeQL passed on #183.
- **A confidentiality scan.** It covered the 217 lines the promotion added, and the commit
  messages since the previous promotion's sync. It found none of the names and numbers it looks
  for. On the lines #115 removed it found 37.

### What the build changed

This promotion changed the stylesheet, so the comparison of builds was expected to differ, and
was used to show where. Production's tree (`e9baf29`) and the promoted tree were each built from
a clean `.next` with the same `SITE_URL`. `npm run compare:builds` found 153 of the 206 files
identical, 52 different, and the stylesheet renamed. Each of the 52 was then read in both
builds, with the build ID and the stylesheet's name set aside:

| Files | What differed |
|---|---|
| 41 | Nothing else: each route's HTML and payloads (35), and the client manifests (6) |
| 11 | Trace files, which are not served: the hash they keep of `src/app/globals.css`, which #180 edits, and in the six page traces the hash of the page's client manifest |
| 1 | The stylesheet: 44,383 → 43,415 bytes |

With one character of the home page's HTML changed, that file became the one other difference.
Each tree built twice gave the same 206 files, so the differences came from the trees.

The stylesheet went from 512 rules to 499. The 14 that left are all for the nine utilities #180
lists: `blur`, `collapse`, `container` with its five breakpoints, `contents`, `lg:grid-cols-3`,
`min-w-11`, `ring`, `shadow` and `text-wrap`. `.shadow-sm`, which the minifier had merged with
`.shadow`, stands alone with the same declarations. The other 469 rules are the same,
declaration for declaration and in the same order. With `blur` left out of the removed set, the
check found 101 mismatches.

### Nothing visible changed

- **The builds.** Production's tree and the promoted tree, each served locally by `next start`,
  were read in Chromium on all seven public routes, Not Found included, at 1280 and 360 px with
  reduced motion: a full-page screenshot, and the computed style of every element and of its
  `::before` and `::after`. All 43 checks matched: the 14 screenshots byte for byte, and the
  styles of all 3,862 elements. No element carried any of the nine classes, not even in
  production's build, which still had their rules. With one element's style and one screenshot
  changed, exactly those 2 checks failed.
- **Production before the merge.** The comparison used for the previous promotions matched the
  gated build in all 81 comparisons, read twice. Live production's full-page screenshots matched
  the gated build's on all 14 pages, and so did its computed styles, except in markup that is
  not displayed, on four routes: Vercel's pages order the head's metadata differently and have
  two fewer `<script>` elements at the end of `<body>`. Live production showed the same
  difference against its own tree served locally, so it comes from the hosting.

### Production verification

The Production deployment succeeded 24 seconds after the merge, and the build ID in production's
pages changed from `bnwuRXYhtGaWLikNPhhIh` to `LE2sOdmd_9lLfABWag_tf` within 28 seconds. It was
the same before and after each reading. The checks ran from 12:51 to 12:57 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live` | 29 of 29 |
| The stylesheet production served before the merge against the one it serves after, rule by rule | Exactly the 14 rules above left, and `.shadow-sm` stands alone. The other 469 are the same, in the same order |
| Production before the merge against production after it: the screenshots and the computed style of every element, read twice | 43 of 43, both times. Only the stylesheet's name differs |
| The comparison of production with the gated build, the whole accessibility tree included, read three times | 81 of 81 in the second and third readings. The first, right after the deployment, differed in the home page's header pixels at both widths (79 of 81) |

The stylesheet production serves is the gated build's apart from the names of the font files it
links, which Vercel names differently from a local build. The stylesheet it served before the
merge differed from a local build of its tree in the same way.

The Smoke Check workflow ran after the Production deployment (run 48239109164) and passed.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `b4fe730`, a merge commit
with no file changes. Its tree is `c6cea08`, the tree the release gate passed on, so it was
pushed without running the gate again. CI on the push (run 48239938788) passed: `quality`
with 562 tests, `audit`, and `e2e` with 395 passed and 4 skipped.

### Not checked by Claude

- The staging Preview, which Randi reviewed through his Vercel account before approving the
  merge.
- The pages in Firefox and WebKit, and at other widths, screenshot for screenshot. The
  end-to-end suite ran in all three engines. No element carries any of the nine classes, so no
  engine or width can show their absence; that is reasoning, not a reading.
- PageSpeed (release checklist step 8). The stylesheet shrank by 968 bytes, and nothing else
  changed.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-12-09 — promotion: the record of #183 (no change to the site)

| | |
|---|---|
| Promoted | `staging` (`a521c8d`) to `production` as `7059149`, through #185 |
| Merged | By Claude on 2026-12-09 at 17:01 (UTC+7), after Randi's Staging Preview review. He wrote "Preview reviewed, approved. merge #185 and sync staging" |
| Tree | `f569332`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | Unchanged. Two documentation files only |
| Purpose | Take the record of the promotion #183 to `production`, the repository's default branch, where readers see the documents. Randi asked for this promotion on 2026-12-09. Like #158 (DEC-086), #177, #181 and #183, it carries maintenance only, which DEC-079 otherwise holds for the next approved improvements |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #184 | Records: the promotion #183, and the backlog's line for it | `a521c8d` |

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted, passed. `npm ls`
  found nothing missing, invalid or extraneous, and no package file differed from
  `production`'s:
  - `check`: 40 test files with 562 tests passed, and the build succeeded;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite: 395 passed, 4 skipped, each engine in two halves with one worker.
    Before and after each half, the server on port 3000 was checked to serve this build. One
    test passed only when run again. In the first Firefox half, the accessibility scan of the
    home page reached Playwright's 30-second test timeout while the machine was busy, and
    reported no violation. Run again against the same server, it passed, with the five other
    page scans defined on the same line;
  - `audit:prod`: 0 vulnerabilities.
- **CI.** On #185 (run 48269820939, `a521c8d`) and on `7059149` (run 48276795117), `quality`,
  `audit` and `e2e` passed, with 562 tests, and 395 passed and 4 skipped. CodeQL passed on #185.
- **A confidentiality scan.** It covered the 116 lines the promotion added, and the commit
  messages since the previous promotion's head (`af7712c`). It found none of the names and
  numbers it looks for. On the lines #115 removed it found 37.
- **The build is the same as production's.** Production's tree (`063d118`) and the promoted
  tree, each built from a clean `.next` with the same `SITE_URL`, gave the same 206 files under
  `.next/static` and `.next/server/app`, byte for byte once the build ID is set aside:
  `npm run compare:builds -- compare` exited 0. Each tree also built the same as when it was
  last gated: production's tree as for #183, and the promoted tree as for #184.
- **The comparison's break test, planted in `src/`.** Since #180, Tailwind reads class names
  from `src/` only, so the break test now plants its class name there. With a top margin of
  13.37 px, in Tailwind's notation, added to a comment in `src/lib/environment.ts`, a third
  build differed: the stylesheet took a new name and gained exactly that one rule, and 47 files
  that name it changed with it, the seven routes' HTML and payloads (35), their
  client-reference manifests (6) and their trace files (6). The comparison exited 1. The
  comment was never committed. The gated build was set aside for the break test and put back,
  and it still matched its snapshot.
- **Production serves the same site as the gated build.** The comparison used for the previous
  promotions read both at 1280 px and at 360 px: all 81 comparisons matched, the whole
  accessibility tree included. With one character of the home page's text changed, 1 of 81
  failed. Production then served build `LE2sOdmd_9lLfABWag_tf`.

### Production verification

The Production deployment succeeded 22 seconds after the merge. The build is the same as the
previous one, so the checks would also pass against the previous deployment. The build ID in
production's pages had changed from `LE2sOdmd_9lLfABWag_tf` to `KbcFxCC4V0zc80TNtzmdH` when it
was first read, 45 seconds after the merge, and it was the same before each of the two
readings, so the checks read the new deployment. They ran from 17:02 to 17:03 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live` | 29 of 29 |
| The comparison of production with the gated build, the whole accessibility tree included, read twice | 81 of 81, both times |
| The same comparison of production before the merge with production after it | 81 of 81 |
| With one character of the home page's text changed | 80 of 81: exactly that comparison failed |

The Smoke Check workflow ran after the Production deployment (run 48276860579) and passed.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `2c57328`, a merge commit
with no file changes. Its tree is `f569332`, the tree the release gate passed on, so it was
pushed without running the gate again. CI on the push (run 48276897162) passed: `quality`
with 562 tests, `audit`, and `e2e` with 395 passed and 4 skipped.

### Not checked by Claude

- The staging Preview, which Randi reviewed through his Vercel account before approving the
  merge.
- The build Vercel made, file by file. The builds were compared on this machine, and production
  by what it serves.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-12-09 — promotion: the record of #185 (no change to the site)

| | |
|---|---|
| Promoted | `staging` (`4e8b411`) to `production` as `3335d81`, through #187 |
| Merged | By Claude on 2026-12-09 at 22:15 (UTC+7), after Randi's Staging Preview review. He wrote "Preview reviewed, approved. merge #187 and sync staging" |
| Tree | `0611884`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | Unchanged. Two documentation files only |
| Purpose | Take the record of the promotion #185 to `production`, the repository's default branch, where readers see the documents. Randi asked for this promotion on 2026-12-09. Like #158 (DEC-086), #177, #181, #183 and #185, it carries maintenance only, which DEC-079 otherwise holds for the next approved improvements |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #186 | Records: the promotion #185, and the backlog's line for it | `4e8b411` |

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted, passed. `npm ls`
  found nothing missing, invalid or extraneous, and no package file differed from
  `production`'s:
  - `check`: 40 test files with 562 tests passed, and the build succeeded;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite: 395 passed, 4 skipped, each engine in two halves with one worker.
    Before and after each half, the server on port 3000 was checked to serve this build;
  - `audit:prod`: 0 vulnerabilities.
- **CI.** On #187 (run 48329501800, `4e8b411`) and on `3335d81` (run 48334079915), `quality`,
  `audit` and `e2e` passed, with 562 tests, and 395 passed and 4 skipped. CodeQL passed on #187.
- **A confidentiality scan.** It covered the 90 lines the promotion added, and the commit
  messages since the previous promotion's head (`a521c8d`). It found none of the names and
  numbers it looks for. On the lines #115 removed it found 37.
- **The build is the same as production's.** Production's tree (`7059149`) and the promoted
  tree, each built from a clean `.next` with the same `SITE_URL`, gave the same 206 files under
  `.next/static` and `.next/server/app`, byte for byte once the build ID is set aside:
  `npm run compare:builds -- compare` exited 0. Each tree also built the same as when it was
  last gated: production's tree as for #185, and the promoted tree as for #186.
- **The comparison's break test, planted in `src/` as for #185.** With a top margin of
  13.37 px, in Tailwind's notation, added to a comment in `src/lib/environment.ts`, a third
  build differed: the stylesheet took a new name and gained exactly that one rule, 36 bytes,
  with nothing else in it changed, and 47 files that name it changed with it, the seven routes'
  HTML and payloads (35), their client-reference manifests (6) and their trace files (6). The
  comparison exited 1. The break build was made twice: the first check of the stylesheet's
  content searched for a wrongly escaped string and found nothing, and that build had already
  been deleted. The same files changed both times. The comment was never committed. The gated
  build was set aside for the break test and put back, and it still matched its snapshot.
- **Production serves the same site as the gated build.** The comparison used for the previous
  promotions read both at 1280 px and at 360 px: all 81 comparisons matched, the whole
  accessibility tree included. With one character of the home page's text changed, 1 of 81
  failed. Production then served build `KbcFxCC4V0zc80TNtzmdH`.

### Production verification

The Production deployment succeeded 22 seconds after the merge. The build is the same as the
previous one, so the checks would also pass against the previous deployment. The build ID in
production's pages had changed from `KbcFxCC4V0zc80TNtzmdH` to `uAH9SdWIdWPrSzHcEvvNG` when it
was first read, 42 seconds after the merge, and it was the same before and after each reading,
so the checks read the new deployment. They ran from 22:16 to 22:18 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live` | 29 of 29 |
| The comparison of production with the gated build, the whole accessibility tree included, read three times | 81 of 81 in the second reading. The first and the third each differed in one comparison, the home page's header as pixels: at 360 px in the first, at 1280 px in the third |
| The three readings compared with each other, all of the same build | The first and second differ in exactly the header at 360 px, and the second and third in exactly the header at 1280 px |
| The same comparison of production before the merge with production after it | 81 of 81 |
| With one character of the home page's text changed | 80 of 81: exactly that comparison failed |

Every other comparison matched in all three readings. The readings of one build differ from
each other in the same places, so the header's pixels varied with the reading, not with the
build. The same comparison has varied this way before: in the gated build's first reading for
#181, and in production's first reading after #183.

The Smoke Check workflow ran after the Production deployment (run 48334161098) and passed.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `19d79ab`, a merge commit
with no file changes. Its tree is `0611884`, the tree the release gate passed on, so it was
pushed without running the gate again. CI on the push (run 48334217403) passed: `quality`
with 562 tests, `audit`, and `e2e` with 394 passed, 1 flaky and 4 skipped. The flaky test, in
WebKit, opens three pages in turn and checks that none carries `noindex`. On its first attempt
the first two passed, and the third did not finish loading within the test's 30-second limit,
so it went unchecked. The retry checked all three and passed in under a second. Of the 25 CI
runs up to and including this one, it is the only one with a flaky test, and the same tree ran
without one in four other CI runs.

### Not checked by Claude

- The staging Preview, which Randi reviewed through his Vercel account before approving the
  merge.
- The build Vercel made, file by file. The builds were compared on this machine, and production
  by what it serves.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-12-10 — promotion: the record of #187 (no change to the site)

| | |
|---|---|
| Promoted | `staging` (`3e2da68`) to `production` as `866b91b`, through #189 |
| Merged | By Claude on 2026-12-10 at 13:04 (UTC+7), after Randi's Staging Preview review. Asked whether he had reviewed the staging Preview and approved the merge, he chose "Reviewed, merge #189" |
| Tree | `ad06d67`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | Unchanged. Two documentation files only |
| Purpose | Take the record of the promotion #187 to `production`, the repository's default branch, where readers see the documents. Randi asked for this promotion on 2026-12-10. Like #158 (DEC-086), #177, #181, #183, #185 and #187, it carries maintenance only, which DEC-079 otherwise holds for the next approved improvements |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #188 | Records: the promotion #187, and the backlog's line for it | `3e2da68` |

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted, passed. `npm ls`
  found nothing missing, invalid or extraneous, and no package file differed from
  `production`'s:
  - `check`: 40 test files with 562 tests passed, and the build succeeded;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite: 395 passed, 4 skipped, each engine in two halves with one worker.
    Before and after each half, the server on port 3000 was checked to serve this build;
  - `audit:prod`: 0 vulnerabilities.
- **CI.** On #189 (run 48363439213, `3e2da68`) and on `866b91b` (run 48484399581), `quality`,
  `audit` and `e2e` passed, with 562 tests, and 395 passed and 4 skipped. CodeQL passed on #189.
- **A confidentiality scan.** It covered the 98 lines the promotion added, and the commit
  messages since the previous promotion's head (`4e8b411`). It found none of the names and
  numbers it looks for. On the lines #115 removed it found 37.
- **The build is the same as production's.** Production's tree (`3335d81`) and the promoted
  tree, each built from a clean `.next` with the same `SITE_URL`, gave the same 206 files under
  `.next/static` and `.next/server/app`, byte for byte once the build ID is set aside:
  `npm run compare:builds -- compare` exited 0. Each tree also built the same as when it was
  last gated: production's tree as for #187, and the promoted tree as for #188.
- **The comparison's break test, planted in `src/` as for #185 and #187.** With a top margin of
  13.37 px, in Tailwind's notation, added to a comment in `src/lib/environment.ts`, a third
  build differed: the stylesheet took a new name and gained exactly that one rule, 36 bytes,
  with nothing else in it changed, and 47 files that name it changed with it, the seven routes'
  HTML and payloads (35), their client-reference manifests (6) and their trace files (6). The
  comparison exited 1. The comment was never committed. The gated build was set aside for the
  break test and put back, and it still matched its snapshot.
- **Production serves the same site as the gated build.** The comparison used for the previous
  promotions read both at 1280 px and at 360 px: all 81 comparisons matched, the whole
  accessibility tree included. With one character of the home page's text changed, 1 of 81
  failed. Production then served build `uAH9SdWIdWPrSzHcEvvNG`.

### Production verification

The Production deployment succeeded 22 seconds after the merge. The build is the same as the
previous one, so the checks would also pass against the previous deployment. The build ID in
production's pages had changed from `uAH9SdWIdWPrSzHcEvvNG` to `_-rmPwzia--BmRmC-VWiN` when it
was first read, about 30 seconds after the merge, and it was the same before each reading and
after the last, so the checks read the new deployment. They ran from 13:05 to 13:07 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live` | 29 of 29 |
| The comparison of production with the gated build, the whole accessibility tree included, read three times | 81 of 81, each time |
| The three readings compared with each other, the first with the second and the second with the third | 81 of 81, both times |
| The same comparison of production before the merge with production after it | 81 of 81 |
| With one character of the home page's text changed | 80 of 81: exactly that comparison failed |

The home page's header matched as pixels in all three readings. After #187 it had differed in
two readings of three, at one width each.

The Smoke Check workflow ran after the Production deployment (run 48484446422) and passed.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `6c81973`, a merge commit
with no file changes. Its tree is `ad06d67`, the tree the release gate passed on, so it was
pushed without running the gate again. CI on the push (run 48484456241) passed: `quality`
with 562 tests, `audit`, and `e2e` with 395 passed and 4 skipped. No test needed a retry.

### Not checked by Claude

- The staging Preview, which Randi reviewed through his Vercel account before approving the
  merge.
- The build Vercel made, file by file. The builds were compared on this machine, and production
  by what it serves.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-12-10 — promotion: the record of #189 (no change to the site)

| | |
|---|---|
| Promoted | `staging` (`2a5cf58`) to `production` as `7b66f01`, through #191 |
| Merged | By Claude on 2026-12-10 at 22:26 (UTC+7), after Randi's Staging Preview review. Asked whether he had reviewed the staging Preview and approved the merge, he chose "Reviewed, merge #191" |
| Tree | `f2dc1b5`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | Unchanged. Two documentation files only |
| Purpose | Take the record of the promotion #189 to `production`, the repository's default branch, where readers see the documents. Randi asked for this promotion on 2026-12-10. Like #158 (DEC-086), #177, #181, #183, #185, #187 and #189, it carries maintenance only, which DEC-079 otherwise holds for the next approved improvements |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #190 | Records: the promotion #189, and the backlog's line for it | `2a5cf58` |

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted, passed. `npm ls`
  found nothing missing, invalid or extraneous, and no package file differed from
  `production`'s:
  - `check`: 40 test files with 562 tests passed, and the build succeeded;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite: 395 passed, 4 skipped, each engine in two halves with one worker.
    Before and after each half and each re-run, the server on port 3000 was checked to serve
    this build. Four tests passed only when run again. The first Firefox half took 11.8
    minutes instead of about 2.5, and the machine was at 94–100% CPU when read near its end
    and just after it. Four tests reached Playwright's 30-second test timeout while the
    browser was opening or closing a page, or running the scan: the accessibility scans of
    Home and Backend, and two tests of changing between the modes. None reported a failure of
    what it checks. Run again against the same server, the two mode tests passed and the two
    scans timed out again. Run a second time, after the second Firefox half had passed at
    about its usual speed, the six page scans defined on the same line all passed;
  - `audit:prod`: 0 vulnerabilities.
- **CI.** On #191 (run 48551512292, `2a5cf58`) and on `7b66f01` (run 48580452429), `quality`,
  `audit` and `e2e` passed, with 562 tests, and 395 passed and 4 skipped. On #191, the first
  attempt to install the browsers ran out of time and the second succeeded. CodeQL passed on
  #191.
- **A confidentiality scan.** It covered the 89 lines the promotion added, and the commit
  messages since the previous promotion's head (`3e2da68`). It found none of the names and
  numbers it looks for. On the lines #115 removed it found 37.
- **The build is the same as production's.** Production's tree (`866b91b`) and the promoted
  tree, each built from a clean `.next` with the same `SITE_URL`, gave the same 206 files under
  `.next/static` and `.next/server/app`, byte for byte once the build ID is set aside:
  `npm run compare:builds -- compare` exited 0. Each tree also built the same as when it was
  last gated: production's tree as for #189, and the promoted tree as for #190.
- **The comparison's break test, planted in `src/` as for #185, #187 and #189.** With a top
  margin of 13.37 px, in Tailwind's notation, added to a comment in `src/lib/environment.ts`, a
  third build differed: the stylesheet took a new name and gained exactly that one rule, 36
  bytes, with nothing else in it changed, and 47 files that name it changed with it, the seven
  routes' HTML and payloads (35), their client-reference manifests (6) and their trace files
  (6). The comparison exited 1. The comment was never committed. The gated build was set aside
  for the break test and put back, and it still matched its snapshot.
- **Production serves the same site as the gated build.** The comparison used for the previous
  promotions read both at 1280 px and at 360 px: all 81 comparisons matched, the whole
  accessibility tree included. With one character of the home page's text changed, 1 of 81
  failed. Production then served build `_-rmPwzia--BmRmC-VWiN`.

### Production verification

The Production deployment succeeded about 40 seconds after the merge. The build is the same as
the previous one, so the checks would also pass against the previous deployment. The build ID
in production's pages was still `_-rmPwzia--BmRmC-VWiN` 28 seconds after the merge, and had
changed to `l9RM3HnsXo81BHqVWkGPL` when read again, 53 seconds after it. It was the same before
each reading and after the last, so the checks read the new deployment. They ran from 22:28 to
22:30 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live` | 29 of 29 |
| The comparison of production with the gated build, the whole accessibility tree included, read three times | 81 of 81 in the second reading. The first and the third each differed in one comparison, the home page's header as pixels at 1280 px |
| The three readings compared with each other, all of the same build | The first and second differ in exactly that comparison, and so do the second and third |
| The same comparison of production before the merge with production after it | 81 of 81 against the second reading. Against the first and the third, exactly that comparison differs |
| With one character of the home page's text changed | 80 of 81 against the second reading: exactly that comparison failed. Against the third, 79 of 81: that comparison and the header's pixels |

**The header's pixels were investigated rather than read again.** The comparison's own steps
for the home page at 1280 px, repeated six times in fresh browser contexts against the new
deployment, gave the same two images as the readings: four of the one the gated build gave,
and two of the other. The page was in the same state each time: its fonts loaded, scrolled to
the top, the header 1280 by 67 pixels, nothing focused or hovered. The two images differ in 31
pixels, by at most 2 of 255 levels in a colour channel, all within a strip 9 pixels wide and 42
high. That is a difference in how the header was drawn, not in the page. Every reading saved
since #183 has one of these two images at 1280 px, and the readings that differed at that width
after #183 and #187 had the second. At 360 px, the readings that differed after #183 and #187
share one other image, which was not examined.

The Smoke Check workflow ran after the Production deployment (run 48580605288) and passed.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `7e34015`, a merge commit
with no file changes. Its tree is `f2dc1b5`, the tree the release gate passed on, so it was
pushed without running the gate again. CI on the push (run 48580537194) passed: `quality`
with 562 tests, `audit`, and `e2e` with 395 passed and 4 skipped. No test needed a retry.

### Not checked by Claude

- The staging Preview, which Randi reviewed through his Vercel account before approving the
  merge.
- The build Vercel made, file by file. The builds were compared on this machine, and production
  by what it serves.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-12-11 — promotion: the record of #191 (no change to the site)

| | |
|---|---|
| Promoted | `staging` (`8263aae`) to `production` as `0de0a89`, through #193 |
| Merged | By Claude on 2026-12-11 at 12:30 (UTC+7), after Randi's Staging Preview review. Asked whether he had reviewed the staging Preview and approved the merge, he chose "Reviewed, merge #193" |
| Tree | `6efc7f5`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | Unchanged. Two documentation files only |
| Purpose | Take the record of the promotion #191 to `production`, the repository's default branch, where readers see the documents. Randi asked for this promotion on 2026-12-11. Like #158 (DEC-086), #177, #181, #183, #185, #187, #189 and #191, it carries maintenance only, which DEC-079 otherwise holds for the next approved improvements |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #192 | Records: the promotion #191, and the backlog's line for it | `8263aae` |

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted, passed. `npm ls`
  found nothing missing, invalid or extraneous, and no package file differed from
  `production`'s:
  - `check`: 40 test files with 562 tests passed, and the build succeeded;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite: 395 passed, 4 skipped, each engine in two halves with one worker.
    Before and after each half and the re-run, the server on port 3000 was checked to serve
    this build. One test passed only when run again. The second Firefox half took 7.8 minutes
    instead of about 2.5. In it, the fast-scan test "keeps exactly one h1" for the Personal
    Developer Portfolio (`project-fast-scan.spec.ts:87`) reached Playwright's 30-second test
    timeout in its `beforeEach` hook, while Firefox was still opening the page, and Firefox
    then reported an internal error while closing the test's browser context. The test's own
    check never ran. Run again against the same server, by `file:line`, which selects that
    test for both projects it covers, both passed. Read before the suite, between the
    Chromium and Firefox halves, and after the Firefox halves, the machine had 1.55, 1.14 and
    1.59 GB of its 7.9 GB of memory free;
  - `audit:prod`: 0 vulnerabilities.
- **CI.** On #193 (run 48608467716, `8263aae`) and on `0de0a89` (run 48721139581), `quality`,
  `audit` and `e2e` passed, with 562 tests, and 395 passed and 4 skipped. No test needed a
  retry. CodeQL passed on both.
- **A confidentiality scan.** It covered the 108 lines the promotion added, and the commit
  messages since the previous promotion's head (`2a5cf58`). It found none of the names and
  numbers it looks for. On the lines #115 removed it found 37.
- **The build is the same as production's.** Production's tree (`7b66f01`) and the promoted
  tree, each built from a clean `.next` with the same `SITE_URL`, gave the same 206 files under
  `.next/static` and `.next/server/app`, byte for byte once the build ID is set aside:
  `npm run compare:builds -- compare` exited 0. Each tree also built the same as when it was
  last gated: production's tree as for #191, and the promoted tree as for #192.
- **The comparison's break test, planted in `src/` as for #185, #187, #189 and #191.** With a
  top margin of 13.37 px, in Tailwind's notation, added to a comment in
  `src/lib/environment.ts`, a third build differed: the stylesheet took a new name and gained
  exactly that one rule, 36 bytes, with nothing else in it changed, and 47 files that name it
  changed with it, the seven routes' HTML and payloads (35), their client-reference manifests
  (6) and their trace files (6). The comparison exited 1. The comment was never committed. The
  gated build was set aside for the break test and put back, and it still matched its
  snapshot.
- **Production serves the same site as the gated build.** The comparison used for the previous
  promotions read both at 1280 px and at 360 px. The first reading of the gated build differed
  from production in one comparison, the home page's header as pixels at 360 px. A second
  reading of the same build matched production in all 81 comparisons, the whole accessibility
  tree included, and the two readings of the gated build differed in exactly that comparison.
  With one character of the home page's text changed, 1 of 81 failed against the second
  reading; against the first, 2 of 81, that comparison and the header's pixels. Production
  then served build `l9RM3HnsXo81BHqVWkGPL`.

**The header's pixels at 360 px were investigated, as #191's were at 1280 px.** The
comparison's own steps for the home page at 360 px, repeated six times in fresh browser
contexts against the gated build, gave the same two images as its two readings: five of the
one production gave, and one of the other. The page was in the same state each time: its fonts
loaded, scrolled to the top, the header 360 by 119 pixels, nothing focused or hovered. The two
images differ in 31 pixels, by at most 2 of 255 levels in a colour channel, all within a strip
9 pixels wide and 42 high, at the same height as the strip found at 1280 px. This is the image
at 360 px that #191's record left unexamined, so the header differences seen at both widths
since #183 are in how the header was drawn, not in the page.

### Production verification

The Production deployment succeeded 21 seconds after the merge. The build is the same as the
previous one, so the checks would also pass against the previous deployment. The build ID in
production's pages was `l9RM3HnsXo81BHqVWkGPL` less than a minute before the merge, and had
changed to `U9-jZRFKse1SK6gmIWUiz` when read 44 to 50 seconds after it. It was the same before
each reading and after the last, so the checks read the new deployment. They ran from 12:31 to
12:33 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live` | 29 of 29 |
| The comparison of production with the gated build, the whole accessibility tree included, read three times | 81 of 81 in each reading, against the gated build's second reading. The header matched as pixels at both widths each time |
| The three readings compared with each other, all of the same build | 81 of 81: the first with the second, and the second with the third |
| The same comparison of production before the merge, read during the release gate, with production after it | 81 of 81 against each of the three readings |
| With one character of the home page's text changed | 80 of 81 against the first reading: exactly that comparison failed |

The Smoke Check workflow ran after the Production deployment (run 48721188666) and passed.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `aaca548`, a merge commit
with no file changes. Its tree is `6efc7f5`, the tree the release gate passed on, so it was
pushed without running the gate again. CI on the push (run 48721221567) passed: `quality`
with 562 tests, `audit`, and `e2e` with 395 passed and 4 skipped. No test needed a retry.

### Not checked by Claude

- The staging Preview, which Randi reviewed through his Vercel account before approving the
  merge.
- The build Vercel made, file by file. The builds were compared on this machine, and production
  by what it serves.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-12-13 — promotion: the record of #193 (no change to the site)

| | |
|---|---|
| Promoted | `staging` (`32bfb5f`) to `production` as `c0b38ca`, through #195 |
| Merged | By Claude on 2026-12-13 at 22:48 (UTC+7), after Randi's Staging Preview review. Asked whether he had reviewed the staging Preview and approved the merge, he chose "Reviewed, merge #195" |
| Tree | `07db722`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | Unchanged. Two documentation files only |
| Purpose | Take the record of the promotion #193 to `production`, the repository's default branch, where readers see the documents. Randi asked for this promotion on 2026-12-11. Like #158 (DEC-086), #177, #181, #183, #185, #187, #189, #191 and #193, it carries maintenance only, which DEC-079 otherwise holds for the next approved improvements |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #194 | Records: the promotion #193, and the backlog's line for it | `32bfb5f` |

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted, passed. `npm ls`
  found nothing missing, invalid or extraneous, and no package file differed from
  `production`'s:
  - `check`: 40 test files with 562 tests passed, and the build succeeded, though not as one
    command. Prettier, lint, the type check and content validation passed. The unit tests
    first ran 37 files with 511 tests, all passing, but 3 files never started: Vitest timed
    out waiting for their workers to respond, and `check` stopped before the build. Run again
    with one worker, all 40 files and 562 tests passed. The build then ran on its own, from a
    clean `.next`, and succeeded. The same happened in #181's gate;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite: 395 passed, 4 skipped, each engine in two halves with one worker.
    Before and after each half and the re-run, the server on port 3000 was checked to serve
    this build. Three tests passed only when run again, all in the first Firefox half, which
    took 8.7 minutes; the second took 4.1, and the other four halves 2.0 to 3.0. The
    accessibility scan of Home (`accessibility.spec.ts:118`) reached Playwright's 30-second
    test timeout. The test "keeps every chapter in the document while pinned"
    (`career-journey.spec.ts:71`) reached it in its `beforeEach` hook while the page was still
    loading, and closing its browser context timed out as well. The test "the mode pill moves
    to the new mode" (`header.spec.ts:52`) clicked Backend, and the address was still `/` when
    the assertion's 5 seconds ran out. Run again against the same server, by `file:line`, all
    eight tests those three lines define passed, the six page scans among them. Read before
    the gate, just after `check` stopped, and after the six halves, the machine had 0.58, 1.16
    and 1.92 GB of its 7.9 GB of memory free;
  - `audit:prod`: 0 vulnerabilities.
- **CI.** On #195 (run 48747777884, `32bfb5f`) and on `c0b38ca` (run 49130047053), `quality`,
  `audit` and `e2e` passed, with 562 tests, and 395 passed and 4 skipped. No test needed a
  retry. CodeQL passed on both.
- **A confidentiality scan.** It covered the 112 lines the promotion added, and the commit
  messages since the previous promotion's head (`8263aae`). It found none of the names and
  numbers it looks for. On the lines #115 removed it found 37.
- **The build is the same as production's.** Production's tree (`0de0a89`) and the promoted
  tree, each built from a clean `.next` with the same `SITE_URL`, gave the same 206 files under
  `.next/static` and `.next/server/app`, byte for byte once the build ID is set aside:
  `npm run compare:builds -- compare` exited 0. Each tree also built the same as when it was
  last gated: production's tree as for #193, and the promoted tree as for #194.
- **The comparison's break test, planted in `src/` as for #185, #187, #189, #191 and #193.**
  With a top margin of 13.37 px, in Tailwind's notation, added to a comment in
  `src/lib/environment.ts`, a third build differed: the stylesheet took a new name and gained
  exactly that one rule, 36 bytes, with nothing else in it changed, and 47 files that name it
  changed with it, the seven routes' HTML and payloads (35), their client-reference manifests
  (6) and their trace files (6). The comparison exited 1. The comment was never committed. The
  gated build was set aside for the break test and put back, and it still matched its
  snapshot.
- **Production serves the same site as the gated build.** The comparison used for the previous
  promotions read both at 1280 px and at 360 px: all 81 comparisons matched on the first
  reading, the whole accessibility tree and the header's pixels at both widths included. With
  one character of the home page's text changed, 1 of 81 failed. Production then served build
  `U9-jZRFKse1SK6gmIWUiz`.

### Production verification

The merge came two days after the release gate. Just before it, `production` and `staging` were
still at the commits the gate ran on, and production still served `U9-jZRFKse1SK6gmIWUiz`.

The Production deployment succeeded 22 seconds after the merge. The build is the same as the
previous one, so the checks would also pass against the previous deployment. The build ID in
production's pages had changed to `OwWucESqce_F38c6t8zXT` when read 41 to 45 seconds after the
merge. It was the same before each reading and after the last, so the checks read the new
deployment. They ran from 22:49 to 22:51 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live` | 29 of 29 |
| The comparison of production with the gated build, the whole accessibility tree included, read three times | 81 of 81 in the second and third readings. The first differed in one comparison, the home page's header as pixels at 1280 px |
| The three readings compared with each other, all of the same build | The first and second differ in exactly that comparison. The second and third match, 81 of 81 |
| The same comparison of production before the merge, read during the release gate, with production after it | 81 of 81 against the second and third readings. Against the first, exactly that comparison differs |
| With one character of the home page's text changed | 80 of 81 against the second reading: exactly that comparison failed. Against the first, 79 of 81: that comparison and the header's pixels |

**The header's pixels at 1280 px were an image already examined.** The first reading's
screenshot of the header has the same SHA-256 as those of the first and third readings after
#191, the image that record compared with the gated build's: the two differ in 31 pixels, by at
most 2 of 255 levels in a colour channel. The second and third readings had the gated build's
image.

The Smoke Check workflow ran after the Production deployment (run 49130082253) and passed.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `84bf8f1`, a merge commit
with no file changes. Its tree is `07db722`, the tree the release gate passed on, so it was
pushed without running the gate again. CI on the push (run 49130091408) passed: `quality`
with 562 tests, `audit`, and `e2e` with 395 passed and 4 skipped. No test needed a retry.

### Not checked by Claude

- The staging Preview, which Randi reviewed through his Vercel account before approving the
  merge.
- The build Vercel made, file by file. The builds were compared on this machine, and production
  by what it serves.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-12-18 — promotion: the record of #195 and the semver fix (no change to the site)

| | |
|---|---|
| Promoted | `staging` (`7972918`) to `production` as `8f7d3d1`, through #200 |
| Merged | By Claude on 2026-12-18 at 15:23 (UTC+7), after Randi's Staging Preview review. He wrote "reviewed, merge #200" |
| Tree | `afa3f87`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | Unchanged. Two documentation files, and two development-only entries of the lockfile |
| Purpose | Take the record of the promotion #195 to `production`, the repository's default branch, where readers see the documents, and with it the fix for a `semver` advisory. On 2026-12-17, asked whether to prepare this promotion once CI on `staging` passed, Randi answered "continue". Like #158 (DEC-086), #177, #181, #183, #185, #187, #189, #191, #193 and #195, it carries maintenance only, which DEC-079 otherwise holds for the next approved improvements |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #198 | Records: the promotion #195, and the backlog's line for it | `166d984` |
| #199 | Dependencies: `semver` 6.3.1 → 6.3.2 and 7.8.5 → 7.8.6 in `package-lock.json`, the two development-only copies that GHSA-rfgr-cjwv-66j6 affects. No `package.json` changed | `7972918` |

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted, passed.
  `node_modules` matched `staging`'s lockfile, 562 packages by version and checksum; the 125
  entries not installed are all optional, builds for other platforms and WebAssembly fallbacks:
  - `check`: as one command, from a clean `.next`. Prettier, lint, the type check and content
    validation passed, 40 test files with 562 tests passed, and the build succeeded;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite: 395 passed, 4 skipped, each engine in two halves with one worker.
    Before and after each half and the re-run, the server on port 3000 was checked to serve
    this build. One test passed only when run again: in the first Firefox half, the
    accessibility scan of Home (`accessibility.spec.ts:118`) reached Playwright's 30-second
    test timeout without reporting a violation. When that half started, the CPU read 85%, with
    1.62 GB of the machine's 7.9 GB of memory free. Run again against the same server, by
    `file:line`, all six scans that line defines passed, Home in 7.9 seconds. The six halves
    took 1.8 to 3.6 minutes;
  - `audit:prod`: 0 vulnerabilities.
- **CI.** On `staging` at `7972918` (run 50088716074), on #200 (run 50103039980) and on
  `8f7d3d1` (run 50256283280), `quality`, `audit` and `e2e` passed, with 562 tests, and 395
  passed and 4 skipped. No test needed a retry. On #200, the end-to-end job's first attempt to
  install the browsers ran out of its 270 seconds while downloading system packages, and the
  second succeeded. In all three, `audit`'s `npm ci` found 0 vulnerabilities, where a fresh
  install of `production`'s previous lockfile had reported the advisory on 2026-12-17. CodeQL
  passed on #200 and on `8f7d3d1`.
- **A confidentiality scan.** It covered the 120 lines the promotion added, and the commit
  messages since the previous promotion's head (`32bfb5f`). It found none of the names and
  numbers it looks for. On the lines #115 removed it found 37.
- **The site's pages and assets are the same as production's build.** Production's tree
  (`c0b38ca`) was built in a temporary worktree beside the repository, after `npm ci` from its
  own lockfile, and the promoted tree in the repository's checkout, each from a clean `.next`
  with the same `SITE_URL`. 194 of the 206 files under `.next/static` and `.next/server/app`
  were the same, byte for byte once the build ID is set aside: every route's HTML and payload,
  every script, the stylesheet, the fonts, the social cards, `robots.txt` and the sitemap. The
  other 12 are server trace files (`.nft.json`), which list the files a server route may load,
  with a content hash for each. Each lists the same files in the same order as production's,
  and differs in one hash: that of `node_modules/semver/package.json`, the top-level copy #199
  moved from 6.3.1 to 6.3.2, whose code no trace lists. So `npm run compare:builds -- compare`
  exited 1, where the release checklist's "When nothing on the site should change" asks for 0;
  #200 said why before the merge. Each tree also built the same as when it was last gated:
  production's tree as for #195, and the promoted tree as for #199. A worktree build of
  `staging`'s previous tree had matched the checkout's build of it for #198, all 206 files, so
  the folder does not change a build.
- **The comparison's break test, planted in `src/` as for #185, #187, #189, #191, #193 and
  #195.** With a top margin of 13.37 px, in Tailwind's notation, added to a comment in
  `src/lib/environment.ts`, a third build differed: the stylesheet took a new name and gained
  exactly that one rule, 36 bytes, with nothing else in it changed, and 47 files that name it
  changed with it, the seven routes' HTML and payloads (35), their client-reference manifests
  (6) and their trace files (6). The comparison exited 1. The comment was never committed. The
  gated build was set aside for the break test and put back, and it still matched its
  snapshot.
- **Production serves the same site as the gated build.** The comparison used for the previous
  promotions read both at 1280 px and at 360 px: all 81 comparisons matched on the first
  reading, the whole accessibility tree and the header's pixels at both widths included. With
  one character of the home page's text changed, 1 of 81 failed. Production then served build
  `OwWucESqce_F38c6t8zXT`. The comparison's script lives outside the repository, and its copy
  was rebuilt on 2026-12-17: that day's reading of production matched two readings of the same
  build taken on 2026-12-13 with the earlier copy, 81 of 81 each.

### Production verification

The merge came the day after the release gate. Just before it, `production` and `staging` were
still at the commits the gate ran on, and production still served `OwWucESqce_F38c6t8zXT`.

The Production deployment succeeded 21 seconds after the merge. It serves the same site as the
previous deployment, so the checks would also pass against that one. The build ID in
production's pages was still the previous one 20 seconds after the merge, before the deployment
had finished, and had changed to `SFaNIgXBNfpsjX8PU73V6` when read 86 seconds after it. It was
the same before and after each reading, so the checks read the new deployment. They ran from
15:24 to 15:27 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live` | 29 of 29 |
| The comparison of production with the gated build, the whole accessibility tree included, read three times | 81 of 81 in each reading |
| The three readings compared with each other, all of the same build | 81 of 81: the first with the second, and the second with the third |
| The same comparison of production before the merge, read during the release gate, with production after it | 81 of 81 against each reading |
| With one character of the home page's text changed | 80 of 81 against the second reading: exactly that comparison failed |

The header's screenshots were the same in every reading and in the gated build, at both widths.
Since #183, some readings had differed there by at most 2 of 255 levels in a colour channel,
which earlier records traced to how the header was drawn, not to the page.

The Smoke Check workflow ran after the Production deployment (run 50256336824) and passed. CI's
`audit` job on `8f7d3d1` found 0 vulnerabilities in its `npm ci`: the versions of `semver` the
advisory affects are no longer in `production`'s lockfile.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `a4babd4`, a merge commit
with no file changes. Its tree is `afa3f87`, the tree the release gate passed on, so it was
pushed without running the gate again. CI on the push (run 50257023110) passed: `quality` with
562 tests, `audit`, and `e2e` with 395 passed and 4 skipped. No test needed a retry.

### Not checked by Claude

- The staging Preview, which Randi reviewed through his Vercel account before approving the
  merge.
- The build Vercel made, file by file. The builds were compared on this machine, and production
  by what it serves.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-12-18 — promotion: the record of #200 (no change to the site)

| | |
|---|---|
| Promoted | `staging` (`71d5d32`) to `production` as `38684d5`, through #202 |
| Merged | By Claude on 2026-12-18 at 22:23 (UTC+7), after Randi's Staging Preview review. Asked whether he had reviewed the staging Preview and approved the merge, he chose "Reviewed, merge #202" |
| Tree | `897f33e`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | Unchanged. Two documentation files only |
| Purpose | Take the record of the promotion #200 to `production`, the repository's default branch, where readers see the documents. On 2026-12-18, asked whether to prepare a promotion of this record now or leave it for the next release, Randi answered "continue please". Like #158 (DEC-086), #177, #181, #183, #185, #187, #189, #191, #193, #195 and #200, it carries maintenance only, which DEC-079 otherwise holds for the next approved improvements |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #201 | Records: the promotion #200, and the backlog's line for it | `71d5d32` |

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted, passed.
  `node_modules` matched `staging`'s lockfile, which is the same as `production`'s, 562
  packages by version and checksum; the 125 entries not installed are all optional, builds for
  other platforms and WebAssembly fallbacks:
  - `check`: as one command, from a clean `.next`. Prettier, lint, the type check and content
    validation passed, 40 test files with 562 tests passed, and the build succeeded;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite: 395 passed, 4 skipped, each engine in two halves with one worker.
    Before and after each half, the server on port 3000 was checked to serve this build. No
    test failed, and none was run again. The six halves took 2.2 to 2.9 minutes;
  - `audit:prod`: 0 vulnerabilities.
- **CI.** On `staging` at `71d5d32` (run 50276235265), on #202 (run 50309643557) and on
  `38684d5` (run 50325856664), `quality`, `audit` and `e2e` passed, with 562 tests, and 395
  passed and 4 skipped. No test needed a retry, and each end-to-end job installed the browsers
  on its first attempt. In all three, `audit`'s `npm ci` found 0 vulnerabilities. CodeQL
  passed on #202 and on `38684d5`.
- **A confidentiality scan.** It covered the 124 lines the promotion added, and the commit
  messages since the previous promotion's head (`7972918`). It found none of the names and
  numbers it looks for. On the lines #115 removed it found 37.
- **The build is the same as production's.** Production's tree (`8f7d3d1`) and the promoted
  tree were both built in the repository's checkout, since their lockfiles are the same, each
  from a clean `.next` with the same `SITE_URL`. They gave the same 206 files under
  `.next/static` and `.next/server/app`, byte for byte once the build ID is set aside:
  `npm run compare:builds -- compare` exited 0. Each tree also built the same as when it was
  last gated: production's tree as for #200, and the promoted tree as for #201.
- **The comparison's break test, planted in `src/` as for #185, #187, #189, #191, #193, #195
  and #200.** With a top margin of 13.37 px, in Tailwind's notation, added to a comment in
  `src/lib/environment.ts`, a third build differed: the stylesheet took a new name and gained
  exactly that one rule, 36 bytes, with nothing else in it changed, and 47 files that name it
  changed with it, the seven routes' HTML and payloads (35), their client-reference manifests
  (6) and their trace files (6). The comparison exited 1. The comment was never committed. The
  gated build was set aside for the break test and put back, and it still matched its
  snapshot.
- **Production serves the same site as the gated build.** The comparison used for the previous
  promotions read both at 1280 px and at 360 px. Production was read five times during the
  gate, serving build `SFaNIgXBNfpsjX8PU73V6` each time. The gated build matched the fourth and
  fifth readings in all 81 comparisons, the whole accessibility tree and the header's pixels at
  both widths included. Against each of the first three, exactly one comparison differed, the
  home page's header as pixels: at 1280 px in the first and second, and at 360 px in the third.
  With one character of the home page's text changed, 1 of 81 failed against the fourth
  reading.

**The header images were ones already examined.** In the first and second readings, the
header's screenshot at 1280 px has the same SHA-256 as the image #191's record compared with
the gated build's. In the third, the header's screenshot at 360 px has the same SHA-256 as the
image #193's record found once in six captures. Each differs from the gated build's image in 31
pixels, by at most 2 of 255 levels in a colour channel, which those records traced to how the
header was drawn, not to the page.

### Production verification

The merge came an hour and a half after the release gate. Just before it, `production` and
`staging` were still at the commits the gate ran on, and production still served
`SFaNIgXBNfpsjX8PU73V6`.

The Production deployment succeeded 21 seconds after the merge. The build is the same as the
previous one, so the checks would also pass against the previous deployment. The build ID in
production's pages was still the previous one 7 seconds after the merge, before the deployment
had finished, and had changed to `4nMCR6WzL5zQZgoEB1pjg` when read 23 to 26 seconds after it.
It was the same before and after each reading, so the checks read the new deployment. They ran
from 22:23 to 22:25 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live` | 29 of 29 |
| The comparison of production with the gated build, the whole accessibility tree included, read three times | 81 of 81 in each reading |
| The three readings compared with each other, all of the same build | 81 of 81: the first with the second, and the second with the third |
| The same comparison of production before the merge, read during the release gate, with production after it | 81 of 81: the fourth and fifth readings, the two the gated build matched in full, against each of the three |
| With one character of the home page's text changed | 80 of 81 against the first reading: exactly that comparison failed |

The header's screenshots were the same in every reading and in the gated build, at both widths.

The Smoke Check workflow ran after the Production deployment (run 50325920912) and passed.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `0863dac`, a merge commit
with no file changes. Its tree is `897f33e`, the tree the release gate passed on, so it was
pushed without running the gate again. CI on the push (run 50325974890) passed: `quality` with
562 tests, `audit`, and `e2e` with 395 passed and 4 skipped. No test needed a retry.

### Not checked by Claude

- The staging Preview, which Randi reviewed through his Vercel account before approving the
  merge.
- The build Vercel made, file by file. The builds were compared on this machine, and production
  by what it serves.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-12-19 — promotion: the record of #202 (no change to the site)

| | |
|---|---|
| Promoted | `staging` (`10f54ec`) to `production` as `8b69956`, through #204 |
| Merged | By Claude on 2026-12-19 at 21:43 (UTC+7), after Randi's Staging Preview review. He wrote "reviewed, merge #204" |
| Tree | `a953152`, the same as `staging`'s and as the tree the release gate passed on |
| Content state | Unchanged. Two documentation files only |
| Purpose | Take the record of the promotion #202 to `production`, the repository's default branch, where readers see the documents. On 2026-12-19, after CI on `staging` passed with that record, Randi wrote "prepare the promotion PR". Like #158 (DEC-086), #177, #181, #183, #185, #187, #189, #191, #193, #195, #200 and #202, it carries maintenance only, which DEC-079 otherwise holds for the next approved improvements |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #203 | Records: the promotion #202, and the backlog's line for it | `10f54ec` |

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted, passed. `SITE_URL`
  was set for every step that reads it, and for the server the end-to-end suite and the live
  comparison read. `node_modules` matched `staging`'s lockfile, which is the same as
  `production`'s, 562 packages by version and checksum; the 125 entries not installed are all
  optional, builds for other platforms and WebAssembly fallbacks:
  - `check`: as one command, from a clean `.next`. Prettier, lint, the type check and content
    validation passed, 40 test files with 562 tests passed, and the build succeeded;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite: 395 passed, 4 skipped, each engine in two halves with one worker.
    Before and after each half, the server on port 3000 was checked to serve this build. No
    test failed, and none was run again. The six halves took 1.6 to 3.0 minutes;
  - `audit:prod`: 0 vulnerabilities.
- **CI.** On `staging` at `10f54ec` (run 50473453629), on #204 (run 50477769807) and on
  `8b69956` (run 50500425840), `quality`, `audit` and `e2e` passed, with 562 tests, and 395
  passed and 4 skipped. No test needed a retry, and each end-to-end job installed the browsers
  on its first attempt. In all three, `audit`'s `npm ci` found 0 vulnerabilities. CodeQL
  passed on #204 and on `8b69956`.
- **A confidentiality scan.** It covered the 112 lines the promotion added, and the commit
  messages since the previous promotion's head (`71d5d32`). It found none of the names and
  numbers it looks for. On the lines #115 removed it found 37.
- **The build is the same as production's.** Production's tree (`38684d5`) and the promoted
  tree were both built in the repository's checkout, since their lockfiles are the same, each
  from a clean `.next` with the same `SITE_URL`. They gave the same 206 files under
  `.next/static` and `.next/server/app`, byte for byte once the build ID is set aside:
  `npm run compare:builds -- compare` exited 0. Each tree also built the same as when it was
  last gated: production's tree as for #202, and the promoted tree as for #203.
- **The comparison's break test, planted in `src/` as for #185, #187, #189, #191, #193, #195,
  #200 and #202.** With a top margin of 13.37 px, in Tailwind's notation, added to a comment in
  `src/lib/environment.ts`, a third build differed: the stylesheet took a new name and gained
  exactly that one rule, 36 bytes, with nothing else in it changed, and 47 files that name it
  changed with it, the seven routes' HTML and payloads (35), their client-reference manifests
  (6) and their trace files (6). The comparison exited 1. The comment was never committed. The
  gated build was set aside for the break test and put back, and it still matched its
  snapshot.
- **Production serves the same site as the gated build.** The comparison used for the previous
  promotions read both at 1280 px and at 360 px. Production was read three times during the
  gate, serving build `4nMCR6WzL5zQZgoEB1pjg` each time. The gated build matched each reading
  in all 81 comparisons, the whole accessibility tree and the header's pixels at both widths
  included. With one character of the home page's text changed, 1 of 81 failed against the
  first reading.

### Production verification

The merge came four hours after the release gate. Just before it, `production` and `staging`
were still at the commits the gate ran on.

The Production deployment succeeded 22 seconds after the merge. The build is the same as the
previous one, so the checks would also pass against the previous deployment. The build ID in
production's pages was still the previous one 10 seconds after the merge, before the
deployment had finished, and had changed to `hVQ1o_yTYn77lqe-cf7kS` when read 48 seconds after
it. It was the same before and after each reading, so the checks read the new deployment. They
ran from 21:43 to 21:47 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live` | 29 of 29 |
| The comparison of production with the gated build, the whole accessibility tree included, read three times | 81 of 81 in the second and third readings. In the first, 80 of 81: only the home page's header as pixels at 1280 px differed |
| The three readings compared with each other, all of the same build | The first with the second: 80 of 81, that same comparison. The second with the third: 81 of 81 |
| The same comparison of production before the merge, read three times during the release gate, with production after it | 81 of 81: each of the three against the second and third readings. Against the first, 80 of 81, that same comparison |
| With one character of the home page's text changed | 80 of 81 against the second reading: exactly that comparison failed |

**The header image in the first reading was one already examined.** At 1280 px, its hash, the
first 16 hex digits of the screenshot's SHA-256, is that of the image #191's record compared
with the gated build's. The two differ in 31 pixels, by at most 2 of 255 levels in a colour
channel, which that record traced to how the header was drawn, not to the page. The second and
third readings had the gated build's image, and at 360 px every reading had it.

The Smoke Check workflow ran after the Production deployment (run 50500458878) and passed.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `5e7a002`, a merge commit
with no file changes. Its tree is `a953152`, the tree the release gate passed on, so it was
pushed without running the gate again. CI on the push (run 50500963235) passed: `quality` with
562 tests, `audit`, and `e2e` with 395 passed and 4 skipped. No test needed a retry.

### Not checked by Claude

- The staging Preview, which Randi reviewed through his Vercel account before approving the
  merge.
- The build Vercel made, file by file. The builds were compared on this machine, and production
  by what it serves.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-12-20 — promotion: the record of #204 (no change to the site)

| | |
|---|---|
| Promoted | `staging` (`7b6fd12`) to `production` as `d3550b3`, through #206 |
| Merged | By Claude on 2026-12-20 at 09:34 (UTC+7), after Randi's Staging Preview review. He wrote "reviewed, merge #206" |
| Tree | `51fbcb8`, the same as `staging`'s and as the tree the release gate ran on |
| Content state | Unchanged. Two documentation files only |
| Purpose | Take the record of the promotion #204 to `production`, the repository's default branch, where readers see the documents. On 2026-12-19, after #205 merged, Randi wrote "continue". Claude took it as the go-ahead for this promotion, the next step after each earlier record, and the pull request said so. Like #158 (DEC-086), #177, #181, #183, #185, #187, #189, #191, #193, #195, #200, #202 and #204, it carries maintenance only, which DEC-079 otherwise holds for the next approved improvements |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #205 | Records: the promotion #204, and the backlog's line for it | `7b6fd12` |

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted, passed once two
  Firefox tests that timed out under load had been run again. `SITE_URL` was set for every step
  that reads it, and for the server the end-to-end suite and the live comparison read.
  `node_modules` matched `staging`'s lockfile, which is the same as `production`'s, 562
  packages by version and checksum; the 125 entries not installed are all optional, builds for
  other platforms and WebAssembly fallbacks:
  - `check`: as one command, from a clean `.next`. Prettier, lint, the type check and content
    validation passed, 40 test files with 562 tests passed, and the build succeeded;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite, each engine in two halves with one worker: 393 passed, 4 skipped, and
    2 timed out. Before and after each half, the server on port 3000 was checked to serve this
    build;
  - `audit:prod`: 0 vulnerabilities.
- **Two Firefox tests timed out, and passed when run again.** Neither failed an assertion.
  "The hero's entrance moves its contents without fading them" (`e2e/motion.spec.ts:35`) ran
  past its 30 seconds while Firefox logged "Script terminated by timeout" for the page's
  scripts, and closing its browser context then ran out of time too. "The tab icon is declared
  and served" (`e2e/navigation.spec.ts:162`) ran out of its 30 seconds while its page was being
  opened. The processor was at 100% before and after the Firefox halves, which took 7.0 and 5.0
  minutes, where the other four took 2.0 to 3.5. Run again, on one worker against the same
  server, checked the same way, both passed, in 4.9 and 1.9 seconds. The same tree had passed
  the whole suite in the gate of #205, and in CI both tests passed on their first attempt, four
  times (below).
- **CI.** On `staging` at `7b6fd12` (run 50512503532), on #206 (run 50517923264) and on
  `d3550b3` (run 50571076218), `quality`, `audit` and `e2e` passed, with 562 tests, and 395
  passed and 4 skipped. No test needed a retry, and each end-to-end job installed the browsers
  on its first attempt. In all three, `audit`'s `npm ci` found 0 vulnerabilities. CodeQL
  passed on #206 and on `d3550b3`.
- **A confidentiality scan.** It covered the 107 lines the promotion added, and the commit
  messages since the previous promotion's head (`10f54ec`). It found none of the names and
  numbers it looks for. On the lines #115 removed it found 37.
- **The build is the same as production's.** Production's tree (`8b69956`) and the promoted
  tree were both built in the repository's checkout, since their lockfiles are the same, each
  from a clean `.next` with the same `SITE_URL`. They gave the same 206 files under
  `.next/static` and `.next/server/app`, byte for byte once the build ID is set aside:
  `npm run compare:builds -- compare` exited 0. Each tree also built the same as when it was
  last gated: production's tree as for #204, and the promoted tree as for #205.
- **The comparison's break test, planted in `src/` as for #185, #187, #189, #191, #193, #195,
  #200, #202 and #204.** With a top margin of 13.37 px, in Tailwind's notation, added to a
  comment in `src/lib/environment.ts`, a third build differed: the stylesheet took a new name
  and gained exactly that one rule, 36 bytes, with nothing else in it changed, and 47 files
  that name it changed with it, the seven routes' HTML and payloads (35), their
  client-reference manifests (6) and their trace files (6). The comparison exited 1. The
  comment was never committed. The gated build was set aside for the break test and put back,
  and it still matched its snapshot.
- **Production serves the same site as the gated build.** The comparison used for the previous
  promotions read both at 1280 px and at 360 px. Production was read three times during the
  gate, serving build `hVQ1o_yTYn77lqe-cf7kS` each time. The gated build matched each reading
  in all 81 comparisons, the whole accessibility tree and the header's pixels at both widths
  included. With one character of the home page's text changed, 1 of 81 failed against the
  first reading.

### Production verification

The merge came nine hours after the release gate. Just before it, `production` and `staging`
were still at the commits the gate ran on.

The Production deployment succeeded 21 seconds after the merge. The build is the same as the
previous one, so the checks would also pass against the previous deployment. The build ID in
production's pages was still the previous one 7 seconds after the merge, before the deployment
had finished, and had changed to `HRwWY5anTOXK3SkKrHZ2I` when read 32 seconds after it. It was
the same before and after each reading, so the checks read the new deployment. They ran from
09:35 to 09:37 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live` | 29 of 29 |
| The comparison of production with the gated build, the whole accessibility tree included, read three times | 81 of 81 in the second and third readings. In the first, 80 of 81: only the home page's header as pixels at 1280 px differed |
| The three readings compared with each other, all of the same build | The first with the second: 80 of 81, that same comparison. The second with the third: 81 of 81 |
| The same comparison of production before the merge, read three times during the release gate, with production after it | 81 of 81: each of the three against the second and third readings. Against the first, 80 of 81, that same comparison |
| With one character of the home page's text changed | 80 of 81 against the second reading: exactly that comparison failed |

**The header image in the first reading was one already examined.** At 1280 px, its hash, the
first 16 hex digits of the screenshot's SHA-256, is that of the image #191's record compared
with the gated build's, which the first reading after #204 also had. That image and the gated
build's differ in 31 pixels, by at most 2 of 255 levels in a colour channel, which #191's
record traced to how the header was drawn, not to the page. The second and third readings had
the gated build's image, and at 360 px every reading had it.

The Smoke Check workflow ran after the Production deployment (run 50571105418) and passed.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `465dfa0`, a merge commit
with no file changes. Its tree is `51fbcb8`, the tree the release gate ran on, so it was pushed
without running the gate again. CI on the push (run 50571410003) passed: `quality` with 562
tests, `audit`, and `e2e` with 395 passed and 4 skipped. No test needed a retry.

### Not checked by Claude

- The staging Preview, which Randi reviewed through his Vercel account before approving the
  merge.
- The build Vercel made, file by file. The builds were compared on this machine, and production
  by what it serves.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-12-21 — promotion: the record of #206 (no change to the site)

| | |
|---|---|
| Promoted | `staging` (`ce2290f`) to `production` as `beeb656`, through #208 |
| Merged | By Claude on 2026-12-21 at 12:51 (UTC+7), after Randi's Staging Preview review. Asked whether he had reviewed the staging Preview and whether to merge this promotion, he answered "Reviewed, merge #208" |
| Tree | `fa4762e`, the same as `staging`'s and as the tree the release gate ran on |
| Content state | Unchanged. Two documentation files only |
| Purpose | Take the record of the promotion #206 to `production`, the repository's default branch, where readers see the documents. On 2026-12-21, asked whether to promote this record now or leave it on `staging` for the next release, Randi wrote "prepare the promotion PR". Like #158 (DEC-086), #177, #181, #183, #185, #187, #189, #191, #193, #195, #200, #202, #204 and #206, it carries maintenance only, which DEC-079 otherwise holds for the next approved improvements. It is the last of them: this record stays on `staging` until the next real change goes to `production` (the backlog, section 1.4) |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #207 | Records: the promotion #206, and the backlog's line for it | `ce2290f` |

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time on the tree being promoted, passed. `SITE_URL` was
  set for every step that reads it, and for the server the end-to-end suite and the live
  comparison read. `node_modules` matched `staging`'s lockfile, which is the same as
  `production`'s, 562 packages by version and checksum; the 125 entries not installed are all
  optional, builds for other platforms and WebAssembly fallbacks:
  - `check`: as one command, from a clean `.next`. Prettier, lint, the type check and content
    validation passed, 40 test files with 562 tests passed, and the build succeeded;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite, each engine in two halves with one worker: 395 passed and 4 skipped,
    with no test failed or run again. Before and after each half, the server on port 3000 was
    checked to serve this build;
  - `audit:prod`: 0 vulnerabilities.
- **CI.** On `staging` at `ce2290f` (run 50631541549), on #208 (run 50719508269) and on
  `beeb656` (run 50738348051), `quality`, `audit` and `e2e` passed, with 562 tests, and 395
  passed and 4 skipped. No test needed a retry, and each end-to-end job installed the browsers
  on its first attempt. In all three, `audit`'s `npm ci` found 0 vulnerabilities. CodeQL
  passed on #208 and on `beeb656`.
- **A confidentiality scan.** It covered the 120 lines the promotion added, and the commit
  messages since the previous promotion's head (`7b6fd12`). It found none of the names and
  numbers it looks for. On the lines #115 removed it found 37.
- **The build is the same as production's.** Production's tree (`d3550b3`) and the promoted
  tree were both built in the repository's checkout, since their lockfiles are the same, each
  from a clean `.next` with the same `SITE_URL`. They gave the same 206 files under
  `.next/static` and `.next/server/app`, byte for byte once the build ID is set aside:
  `npm run compare:builds -- compare` exited 0. Each tree also built the same as when it was
  last gated: production's tree as for #206, and the promoted tree as for #207.
- **The comparison's break test, planted in `src/` as for #185, #187, #189, #191, #193, #195,
  #200, #202, #204 and #206.** With a top margin of 13.37 px, in Tailwind's notation, added to a
  comment in `src/lib/environment.ts`, a third build differed: the stylesheet took a new name
  and gained exactly that one rule, 36 bytes, with nothing else in it changed, and 47 files
  that name it changed with it, the seven routes' HTML and payloads (35), their
  client-reference manifests (6) and their trace files (6). The comparison exited 1. The
  comment was never committed. The gated build was set aside for the break test and put back,
  and it still matched its snapshot.
- **Production serves the same site as the gated build.** The comparison used for the previous
  promotions read both at 1280 px and at 360 px. Production was read three times during the
  gate, serving build `HRwWY5anTOXK3SkKrHZ2I` each time. The gated build matched the second
  and third readings in all 81 comparisons, the whole accessibility tree and the header's pixels
  at both widths included. Against the first, 80 of 81: only the home page's header as pixels
  at 1280 px differed, with the image #191's record examined (below). With one character of the
  home page's text changed, 1 of 81 failed against the second reading.

### Production verification

The merge came less than three hours after the release gate. Just before it, `production` and
`staging` were still at the commits the gate ran on.

The Production deployment succeeded 21 seconds after the merge. The build is the same as the
previous one, so the checks would also pass against the previous deployment. The build ID in
production's pages was still the previous one 17 seconds after the merge, before the deployment
had finished, and had changed to `dVJ0n-jlNA1hVR1-w9C73` when read 12 seconds after it. It was
the same before and after each reading, so the checks read the new deployment. They ran from
12:51 to 12:55 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live` | 29 of 29 |
| The comparison of production with the gated build, the whole accessibility tree included, read three times | 81 of 81 in the second and third readings. In the first, 79 of 81: only the header as pixels at 1280 px differed, on the home page and on the Infrastructure page |
| The three readings compared with each other, all of the same build | The first with the second: 79 of 81, those same two comparisons. The second with the third: 81 of 81 |
| The same comparison of production before the merge, read three times during the release gate, with production after it | 81 of 81: the second and third readings before the merge against the second and third after it. Every other pair differed only in the header as pixels at 1280 px, on the home page, the Infrastructure page, or both |
| With one character of the home page's text changed | 80 of 81 against the second reading: exactly that comparison failed |

**The header images in the first readings.** At 1280 px, the home page's header had the image
#191's record compared with the gated build's, in the first reading during the gate and in the
first after the merge. That image and the gated build's differ in 31 pixels, by at most 2 of 255
levels in a colour channel, which #191's record traced to how the header was drawn, not to the
page.

**The Infrastructure page's header was investigated, as #191's record investigated the home
page's.** In the first reading after the merge, its image at 1280 px was one that no earlier
record mentions. The comparison's steps for that page at 1280 px, repeated eight times, each in
a fresh browser, against the new deployment, gave the gated build's image seven times and this
one once. The page was in the same state each time: its fonts loaded, scrolled to the top, the
header 1280 by 67 pixels, nothing focused or hovered. The two images differ in 32 pixels, by at
most 2 of 255 levels in a colour channel, all within a strip 10 pixels wide and 42 high: the
same kind of difference as the home page's, in how the header was drawn, not in the page. The
second and third readings had the gated build's images on every page, and at 360 px every
reading had them.

The Smoke Check workflow ran after the Production deployment (run 50738390463) and passed.

### Sync

`staging` was then synced with `production` (`git-workflow.md` §10): `b973feb`, a merge commit
with no file changes. Its tree is `fa4762e`, the tree the release gate ran on, so it was pushed
without running the gate again. CI on the push (run 50738917585) passed: `quality` with 562
tests, `audit`, and `e2e` with 395 passed and 4 skipped. No test needed a retry.

### Not checked by Claude

- The staging Preview, which Randi reviewed through his Vercel account before approving the
  merge.
- The build Vercel made, file by file. The builds were compared on this machine, and production
  by what it serves.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-12-21 — promotion: the Jenkins case study

| | |
|---|---|
| Promoted | `staging` (`ca43d57`) to `production` as `f7e9ce3`, through #212 |
| Merged | By Claude on 2026-12-21 at 23:11 (UTC+7), after Randi's Staging Preview review. Asked whether he had reviewed the staging Preview and whether the release should go live, he chose "Reviewed, release it" |
| Tree | `9a30db4`, the same as `staging`'s and as the tree the release gate ran on |
| Content state | Changed: the Jenkins CI/CD case study is Published with its diagram, and its overview is archived (DEC-091, DEC-093). On `/`, `/infrastructure` and `/projects` the project's row carries the case study's summary and links to it, and the jury case study links to it as the next project. No other text, claim, or résumé changes |
| Purpose | Take the first infrastructure case study live (backlog items 10 and 11). Two updates to the testing libraries went with it, and so did the record of #208, which waited on `staging` for a real change (the backlog, section 1.4) |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #210 | The Jenkins case study in place of its overview. Its diagram is a new shape, before and after. A validation rule refuses the same project listed as both a case study and an overview, and the live smoke check allows a title that a Published record carries | `737b896` |
| #211 | `@testing-library/jest-dom` 8.0.0 and `@testing-library/user-event` 14.6.15, as Dependabot proposed in #196 and #197. Only the unit tests use them | `ca43d57` |
| #209 | Records: the promotion #208, and the decision that a promotion's record waits on `staging` for the next real change | `75d5f3c` |

### How the case study was approved

DEC-091 asks for three approvals, in order. Randi gave all three on 2026-12-21:

- **The text and the diagram, and publication on `staging`.** He was shown the finished page
  before anything was public: it was built in a private copy outside this repository, served on
  his computer only. He chose "Approved, put it on staging".
- **The promotion,** after his Staging Preview review, as quoted above.

The text is the one he received for his final review on 2026-12-01, word for word. A script
compared the record with it in both directions before the first push, and caught a word changed
on purpose.

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time, passed on the promoted tree. It ran while #211
  was still open, on `staging` with #211's change, which is the tree #211's merge produced:
  - `check`: as one command, from a clean `.next`. Prettier, lint, the type check and content
    validation passed, 40 test files with 587 tests passed, 25 more than before, and the build
    succeeded with 19 pages, two more than before;
  - release validation passed;
  - no public link was broken (LinkedIn and the email link need a human);
  - the end-to-end suite, each engine in two halves with one worker: 425 passed and 4 skipped,
    with no test failed or run again. Before and after each half, the server on port 3000 was
    checked to serve this build;
  - `audit:prod`: 0 vulnerabilities.
- **A clean install.** From a fresh `npm ci` of the promoted lockfile, every unit test passed
  again, and the build was the same as the gated one, all 214 files.
- **CI.** On `staging` at `ca43d57` (run 50784384941), on #212 (run 50784458747) and on
  `f7e9ce3` (run 50842837429), `quality`, `audit` and `e2e` passed, with 587 tests, and 425
  passed and 4 skipped, and no test needed a retry. On `staging`, the browser install worked on
  its third attempt, after the slow download had run out of time twice. In all three, `audit`
  found 0 vulnerabilities. CodeQL passed on #212 and on `f7e9ce3`.
- **A confidentiality scan.** It covered the 1,094 lines the promotion added and its commit
  messages: the design reference's names, the products and services DEC-064 keeps out of public
  text, internal codes, private details, phone numbers, email addresses other than the public
  one, and, in the case study, addresses, host names and account numbers. It found none, and it
  found every example planted to test it.
- **Every new guard was broken on purpose, and complained:** the overview Published again beside
  its case study; the smoke check without its new allowance; an address, and a claim that the
  unit tests passed, added to the case study; a diagram whose two sides do not line up; and the
  accent on the wrong part of it. Each file was restored and compared by hash.

### Production verification

The Production deployment succeeded 27 seconds after the merge, and `/` served the new build 11
seconds later. The checks ran from 23:11 to 23:18 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live`: each Published page answers at the canonical address and declares it, and so do the sitemap and `robots.txt`; the résumé is a PDF; an unknown route is a 404; no Draft title shows | 33 of 33, four of them the new page's |
| Production against the gated build, twice: every route's status, title, canonical address, social tags and card, its text and accessibility tree at 1280 and 360 px, the header's pixels on every route and the Explore further section's on `/`, `robots.txt` and the sitemap | The second reading matched in all 92 places. The first matched in 90, and the other two were the header on `/` drawn in its other known way, at each width |
| Production before the merge against production after it: only what this release changes may differ | Both readings: exactly the intended places differ, 28 of the 92 |
| The comparison's break test, one character changed in the home page's text | It failed on exactly that text, and on nothing else |
| The Smoke Check workflow, after the Production deployment (run 50842926099) | Passed |
| The new page as served, at 1280 and 390 px, with its diagram and its social card, against the pictures Randi was shown | Identical, pixel for pixel |
| The new page's accessibility: every axe-core rule, at 1280 and 390 px, in Chromium, Firefox and WebKit. The end-to-end suite scans only the first case study | No problem found. axe left one element to a person, the arrow of the back link, because it cannot judge a symbol. Its contrast is 9.1:1, and the jury case study has the same one |
| The new page's loading on an emulated slow phone, from this computer: slow 4G and a processor four times slower, five times, alternating with the jury case study | Largest contentful paint 2.0 s at the median and 2.1 s at worst, like the jury case study's, and nothing moves while it loads |

**What the comparison had to explain.** Comparing the tested build with production before the
merge showed three differences that were not on the list. Each was looked into:

- **The Explore further section on `/`, at both widths.** The case study's summary is longer than
  the overview's, so its row is taller, and the section below moves down by 51 px at 1280 px and
  by 103 px at 360 px. It then starts at another fraction of a pixel, which changes how its edges
  are drawn. With everything else on the page hidden, so that it starts at the same place on both
  sites, its pixels are identical.
- **The header on `/` at 360 px.** It is drawn in one of two ways at random, 31 pixels at the edge
  of the mode switch, by at most 2 of 255 levels. In eight fresh browsers each, production before
  the merge showed the rarer one once, and the tested build twice.

### Since the merge

- **`staging` was synced** with `production` as `9f67afc`, a merge commit with no file changes on
  the gated tree (`git-workflow.md` §10). CI on the push (run 50842927119) passed: 587 tests,
  425 passed and 4 skipped, no retry, and 0 vulnerabilities.
- **Dependabot's two pull requests.** #196 closed in the same second as the merge, and not by
  Dependabot. #212's text said that Dependabot "should close #196 and #197", and GitHub acts on
  "close #196" in a pull request that merges into the default branch, whatever the sentence
  means. #197, which the word did not reach, stayed open until Dependabot closed it two minutes
  later: "Looks like @testing-library/user-event is up-to-date now, so this is no longer needed."
  A pull request's text should not put that word before another one's number.

### Not checked by Claude

- The staging Preview, which sits behind the Vercel login. Randi reviewed it.
- Lighthouse and PageSpeed on the new page. The loading times above come from this computer, not
  from their scoring. No script or image changed on any other page.
- LinkedIn and the email action, which need a human. Nothing about them changed.

## 2026-12-23 — promotion: the backend and infrastructure résumés

| | |
|---|---|
| Promoted | `staging` (`f68af5c`) to `production` as `6e6d82c`, through #216 |
| Merged | By Claude on 2026-12-23 at 09:15 (UTC+7), after Randi's Staging Preview review. He wrote "reviewed, merge #216 and sync staging" |
| Tree | `619c36c`, the same as `staging`'s and as the tree the release gate ran on |
| Content state | Changed: both résumés are Published, one record and one file each, at `/resume/backend.pdf` and `/resume/infrastructure.pdf`, and `/resume.pdf` redirects permanently (308) to the backend one (DEC-094). The Résumé menu and the footer of every page list both, and the home page's Explore further row reads "Résumés — Backend and infrastructure versions." No other text or claim on the site changes |
| Purpose | Replace the v2 résumé, which still listed the backend role as current, with the two résumés Randi confirmed on 2026-12-22 (backlog item 12). The accessibility scan of every case study and the record of #212 went with them, after waiting on `staging` for a real change (the backlog, section 1.4) |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #215 | The two résumés, one record each, and `/resume.pdf` as a permanent redirect to the backend one. The Résumé menu and the footer list both, and on a mode's page the menu marks that mode's résumé. Release validation requires exactly one active Published résumé of each variant, and the live smoke check fetches both and follows the redirect | `f68af5c` |
| #214 | The accessibility scan covers every published case study, at desktop and at phone width (DEC-076) | `403617d` |
| #213 | Records: the promotion #212 | `be876ee` |

### How the résumés were approved

- **The content.** On 2026-12-22 Randi revised both résumés with Claude, from his own Word file,
  and confirmed the exact files for the site (DEC-094). Before they were committed, both were
  checked against the published records: the text, dates and project titles, the file
  properties, every embedded stream, and the links. Neither carries a street address, a date of
  birth, or an identity number, and the phone number is the one the v2 résumé already published
  (D6).
- **Publication on `staging`.** He asked for the site change, and approved merging #215 once its
  checks passed.
- **The release,** after his Staging Preview review, as quoted above.

The files in the repository are byte for byte the ones he confirmed: SHA-256 `7e8f4b16…` for the
backend résumé and `b3c35c7e…` for the infrastructure one. Each is one page, holds no image, and
has six links: email, LinkedIn, GitHub, the site, and two of its case studies. The site's links
and GitHub answered 200, and LinkedIn refuses automated requests.

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time, passed on the promoted tree:
  - `check`: as one command, from a clean `.next`. Prettier, lint, the type check and content
    validation passed, 41 test files with 591 tests passed, and the build succeeded with 19
    pages;
  - release validation passed;
  - no public link was broken, and both PDFs were served (LinkedIn and the email link need a
    human);
  - the end-to-end suite, each engine in two halves with one worker: 451 passed, 1 failed and 4
    skipped. Before and after each half, the server on port 3000 was checked to serve this build;
  - `audit:prod`: 0 vulnerabilities.
- **The one failure.** `e2e/mode-change.spec.ts:48`, on a phone in Chromium: after a mode change
  from the bottom of `/`, the page had scrolled to the top of `/backend`, but focus had not
  reached its heading within 5 seconds. The release changes none of the code involved: the mode
  switch, `mode-hero.tsx`, and the Résumé menu. Repeated on the same build with
  `--repeat-each=5`, the desktop and phone versions passed 10 times out of 10. CI ran the suite on
  this tree four times, in #215, on `staging`, in #216 and on `production`, and never retried a
  test. Its cause is not established.
- **The installed packages** matched `package-lock.json`, all 562 entries, and the lockfile was
  the same as production's.
- **CI.** On `staging` at `f68af5c` (run 51026115325), on #216 (run 51038829188) and on
  `6e6d82c` (run 51226201181), `quality`, `audit` and `e2e` passed, with 591 tests, and 452
  passed and 4 skipped, and no test needed a retry. In all three, `audit` found 0
  vulnerabilities. CodeQL passed on #216 and on `6e6d82c`.
- **A confidentiality scan.** It covered the 637 lines the promotion added, its commit messages
  and #216's text: the design reference's names, the products and services DEC-064 keeps out of
  public text, internal codes, private details, phone numbers, and email addresses other than
  the public one. It found none, and it found every example planted to test it.
- **Every new guard was broken on purpose in #215, and complained:** the redirect pointed at the
  infrastructure résumé; the release rule reduced to forbidding duplicates, which a missing
  infrastructure résumé then passed; and the smoke check accepting any redirect. Each file was
  restored byte for byte.

### Production verification

The Production deployment succeeded 26 seconds after the merge, and `/` served the new build at
the first reading, 44 seconds after it. The checks ran from 09:15 to 09:19 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live`: each Published page answers at the canonical address and declares it, and so do the sitemap and `robots.txt`; both résumés are PDFs, and `/resume.pdf` redirects permanently to the backend one; an unknown route is a 404; no Draft title shows | 35 of 35, three of them new. Run from the promoted tree against production before the merge, it had passed 32, failing exactly those three |
| The résumés as served | Both byte for byte the committed files, and `/resume.pdf` answers 308 to `/resume/backend.pdf` |
| Production against the gated build, twice: every route's status, title, canonical address, social tags and card, its text and accessibility tree at 1280 and 360 px, the header's pixels on every route and the Explore further section's on `/`, `robots.txt` and the sitemap | The second reading matched in 91 of the 92 places, the first in 90. The others were the header on `/` drawn in its other known way: at 360 px in both readings, and at 1280 px in the first |
| Production before the merge against production after it: only what this release changes may differ | Both readings: exactly the intended places differ, 34 of the 92 |
| The comparison's break test, one character changed in the home page's text | It failed on exactly that text, and otherwise only on the known header variation |
| Every page's text, line by line, and its links to a résumé, against the tested build | The same on all eight routes |
| The Smoke Check workflow, after the Production deployment (run 51226274960) | Passed |

**What the comparison had to explain.** Before the merge, the tested build differed from
production in 34 places, all intended: the text and accessibility tree of every route, for the
footer's two résumé links and the links to the backend résumé's new address, and the Explore
further section on `/`, for its Résumé row. A line-by-line comparison of every page then had to
account for each changed line. Its first run flagged one line that was not about a résumé by its
wording: "PDF (opens in a new tab)", the file-type line under each item of the Résumé menu, which
appears once more because the menu has a second item. The header on `/` at 360 px showed its
known drawing variation, 31 pixels at the edge of the mode switch, by at most 2 of 255 levels.

### Since the merge

- **`staging` was synced** with `production` as `020a569`, a merge commit with no file changes on
  the gated tree (`git-workflow.md` §10). CI on the push (run 51226947458) passed: 591 tests,
  452 passed and 4 skipped, no retry, and 0 vulnerabilities.

### Not checked by Claude

- The staging Preview, which sits behind the Vercel login. Randi reviewed it.
- Whether each PDF opens inline or downloads in every browser (NFAC-COMPAT-003). The end-to-end
  suite checks that each résumé link answers with a PDF, in three engines.
- Lighthouse and PageSpeed. The release adds two links to the footer and an item to a closed
  menu, and no image, font or page.
- LinkedIn and the email action, which need a human. The résumés carry the same addresses as the
  site.

## 2026-12-27 — promotion: the V3 refinement

| | |
|---|---|
| Promoted | `staging` (`fc7258a`) to `production` as `ed546de`, through #226 |
| Merged | By Claude on 2026-12-27 at 21:21 (UTC+7), after Randi's Staging Preview review. He wrote "reviewed, merge #226 and sync staging" |
| Tree | `c967cbe`, the same as `staging`'s and as the tree the release gate ran on |
| Content state | Changed, by Randi's decisions DEC-095 to DEC-102: the text of the Overall, Backend, Infrastructure and Projects pages, the portfolio's own case study, and one sentence in each résumé. No new employer, date, metric or project is claimed. The Jenkins case study's own text is unchanged, word for word |
| Purpose | Take the V3 refinement live: the corrections and the text that came out of the review of 2026-12-26 (`docs/plans/2026-12-26-v3-refinement-plan.md`). The design, the three modes, the routes and the résumé addresses stay as they are. The record of #216 went with it, after waiting on `staging` for a real change (the backlog, section 1.4) |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #225 | Each date stays on one line: the role facts on `/infrastructure` and the education list on `/` | `fc7258a` |
| #224 | Both résumés say of this site only what its checks guarantee (DEC-102) | `c62febd` |
| #223 | The portfolio's own case study describes Version 3, and promises no more than the checks enforce (DEC-101) | `c0f5dc3` |
| #222 | More specific text on the Overall, Backend, Infrastructure and Projects pages, with the selected work before the career (DEC-097 to DEC-100) | `ab7ce7d` |
| #221 | A steadier browser test | `ee62cc3` |
| #220 | Each case study links to its own discipline's résumé, and its two links back to the projects agree (DEC-096) | `9153b2b` |
| #219 | A mode change always ends on the page's own text | `fb70d7b` |
| #218 | The hero's text stays clear of the photograph, the Backend and Infrastructure heroes are shorter, and the Résumé menu opens under its button (DEC-095) | `b678e47` |
| #217 | Records: the promotion #216 | `81c76ce` |

### How the text and the résumés were approved

- **The decisions.** Randi made DEC-095 to DEC-099 on 2026-12-26 and DEC-100 to DEC-102 on the
  next day, while the text was being prepared.
- **One of them changes what the site says he did.** The work area and the project overview on
  the configurable tables now say that he built the GraphQL queries and the aggregation
  pipelines, as his role and his backend résumé already said. He confirmed it on 2026-12-27
  (DEC-100).
- **The résumés.** He approved the wording and the two exact files on 2026-12-27 (DEC-102). The
  files in the repository are byte for byte those: SHA-256 `b228bc78…` for the backend résumé
  and `bcfd555c…` for the infrastructure one. Each differs from the file it replaces by one
  sentence, is still one page, and has the same six links.
- **The merges.** Each pull request reached `staging` with his approval, and the release had its
  own, after his Staging Preview review, as quoted above.

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time, passed on the promoted tree. It ran before #224
  and #225 were merged, on the two together, and merging them produced exactly that tree:
  - `check`: as one command, from a clean `.next`. Prettier, lint, the type check and content
    validation passed, 43 test files with 608 tests passed, and the build succeeded with 19
    pages;
  - release validation passed;
  - no public link was broken, and both PDFs were served (LinkedIn and the email link need a
    human);
  - the end-to-end suite, each engine in two halves with one worker: 512 passed, 4 skipped, and
    none failed. Before and after each half, the server on port 3000 was checked to serve this
    build;
  - `audit:prod`: 0 vulnerabilities.
- **The package files** are the same as production's.
- **CI.** On `staging` at `fc7258a` (run 52119310340), on #226 (run 52119504052) and on
  `ed546de` (run 52122043146), `quality`, `audit` and `e2e` passed, with 608 tests, and 512
  passed and 4 skipped, and no test needed a retry. In all three, `audit` found 0
  vulnerabilities. CodeQL passed on #226 and on `ed546de`.
- **A confidentiality scan.** It covered the 1,736 lines the promotion added, the commit messages
  since the last one and #226's text: the design reference's names, the products and services
  DEC-064 keeps out of public text, internal codes, private details, phone numbers, and email
  addresses other than the public one. Its only hit was a made-up address in a test. It found
  every example planted to test it.
- **Every new test was seen to fail without the change it guards** (#218, #219, #220, #222 and
  #225).
- **Speed, compared before the merge.** PageSpeed cannot open the Preview, so Lighthouse ran on
  one computer, against the tested build and against the version then live, both served locally.
  That computer scores the phone profile well below PageSpeed, so only the comparison counts, and
  it showed no slowdown. Overall, 20 runs each: a median score of 84 live and 83 new, and an LCP
  of 2.75 s live and 2.67 s new. Six other pages, five runs each: medians within 3 points either
  way.

### Production verification

The Production deployment succeeded 37 seconds after the merge, and `/` served the new build at
21:22:38, 50 seconds after it. The checks ran from 21:22 to 21:36 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live`: each Published page answers at the canonical address and declares it, and so do the sitemap and `robots.txt`; both résumés are PDFs, and `/resume.pdf` redirects permanently to the backend one; an unknown route is a 404; no Draft title shows | 35 of 35 |
| The résumés as served | Both byte for byte the committed files, and `/resume.pdf` answers 308 to `/resume/backend.pdf` |
| Production against the gated build, twice: every route's status, title, canonical address, social tags and card, its text and accessibility tree at 1280 and 360 px, the header's pixels on every route and the Explore further section's on `/`, `robots.txt` and the sitemap | Both readings matched in all 92 places |
| Production before the merge against production after it: only what this release changes may differ | Both readings: exactly the intended places differ, 33 of the 92 |
| The comparison's break test, one character changed in the home page's text | It failed on exactly that text |
| Four files of the end-to-end suite against the live site, in Chromium: the hero's layout, changing modes, the projects, and narrow and zoomed screens | 47 of 47 |
| The Smoke Check workflow, after the Production deployment (run 52122117863) | Passed |

**What the comparison had to explain.** Before the merge, the tested build differed from
production in 33 places, all intended:

- 28 are the text and the accessibility tree of seven pages, at both widths. A line-by-line
  comparison listed every line that changed, and each belongs to one of the pull requests above.
- 2 are the description and the card of the portfolio's case study, whose summary changed.
- 2 are the pixels of the Explore further section on `/`, at both widths. Its text, sizes,
  positions and colours are the same. It starts at another fraction of a pixel, because the page
  above it changed: with both versions moved to a whole pixel, the pictures are identical.
- 1 is the sitemap: the same seven addresses, in the new order of the case studies, with a new
  date for the portfolio's.

### Mobile speed on the live site

PageSpeed Insights, mobile (Lighthouse 13.9.0 in Chrome 159, emulated Moto G Power, Slow 4G),
against production, between 21:39 and 21:43 (UTC+7). Five runs per page, one after another and
each a separate analysis, read by their median (DEC-082):

| Page | Performance | LCP: median, highest | TBT: median, highest | Speed Index: median, highest | CLS |
|---|---|---|---|---|---|
| `/` | 95, 100, 100, 100, 100 | 1.1 s, 1.6 s | 0 ms, 235 ms | 0.9 s, 2.1 s | 0 |
| `/backend` | 100 in all five | 0.9 s, 0.9 s | 0 ms, 64 ms | 0.9 s, 0.9 s | 0 |
| `/infrastructure` | 100 in all five | 0.9 s, 0.9 s | 0 ms, 12 ms | 0.9 s, 0.9 s | 0 |
| `/projects` | 100 in all five | 0.9 s, 1.1 s | 0 ms, 3 ms | 0.9 s, 1.1 s | 0 |
| `/projects/personal-developer-portfolio` | 100 in all five | 0.9 s, 0.9 s | 0 ms, 67 ms | 0.9 s, 1.0 s | 0 |

- **Every run is within the limits:** an LCP of at most 2.5 s and a CLS of at most 0.1
  (NFAC-PERF-001), and a Performance score of at least 90 (NFAC-PERF-002). INP still waits for
  real-user data: PageSpeed has none for this site.
- **The desktop profile** scored 100 in all 25 runs. Accessibility, Best Practices and SEO were
  100 in every run on both profiles.
- **The one 95** is the first run of `/`. The page took 1.1 s to load in it, against 0.2 to 0.3 s
  in the other four. The cause was not looked into.
- **The faster home page is not credited to this release.** Its LCP was 2.0 s after the promotion
  of 2026-11-30. The LCP element is still the photograph, at the same size, and this release
  changes neither the file nor how it loads. PageSpeed itself moved from Lighthouse 13.6.0 to 13.9.0 and
  from Chrome 157 to 159 in between, and the comparison before the merge found the two versions
  equally fast.

### Since the merge

- **`staging` was synced** with `production` as `22525dd`, a merge commit with no file changes on
  the gated tree (`git-workflow.md` §10). CI on the push (run 52122575880) passed: 608 tests,
  512 passed and 4 skipped, no retry, and 0 vulnerabilities.

### Not checked by Claude

- The staging Preview, which sits behind the Vercel login. Randi reviewed it.
- The live site in Firefox and Safari. The end-to-end suite ran in three engines on the tested
  build, and against the live site in Chromium only.
- Whether each PDF opens inline or downloads in every browser (NFAC-COMPAT-003). The end-to-end
  suite checks that each résumé link answers with a PDF, in three engines.
- LinkedIn and the email action, which need a human. Their addresses are unchanged.

## 2027-01-01 — promotion: the case-study details and the years count

| | |
|---|---|
| Promoted | `staging` (`f9fcbad`) to `production` as `9e666eb`, through #236 |
| Merged | By Claude on 2027-01-01 at 21:22 (UTC+7), after Randi's Staging Preview review. Asked whether he had read the two changed pages there, he answered "Reviewed, release it" |
| Tree | `7a1040d`, the same as `staging`'s and as the tree the release gate ran on |
| Content state | Changed, by Randi's decisions DEC-103 and DEC-104: four details in the Jenkins and jury case studies, and how the years of experience are counted. The line still reads "2+ years in software delivery". The footer now names 2027, the year of the build. No new employer, date, metric or project is claimed, and every other sentence is unchanged |
| Purpose | Take the approved details live, with the new count and the updated development tools. The design, the routes, the scripts, the styles and the résumés stay as they are. The record of #226 went with it, after waiting on `staging` for a real change (the backlog, section 1.4) |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #235 | The years of experience count only the months in a role (DEC-104) | `f9fcbad` |
| #234 | The development tools are updated, which clears four known vulnerabilities in them | `b0ca2f6` |
| #233 | The README promises only what the checks enforce | `bf40f56` |
| #232 | Four details in the Jenkins and jury case studies (DEC-103) | `742fb3d` |
| #230 | The accessibility scans wait for the page's scripts | `0f1fa1e` |
| #227 | Records: the promotion #226 | `f5420a7` |

### How the text was approved

- **The details.** Randi confirmed each of them on 2026-12-31, and approved the exact wording the
  same day (DEC-103). The jury one names pre-production as the place the data fix ran, so the page
  still claims no production use.
- **The count.** He decided it on 2027-01-01 (DEC-104). The number used to grow after a role had
  ended.
- **The merges.** Each pull request reached `staging` with his approval, and the release had its
  own, after his Staging Preview review, as quoted above.

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time, passed on the promoted tree:
  - `check`: as one command, from a clean `.next`. Prettier, lint, the type check and content
    validation passed, 43 test files with 613 tests passed, and the build succeeded with 19
    pages;
  - release validation passed;
  - no public link was broken, and both PDFs were served (LinkedIn and the email link need a
    human);
  - the end-to-end suite, each engine in two halves with one worker: 512 passed, 4 skipped, and
    none failed. Before and after each half, the server on port 3000 was checked to serve this
    build. It ran again on the same build around the release, with the same result;
  - `audit:prod`: 0 vulnerabilities.
- **The package files.** Eight packages differ from the release before, all of them development
  tools. The `dependencies` in `package.json` are the same.
- **CI.** On `staging` at `f9fcbad` (run 53040496085), on #236 (run 53149688936) and on
  `9e666eb` (run 53151243285), `quality`, `audit` and `e2e` passed, with 613 tests, and 512
  passed and 4 skipped, and no test needed a retry. In all three, `audit` found 0
  vulnerabilities. CodeQL passed on #236 and on `9e666eb`.
- **A confidentiality scan.** It covered the 342 lines the promotion added, the commit messages
  since the last one and #236's text: the design reference's names, the products and services
  DEC-064 keeps out of public text, internal codes, private details, phone numbers, internal
  addresses, secrets, and email addresses other than the public one. It found none of them, and it
  found every example planted to test it.
- **The new tests were seen to fail without the change they guard** (#235).
- **Speed was not measured again.** The release changes no script, style, font or image, and the
  two pages gain 25 and 189 words of text.

### Production verification

The Production deployment succeeded 25 seconds after the merge, and `/` was first seen serving the
new build at 21:23:25, 30 seconds after it. The checks ran from 21:23 to 21:35 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live`: each Published page answers at the canonical address and declares it, and so do the sitemap and `robots.txt`; both résumés are PDFs, and `/resume.pdf` redirects permanently to the backend one; an unknown route is a 404; no Draft title shows | 35 of 35 |
| The approved details, each on its page, once | All of them |
| The footer's year, on all eight pages | 2027 |
| The résumés as served | Both byte for byte the committed files, and `/resume.pdf` answers 308 to `/resume/backend.pdf` |
| Production against the gated build, twice: every route's status, title, canonical address, social tags and card, its text and accessibility tree at 1280 and 360 px, the header's pixels on every route and the Explore further section's on `/`, `robots.txt` and the sitemap | Both readings matched in all 92 places |
| Production before the merge against production after it: only what this release changes may differ | Both readings: exactly the intended places differ, 33 of the 92 |
| The comparison's break test, one character changed in the home page's text | It failed on exactly that text |
| The Smoke Check workflow, after the Production deployment (run 53151290234) | Passed |

**What the comparison had to explain.** Before the merge, the tested build differed from
production in 33 of the 92 places, all intended:

- 24 are the text and the accessibility tree of six pages, the 404 page among them, at both
  widths. Only the footer's year differs: with the year set aside, all 24 are the same.
- 8 are the text and the accessibility tree of the two case studies, at both widths. A
  line-by-line comparison listed every line that changed: the approved details and the year.
- 1 is the sitemap, which gives both case studies their new date.

**The pages load the same scripts, stylesheet and font as before.** Of these 14 files, 13 are the
same byte for byte on the live site before and after the release. The other one is the bundle with
React in it, where Vercel writes the number it gives each deployment. Apart from that number it is
the same program: every one of its 100,062 tokens matches, except that 297 uses of local
variables carry another short name from the minifier.

### Since the merge

- **`staging` was synced** with `production` as `40a13a6`, a merge commit with no file changes on
  the gated tree (`git-workflow.md` §10). CI on the push (run 53151377087) passed: 613 tests,
  512 passed and 4 skipped, no retry, and 0 vulnerabilities.
- **Dependabot closed #228 and #231 by itself** within three minutes of the merge, because
  `production` now has their versions. It moved #229 to the next patch of the same tool, `tsx`
  4.23.17, which is not part of this promotion.

### Not checked by Claude

- The staging Preview, which sits behind the Vercel login. Randi reviewed it.
- The live site in Firefox and Safari. The end-to-end suite ran in three engines on the tested
  build.
- The speed of the live site after this release, for the reason above.
- LinkedIn and the email action, which need a human. Their addresses are unchanged.

## 2027-01-02 — promotion: a galaxy behind each mode hero

| | |
|---|---|
| Promoted | `staging` (`8653b6e`) to `production` as `5d80530`, through #240 |
| Merged | By Claude on 2027-01-02 at 13:40 (UTC+7), after Randi's Staging Preview review. He wrote "reviewed, merge #240 and sync staging" |
| Tree | `72514e4`, the same as `staging`'s and as the tree the release gate ran on |
| Content state | Unchanged: no claim, project, résumé, address or route. The only new words belong to the galaxies and appear only with them: a caption with each one's name and what a mouse can do, "We are here" at the Sun's place in the Milky Way, and the name of the button that pauses the movement |
| Purpose | Take a galaxy behind the hero of each mode live, in place of the light that followed the pointer (DEC-105), and let all three heroes fill the first screen where it shows (DEC-106). The record of #236 went with it, after waiting on `staging` for a real change (the backlog, section 1.4) |

### What went out

| PR | What it does | Commit on `staging` |
|---|---|---|
| #239 | `tsx`, a development tool, goes from 4.23.16 to 4.23.18 | `8653b6e` |
| #238 | A galaxy behind each mode hero (DEC-105, DEC-106) | `d9bfb81` |
| #237 | Records: the promotion #236 | `6119bde` |

Each pull request reached `staging` with Randi's approval, and the release had its own, as quoted
above. Phones, tablets and narrow windows show no galaxy and keep the shorter Backend and
Infrastructure heroes of DEC-095. #240 said so, and he approved the release with it.

### How it was gated

- **The release gate.** `SITE_URL=https://randi-fajar-wicaksono.vercel.app npm run
  release:check`, its steps run one at a time, passed on the promoted tree:
  - `check`: as one command, from a clean `.next`. Prettier, lint, the type check and content
    validation passed, 45 test files with 657 tests passed, and the build succeeded with 19
    pages;
  - release validation passed;
  - no public link was broken, and both PDFs were served (LinkedIn and the email link need a
    human);
  - the end-to-end suite, each engine in two halves with one worker: 517 passed, 20 skipped, and
    none failed. Skipped in Firefox and WebKit are the eight tests of the sky, which make one
    engine draw it in software, and the touch-screen test. One more is skipped in each, as
    before: scroll-driven timelines in Firefox, and Tab to a link in WebKit;
  - `audit:prod`: 0 vulnerabilities.
- **The package files.** One package differs from the release before, `tsx`, a development tool.
  The `dependencies` in `package.json` are the same.
- **CI.** On `staging` at `8653b6e` (run 53255334433), on #240 (run 53255499441) and on
  `5d80530` (run 53261440827), `quality`, `audit` and `e2e` passed, with 657 tests, and 517
  passed and 20 skipped, and no test needed a retry. In all three, `audit` found 0
  vulnerabilities. CodeQL passed on #240 and on `5d80530`.
- **A confidentiality scan.** It covered the 4,189 lines the promotion added, the commit messages
  since the last one and #240's text: the design reference's names, the products and services
  DEC-064 keeps out of public text, internal codes, private details, phone numbers, internal
  addresses, secrets, and email addresses other than the public one. Its only hits were two long
  numbers in the code of the sky, which are not phone numbers. It found every example planted to
  test it.
- **The new readability test was seen to fail** on all three pages with a sky that is not told
  where the words are (#238).
- **How the pages look, compared before the merge.** The tested build and the version then live
  were built on one computer and photographed from top to bottom: eight pages at six sizes, in a
  browser without a graphics chip. On two phones, on a tablet held either way and in a window
  800 px wide, every page is the same, pixel for pixel. At 1440 × 900 only the three modes
  differ, as intended: Overall gains the small arrow, and the Backend and Infrastructure heroes
  grow from 602 to 836 px.
- **The galaxies, on a graphics chip.** No test machine has one, so they were checked on a laptop
  with Intel HD Graphics 520 (#238). At rest Chromium draws 30 pictures a second, by design, and
  in use 60. Firefox draws 29, and in use 44 to 59. Neither draws any while they are paused or
  out of view.
- **Speed, compared before the merge.** PageSpeed cannot open the Preview, so Lighthouse ran on
  the same laptop, against the tested build and the version then live, both served there. With
  the galaxy, the median scores went from 100 to 96 on Overall, 97 on Backend and 99 on
  Infrastructure (five runs each). The galaxy appears after the page is ready, and the Speed
  Index counts that. On the phone profile they stayed within one point (seven runs each).
- **The merge waited for one finding.** When a browser is forced to draw the whole page through
  an emulated graphics chip, asking whether there is a real one took 0.2 to 3.4 seconds on the
  home page, and its score fell from 99 to 69. Ordinary computers do not draw that way. In two
  settings closer to a computer without a graphics chip, the home page went from 99 to 99 and
  from 99 to 100, and the release went ahead. Asking later, after the hero's entrance, would
  avoid the wait. Nothing was changed for it.

### Production verification

The Production deployment succeeded 44 seconds after the merge, and `/` was first seen serving the
new build at 13:41:13, 52 seconds after it. The checks ran from 13:41 to 13:46 (UTC+7):

| Check | Result |
|---|---|
| `npm run smoke:live`: each Published page answers at the canonical address and declares it, and so do the sitemap and `robots.txt`; both résumés are PDFs, and `/resume.pdf` redirects permanently to the backend one; an unknown route is a 404; no Draft title shows | 35 of 35 |
| The résumés as served | Both byte for byte the committed files, and `/resume.pdf` answers 308 to `/resume/backend.pdf` |
| Production against the gated build, twice: every route's status, title, canonical address, social tags and card, its text and accessibility tree at 1280 and 360 px, the header's pixels on every route and the Explore further section's on `/`, `robots.txt` and the sitemap | Both readings matched in 91 of the 92 places. The other was the header on `/` at 1280 px, drawn in its other known way |
| Production before the merge against production after it. The browser that reads them has no graphics chip and gets no galaxy, so nothing may differ | Both readings: the same 91 of the 92, and the same header |
| The comparison's break test, one character changed in the home page's text | It failed on exactly that text, and otherwise only on the known header variation |
| The galaxies, in Chromium on the laptop's graphics chip: sliding, turning, the black hole and the return, changing modes, the pause button, reduced motion, and a window too narrow for them | 15 of 15, with no error in the console. 30 pictures a second at rest, 60 in use, and none while paused or out of view |
| The Smoke Check workflow, after the Production deployment (run 53261514725) | Passed |

**What the comparison had to explain.** Only the header on `/` at 1280 px. It is drawn in one of
two ways at random, which earlier entries describe: 31 pixels at the edge of the mode switch, by
at most 2 of 255 levels. Before the merge, the tested build had matched production in all 92
places.

**The files the pages load** were compared with the tested build's, 14 of them. Ten are the same
byte for byte, and two differ only in the file names they hold. The other two are Next.js's own,
and Vercel adds a few lines to them when it builds.

### Speed on the live site

PageSpeed Insights, mobile (Lighthouse 13.9.0 in Chrome 159, emulated Moto G Power, Slow 4G),
against production, between 18:00 and 18:08 (UTC+7). Five runs per page, each a separate analysis,
read by their median (DEC-082):

| Page | Performance | LCP: median, highest | TBT: median, highest | Speed Index: median, highest | CLS |
|---|---|---|---|---|---|
| `/` | 100 in all five | 1.4 s, 1.5 s | 0 ms, 19 ms | 0.9 s, 1.6 s | 0 |
| `/backend` | 100 in all five | 0.9 s, 0.9 s | 0 ms, 49 ms | 0.9 s, 0.9 s | 0 |
| `/infrastructure` | 100 in all five | 0.9 s, 0.9 s | 0 ms, 29 ms | 0.9 s, 0.9 s | 0 |
| `/projects` | 100 in all five | 0.9 s, 0.9 s | 0 ms, 54 ms | 0.9 s, 0.9 s | 0 |
| `/projects/personal-developer-portfolio` | 100 in all five | 0.9 s, 0.9 s | 2 ms, 17 ms | 0.9 s, 1.0 s | 0 |

- **Every run is within the limits:** an LCP of at most 2.5 s and a CLS of at most 0.1
  (NFAC-PERF-001), and a Performance score of at least 90 (NFAC-PERF-002). INP still waits for
  real-user data: PageSpeed has none for this site.
- **The desktop profile** scored 100 in all 25 runs. Accessibility, Best Practices and SEO were
  100 in every run on both profiles.
- **PageSpeed does not measure the galaxies.** Its browser never asked for their script, which
  the page loads only with a mouse and in a wide window. Its desktop figures are those of the
  page without them.
- **Four more runs were started whose reports could not be retrieved,** three of `/` and one of
  `/infrastructure`. What they measured is not known.

With the galaxies, the live site was measured on the laptop's graphics chip instead: Lighthouse
12.8.2 in Chromium 151, its desktop profile, between 18:10 and 18:16, the three pages in turns:

| Page | Performance | LCP: median, highest | TBT: median, highest | Speed Index: median, highest | CLS |
|---|---|---|---|---|---|
| `/` | 87, 98, 97, 97, 98 | 0.5 s, 0.6 s | 42 ms, 198 ms | 1.8 s, 3.0 s | 0 |
| `/backend` | 99, 98, 98, 98, 95 | 0.5 s, 0.6 s | 83 ms, 146 ms | 1.5 s, 1.6 s | 0 |
| `/infrastructure` | 98, 99, 99, 99, 99 | 0.5 s, 0.5 s | 31 ms, 37 ms | 1.4 s, 1.5 s | 0 |

- **The medians, 97, 98 and 99,** are the ones measured before the merge or one point better.
- **The 87** is the first run of `/`, and the only one of the 15 below 90. In it the page took
  1.2 s to arrive, against 0.1 s in the other four. The server answered as fast as in those, so
  the delay was in the connection.

### Since the merge

- **`staging` was synced** with `production` as `18bf887`, a merge commit with no file changes on
  the gated tree (`git-workflow.md` §10). CI on the push (run 53261500769) passed: 657 tests,
  517 passed and 20 skipped, no retry, and 0 vulnerabilities.
- **Dependabot closed #229 by itself** two minutes after the merge, because `production` now has
  a newer `tsx` than the one it proposed.

### Not checked by Claude

- The staging Preview, which sits behind the Vercel login. Randi reviewed it.
- Safari itself, and a real phone or tablet. Safari's engine was tested in Playwright's build for
  Windows, and the phones and tablets were emulated.
- The live site in Firefox. The end-to-end suite ran in three engines on the tested build, and
  #238 checked the galaxies in Firefox.
- LinkedIn and the email action, which need a human. Their addresses are unchanged.
