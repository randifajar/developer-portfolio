# Release Checklist

The ordered gate between the current repository and a public production site.
Each step must pass before the next. Nothing here is optional.

Source: Implementation Plan section 11, NFAC launch quality gate, and
`docs/governance/github-configuration.md` section 9.

---

## Before you start

Two facts govern everything below.

1. **Draft hides content from the website, not from GitHub.** The repository is
   public once visibility is switched, so every string in `src/content/` must
   already be safe to read directly, regardless of publication status
   (ADR-011).
2. **Release validation is expected to fail today.** It refuses Draft
   placeholder content by design. Step 2 passing for the first time is the
   signal that content work is genuinely complete — not an obstacle to work
   around.

---

## 1. Structural validation

```bash
npm run validate:content
```

Must exit 0. Enforces the cross-record rules: unique ids and slugs,
valid references, at most one active Resume per variant, no Published private or restricted
content, complete Published projects, featured projects Published, unique
featured priorities, Production requiring confirmation, safe URLs, PDF resume
path, local media paths.

## 2. Release validation

```bash
SITE_URL=https://<production-domain> npm run validate:release
```

Must exit 0. This is the first time it ever should. It additionally requires:

- at least two Published projects
- both confirmed launch case studies Published
- exactly one active Published Resume per variant, backend and infrastructure
- a Published profile, experience, skills, and AI practices
- **no placeholder markers anywhere in public content**
- an absolute HTTPS `SITE_URL`
- email, LinkedIn, and GitHub links present
- a Published social sharing image

## 3. Content approval — Randi only

Read every Published string. Claude cannot perform this step: these are factual
claims about real work.

- [ ] Every claim is truthful and verifiable
- [ ] Personal contribution is separated from team contribution
      (NFAC-CONTENT-002)
- [ ] Delivery status matches reality. `Production` is used **only** where
      deployment was actually verified, and carries a `productionConfirmation`
- [ ] No invented metrics or numeric impact (FAC-PUBLISH-005)
- [ ] Resume, portfolio, and LinkedIn do not materially contradict each other
      on name, role, employer, dates, or contact details (NFAC-CONTENT-005)

## 4. Confidentiality review

Check the **working tree, Git history, and Actions logs** — not just the current
files. A file removed from the current branch remains in history.

```bash
git grep -n -i -E 'password|secret|token|api[_-]?key|private[_-]?key|mongodb|internal'
git grep -n -E '\b[A-Z]{2,}_[0-9]' $(git rev-list --all)
```

- [ ] No credentials, tokens, or keys
- [ ] No internal identifiers, ticket codes, or partner system names
- [ ] No internal URLs or private repository links
- [ ] No customer or student data
- [ ] No raw Claude, Codex, or ChatGPT session exports
- [ ] No unsanitized screenshots or restricted diagrams
- [ ] Each professional case study has documented owner confirmation
      (NFAC-PRIV-004)

### Public visibility switch

Only after step 4 passes **against history**, switch the repository from Private
to Public. Once public, hiding a file from the current branch does not remove it
from previous history.

## 5. Link validation

```bash
npm run check:links
```

Requires network access. Each destination is reported as one of four outcomes:

| Outcome | Meaning |
|---|---|
| `ok` | Requested and answered, or the file resolves in `public/` or an App Router route |
| `manual` | An automated request cannot answer this — see below |
| `pending` | Authored only in non-public content, so an absent target is expected |
| `BROKEN` | Publicly visible and unreachable. Exits non-zero |

`manual` is not a pass. LinkedIn answers automated requests with HTTP 999
regardless of whether the profile exists, and email deliverability cannot be
checked without sending mail. Both need a human.

- [ ] `npm run check:links` reports no `BROKEN` link
- [ ] Every `pending` link is intentional, not a file that was forgotten
- [ ] LinkedIn, GitHub, and the email action opened by hand and confirmed to
      resolve to the approved destinations

## 6. Resume validation

- [ ] `public/resume/backend.pdf` and `public/resume/infrastructure.pdf` exist and are
      valid PDFs, and each is the file Randi confirmed
- [ ] Exactly one Resume record of each variant is active and Published
- [ ] Both return 200 in production, and `/resume.pdf` redirects permanently (308) to
      the backend one
- [ ] The Resume opens in browsers that render PDFs inline and in those that
      download instead (NFAC-COMPAT-003)

## 7. Accessibility audit

```bash
npm run test:e2e
```

Automated scanning covers roughly a third of WCAG issues. It is a floor.

- [ ] Zero critical or serious axe findings on Home, Projects Index, one
      Project Detail, and Not Found
- [ ] **Manual keyboard pass**: every action reachable by Tab, focus always
      visible, mobile menu fully operable, no keyboard trap
- [ ] Colour contrast verified on any new colour pairing

## 8. Performance audit

Lighthouse against the deployed preview for Home, Projects Index, and one
Project Detail.

- [ ] LCP ≤ 2.5s, CLS ≤ 0.1, INP ≤ 200ms (NFAC-PERF-001, P0)
- [ ] Lighthouse Performance ≥ 90 (NFAC-PERF-002, P1). A lower score needs a
      documented reason and Product Owner approval — most likely cause is the
      hero photograph, so check its dimensions and format first
- [ ] PageSpeed's mobile figures read as the median of at least five runs per
      page, never one (DEC-082). Its browser sometimes paints nothing for a
      second or more after the page has loaded, which alone turns a 0.9 s Speed
      Index into 2–4 s; treat such a run as noise. Start each run after the
      previous one finishes: PageSpeed merges simultaneous analyses of one
      address into a single run. The release audit's entry "2026-11-30 —
      backlog item 9 closed" shows how these runs were told apart

```bash
npm run audit:prod
```

- [ ] Critical vulnerabilities resolved; high-severity resolved or documented

## 9. Production smoke test

Deployment success is **not** acceptance (NFAC-CICD-004). Check the live site:

- [ ] `SITE_URL=https://<production-domain> npm run smoke:live` passes: every
      Published page answers at the canonical address and declares it, the
      sitemap and `robots.txt` agree, the résumé is a PDF, and nothing Draft
      shows (DEC-077). The Smoke Check workflow runs the same check after each
      Production deployment; this is the manual form of it
- [ ] `/` renders with correct identity and positioning
- [ ] `/projects` lists every Published case study
- [ ] Each Published Project Detail route opens directly, not only by clicking
      through
- [ ] Both résumés open, and `/resume.pdf` resolves to the backend one
- [ ] Email, LinkedIn, and GitHub links work
- [ ] Mobile layout at 320px has no horizontal overflow
- [ ] An invalid route shows Not Found
- [ ] **No Draft content is reachable anywhere**
- [ ] Social preview renders correctly when the URL is shared

## 10. Rollback verification

Prove recovery works *before* it is needed.

### Hosting rollback

1. In Vercel, promote the previous deployment.
2. Confirm the site serves it.
3. Roll forward again.

### Source rollback

1. `git revert` the squash commit on a task branch.
2. Open a pull request to `production`, let CI run, merge.
3. Confirm the deployment reflects the revert.

**Exercised end to end on 2026-08-17**, in both directions, against the live
site. Full record in [`release-audit.md`](release-audit.md).

| Interval | Measured | Measured again |
|---|---|---|
| Local gate (`check` + `test:e2e`) | 6m25s | 6m25s |
| Push → CI green, i.e. mergeable | **6m55s** | **6m44s** |
| Merge → production serving it | 23s | 31s |

**Budget about seven minutes from push, thirteen from decision.** Deployment is
negligible; essentially the whole cost is the CI cycle the ruleset makes
unavoidable. Four things learned by doing it, each of which would have cost
more to learn during an incident:

- **A revert is all-or-nothing.** It takes back everything in the commit, not
  the part you wanted. Keep decision records in separate commits from the
  changes they explain.
- **Check production more than once.** Two fetches seconds apart returned
  different builds before propagation settled.
- **A flaky required check blocks the rollback.** `quality` gates precisely the
  pull request you need to merge fastest.
- **Confirm the restore by tree, not by eye.** `git diff <pre-incident-sha> HEAD`
  returning empty is the only proof the round trip was lossless.

Hosting rollback alone leaves source and production inconsistent (TD 25.2). Any
urgent hosting rollback must be followed by a source correction — otherwise
Vercel serves an older build while `production` still contains the change that
caused the problem, and the next merge silently reintroduces it.

**A pull request is the only route.** The `Protect production` ruleset blocks
direct pushes and requires `quality` and `e2e` to pass, so the fastest possible
source correction costs one full CI cycle. Budget for that rather than
discovering it mid-incident.

**Never amend or force-push to recover.** The repository is public, so
rewriting a pushed commit permanently publishes the pre-rewrite SHA to event
archives outside this repository's control. Always revert forward with a new
commit.

---

## Promotions

Every release after the first goes live through one promotion pull request,
`staging` to `production` (`docs/governance/git-workflow.md` section 11). These
steps happen in order:

1. `staging` is in sync with `production`.
2. Randi reviews the staging Preview with the checklist below.
3. `SITE_URL=https://<production-domain> npm run release:check` passes on the
   exact tree being promoted.
4. When the promotion pull request says nothing on the site changes, the builds
   show it ("When nothing on the site should change", below).
5. Randi approves the merge in the conversation.
6. After the merge, production is checked (step 9 above) and `staging` is synced
   again.

The Preview review and the production check answer different questions. The
review asks whether this release is what Randi wants. The production check asks
whether production serves it. Neither replaces the other.

### Staging Preview review (Randi)

The Preview sits behind Randi's Vercel login, so nobody else can do this review.
The promotion pull request lists the pages its release touches. Start with those
pages, then give every page the quick pass below.

**Before you start.** Open the `staging` Preview from the Vercel dashboard, or
from the deployment link on the promotion pull request. Check that the commit it
was built from is the head the pull request names.

#### Pages

- [ ] Overall (`/`), Backend (`/backend`), and Infrastructure (`/infrastructure`)
- [ ] Projects (`/projects`) and each Published case study
- [ ] Every page the promotion pull request lists as changed

#### Interactions

- [ ] The mode switch: each mode opens, the change animates, and the current mode
      is marked
- [ ] The Résumé menu opens, lists only the résumés that are published, and each
      one downloads
- [ ] The projects filter: All, Backend, and Infrastructure work, and the choice
      survives a reload and Back
- [ ] On a wide screen, the pinned career sequence scrolls through its chapters
- [ ] The sky, on a computer with a graphics chip, since no test machine has one: each
      mode shows its galaxy, dragging turns it, holding opens the black hole and everything
      comes back, and the button pauses it (DEC-105)
- [ ] Each "Read the case study" link opens its page, and no overview is a link

#### Responsive

At 320, 390, and 768 px wide, and in a desktop window:

- [ ] Nothing runs off the side of the page, and nothing scrolls sideways
- [ ] The header fits, and the hero's photograph and text do not overlap
- [ ] Rows, lists, and the footer read in order

#### Visual regressions

Compare each page with the live site:

- [ ] Nothing changed that the pull request does not list
- [ ] Type, spacing, colour, and images look as they did, apart from what changed
      on purpose
- [ ] With the operating system's reduced-motion setting on, the content is still
      readable and nothing moves that should stay still

#### Link previews, when the cards change

- [ ] Each changed page's social card, its `og:image`, shows the right title and
      reads correctly

**Then.** Either approve the promotion in the conversation, or list what to
fix. A fix goes to `staging` through its own pull request, and the Preview is
reviewed again.

### When nothing on the site should change

A promotion of documentation, tests or tooling says the site stays as it was.
That is a claim to check, not to assume. Tailwind writes a rule for each class
name it recognises in the files it reads, whether a page uses it or not, so a
change that touches no page can still change the stylesheet, and with it every
page that links the stylesheet. `src/app/globals.css` names `src/` as Tailwind's
only source, so a change to `docs/`, `tests/` or `scripts/` no longer adds a
rule, but tooling under `src/` still can, and a change to the build's
configuration or dependencies can change the build in other ways. Before `src/`
was named, Tailwind read every file git does not ignore: the release audit's
entry "2026-12-08 — promotion: the record of #172 and the coverage pattern"
records the break test that showed it.

Build both trees in the same checkout, one after the other, each from a clean
`.next` with the same `SITE_URL`. Take both snapshots with the promoted tree's
tool, since `production`'s tree may predate it, and write them outside the
checkout, so that it holds only the tree being built:

```bash
git switch --detach origin/production
npm ci
rm -rf .next && SITE_URL=https://<production-domain> npm run build
git switch --detach origin/staging
npm ci
npm run compare:builds -- snapshot ../production-build.json

rm -rf .next && SITE_URL=https://<production-domain> npm run build
npm run compare:builds -- snapshot ../staging-build.json
npm run compare:builds -- compare ../production-build.json ../staging-build.json
```

- [ ] The comparison exits 0. Every file under `.next/static` and
      `.next/server/app` is the same in both builds once the build ID is set
      aside: each route's HTML and payload, the scripts, the stylesheet, the
      fonts, the social cards, `robots.txt` and the sitemap
- [ ] Its break test fails it. Add one class name the site does not use, written
      in Tailwind's notation (an arbitrary value, such as a top margin of
      13.37 px), to a comment in a file under `src/`, where Tailwind reads it.
      Build again the same way, take a third snapshot, and compare it with the
      second: the stylesheet and every file that names it must differ. Then undo
      the change, and never commit it: a class name committed anywhere under
      `src/`, in a comment or not, becomes a rule in the site's stylesheet

The comparison replaces neither Randi's Preview review nor the production check
after the merge. Vercel builds the tree itself, and the production check compares
what it then serves.

---

## After launch

Completed 2026-08-10. Recorded in [`release-audit.md`](release-audit.md).

- [x] Enable private vulnerability reporting (now that the repository is public)
- [x] Confirm Dependabot is opening pull requests — five raised, two merged,
      three closed by the version ceilings in `dependabot.yml`
- [x] Set repository description and topics

The `Protect production` ruleset, secret scanning, push protection, Dependabot
alerts and security updates, and CodeQL default setup were applied in the same
pass and verified through `GET /repos/.../rules/branches/production`, which
returns what GitHub actually evaluates.

Two Advanced Security sub-features — non-provider secret patterns and validity
checks — require a paid plan and are recorded as unavailable rather than as
done.
