# Randi W01

_An evolving engineering identity._

**Randi W01** is the personal engineering portfolio of **Randi Fajar
Wicaksono**, a software engineer across backend and infrastructure, based in
Sleman, Yogyakarta, Indonesia. W01 is its designation, the first generation
under this identity, and its design identity is Cinematic Blue Editorial.

It presents his work in three modes — Overall, Backend, and Infrastructure —
with his career, selected case studies, and the engineering approach behind
them. Checks in code keep records marked as draft, private or restricted off
the site, and a person stays responsible for marking each record correctly.

Randi W01 is one project in Randi's personal engineering collection, alongside
Regulus AL01. The two are independent: neither depends on the other, and they
do not integrate.

The project name belongs to the repository and its records. The website itself
leads with Randi's name. The repository, the Vercel project, and the package
keep their current names for now. Releases keep their version numbers, Version
1 through Version 3 so far.

**Live:** <https://randi-fajar-wicaksono.vercel.app/>

**Status:** Production. Version 3 is deployed from `production`, and each
release is verified against [`docs/release-checklist.md`](docs/release-checklist.md)
rather than inferred from a successful build. `npm run release:check` passes end to end: formatting,
linting, strict type checking, content validation, unit and component tests, a
production build, release validation, link validation, end-to-end and
accessibility tests across three browser engines, and a production dependency
audit.

---

## Technology

| Area       | Choice                                                   |
| ---------- | -------------------------------------------------------- |
| Runtime    | Node.js 24 LTS (pinned via `.nvmrc` and `.node-version`) |
| Framework  | Next.js 16 App Router                                    |
| UI         | React 19, Server Components by default                   |
| Language   | TypeScript 6, strict                                     |
| Styling    | Tailwind CSS v4, configured in CSS                       |
| Graphics   | WebGL 2 for the sky behind the heroes, no library        |
| Validation | Zod 4 plus custom cross-record validation                |
| Rich text  | react-markdown with raw HTML disabled                    |
| Testing    | Vitest, Testing Library, Playwright, axe-core            |
| CI         | GitHub Actions                                           |
| Hosting    | Vercel, deployed from `production`                       |

Framework versions are pinned exactly — no caret ranges — so builds are
reproducible.

---

## Architecture in one paragraph

Content lives in typed TypeScript modules. Zod parses every record at import, so
malformed content fails the build rather than reaching a page. A selector layer
is the only path from content to pages, and it applies a single eligibility
rule: Published, and classified Public or Sanitized. Project routes are
generated at build time from that selector, so an unpublished project has no
route, no sitemap entry, and no metadata — its absence is what hides it, not a
runtime check. The three modes (`/`, `/backend`, `/infrastructure`) share one
layout whose hero persists across a mode change, and only six client components
run in the browser.

Full detail: [`docs/architecture.md`](docs/architecture.md).

---

## Local setup

Requires Node.js 24. With `nvm`:

```bash
nvm use
npm ci
npm run dev
```

Optional environment configuration:

```bash
cp .env.example .env.local
```

`SITE_URL` is public metadata used for canonical links and social previews, not
a secret. It falls back to `http://localhost:3000` in development.

---

## Commands

| Command                    | Purpose                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------- |
| `npm run dev`              | Development server                                                                    |
| `npm run build`            | Production build                                                                      |
| `npm run check`            | Format, lint, typecheck, content validation, tests, build                             |
| `npm run test:run`         | Unit and component tests                                                              |
| `npm run test:e2e`         | End-to-end and accessibility tests against a production build                         |
| `npm run validate:content` | Structural content validation                                                         |
| `npm run validate:release` | Launch gate — content completeness and placeholder scan                               |
| `npm run check:links`      | Link validation — every public link and file resolves (needs network)                 |
| `npm run check:contrast`   | Prints the colour contrast matrix; the gate itself is a test                          |
| `npm run audit:prod`       | Production dependency audit                                                           |
| `npm run release:check`    | The whole release gate: `check`, release and link validation, end-to-end tests, audit |

`npm run check` is what CI runs. Run it before opening a pull request.

---

## Content structure

```text
src/content/
├── site.ts               Site name, links, metadata defaults
├── profile.ts            Professional identity
├── modes.ts              The hero copy for each of the three modes
├── career.ts             The career chapters on the Overall page
├── experience.ts         Work history
├── discipline-pages.ts   The Backend and Infrastructure pages below their heroes
├── practices.ts          How I approach engineering
├── toolkits.ts           Grouped tool lists on the Backend and Infrastructure pages
├── skills.ts             Technical skills and classification
├── credentials.ts        Education, certifications, and languages
├── resume.ts             The two résumés, one per variant
├── contact.ts            Email and external profiles
├── media.ts              Images and their alt text
├── project-overviews.ts  Résumé projects shown briefly, without a case study
├── content-set.ts        Every record, assembled for validation
└── projects/
    ├── index.ts          The project registry
    └── *.ts              One module per case study
```

### Adding or updating a project

1. Create `src/content/projects/<slug>.ts` using `defineProject`.
2. Register it in `src/content/projects/index.ts`.
3. Run `npm run validate:content`.
4. Set `publicationStatus: "published"` only when the content is complete,
   truthful, and confidentiality-reviewed.

Validation errors name the content type, the record, and the exact field path.

---

## Publication and confidentiality

Three independent axes govern every record:

- **Publication Status** — does the website show it? (`draft`, `published`, `archived`)
- **Delivery Status** — what is the real state of the work? (`completed`, `production`, …)
- **Confidentiality** — is it safe to publish at all? (`public`, `sanitized`, `private`, `restricted`)

Two rules that are easy to get wrong:

**Draft hides content from the website, not from GitHub.** This repository is
public, so every string in `src/content/` must already be safe to read
directly, whatever its publication status.

**`production` requires proof.** The status is rejected unless the record
carries a verified `productionConfirmation`. Work that did not reach production
cannot claim it.

Private and Restricted material — raw AI session exports, company documents,
internal identifiers, customer or student data, unsanitized screenshots — never
enters this repository at all.

---

## Testing

Domain logic is test-driven: schema rules, publication and confidentiality
filtering, selectors, and validation all have tests written before the
implementation. End-to-end tests run against a production build on Chromium,
Firefox, and WebKit, including axe scans where critical and serious findings
fail the run.

Two tests are load-bearing rather than routine:

- An unknown slug and an unpublished slug must return **byte-identical**
  responses. Two 404s with different copy would still leak.
- Every release-validation rule is asserted in **both** directions: it fires
  against content that violates it, and stays quiet against real content. Only
  the second half would leave a broken rule and a satisfied rule looking
  identical.

Release validation failed for the whole of development, which is what made
building against placeholder content safe. It passes now, so each rule is
exercised against a deliberately violating fixture instead.

---

## CI/CD

Pull requests to `production` and `staging`, and pushes to either, run three
jobs, two of which are required:
`quality` (format, lint, typecheck, content validation, tests, build) and `e2e`
(all three browser engines plus accessibility). The job names are matched by
exact string in the branch ruleset, so renaming one silently detaches the
required check.

The third, `audit`, runs the production dependency audit and is deliberately
**not** required. An advisory published upstream overnight would otherwise block
every merge, including a revert needed during an unrelated incident. It reports
on every change without holding the merge button hostage.

`production` is the live site, and `staging` is pre-production: the next
release, assembled from reviewed pull requests and checked on a Vercel Preview
before one promotion pull request takes it live. Work happens on short-lived
task branches and merges by squash after review; merges into `production`
deploy automatically. Deployment success is not acceptance — production is
verified manually against [`docs/release-checklist.md`](docs/release-checklist.md).

`production` is protected by a branch ruleset with no bypass actors, so it
applies to the repository owner too: pull request required, squash merge only,
both checks green, linear history, force pushes and deletions blocked. `staging`
has its own ruleset, which blocks deletion and force pushes and nothing more, so
the sync merge from `production` can still be pushed directly.

The release audit workflow is manual rather than automatic, because running the
full gate on every push would be slow without being more informative. Running it
end to end for the first time is what surfaced four defects — including a script
declared in `package.json` that had never been written, and a workflow that had
never once been dispatched.

A separate scheduled workflow runs the dependency audit daily. A vulnerability
is published on its author's timetable, not on the cadence of pull requests: a
high-severity advisory once reached `production` through thirteen consecutive
green CI runs, because at the time the audit ran only at a release.

---

## Deployment

Vercel Git integration: `production` produces Production Deployments; `staging`
and task branches produce Preview Deployments, which require a Vercel login and
are not indexed. Rollback is available through Vercel for urgent
recovery, followed by a source correction so the two never stay inconsistent.

**Docker** is a post-launch enhancement for portability and is deliberately not
on the launch path.

---

## AI-assisted development

This project was built with substantial AI assistance — repository analysis,
implementation planning, scoped code generation, and test authoring.

Randi retains responsibility for the requirements, the architecture, reviewing
every change, testing, security, and every final decision. Where an AI-proposed
approach conflicted with the approved design, the conflict was recorded and
resolved explicitly rather than absorbed silently.

Raw AI session exports are never published.

---

## Documentation

| Document                                                 | Contents                                               |
| -------------------------------------------------------- | ------------------------------------------------------ |
| [`docs/architecture.md`](docs/architecture.md)           | How the system is built and why                        |
| [`docs/release-checklist.md`](docs/release-checklist.md) | The ordered gate before going public                   |
| [`docs/release-audit.md`](docs/release-audit.md)         | Dated audits: what was found, decided, and deferred    |
| [`docs/content-authoring.md`](docs/content-authoring.md) | How to write and publish content truthfully            |
| [`docs/product/`](docs/product/)                         | PRD, acceptance criteria, UX/UI spec, technical design |
| [`docs/governance/`](docs/governance/)                   | Git workflow and GitHub configuration                  |
| [`docs/plans/`](docs/plans/)                             | Implementation plans, for v1 and V3                    |

---

## License

[MIT](LICENSE) © 2026 Randi Fajar Wicaksono
