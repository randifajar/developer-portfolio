# Architecture

How this portfolio is built, and why. For the phase-by-phase build sequence see
`docs/plans/2026-08-04-portfolio-implementation-plan.md`.

---

## The shape of it

A statically generated Next.js App Router site with no database, no runtime API,
and no CMS. Content lives in typed TypeScript modules, is validated at build
time, and reaches pages through a single filtering layer.

```text
src/content/*.ts          Typed content modules, authored by hand
        ↓                 Zod parses at import — invalid data fails the build
src/domain/content/       Schemas, cross-record validation, selectors
        ↓                 One eligibility rule applied in one place
src/components/**         Server Components receiving filtered view data
        ↓
Static HTML               One page per Published project, and nothing else
```

---

## The one rule that matters

**A page never touches raw content.**

Every read goes through `src/domain/content/selectors.ts`, which applies one
eligibility test:

```ts
publicationStatus === "published" &&
  confidentialityClass in { public, sanitized }
```

Draft, Archived, Private, and Restricted records are removed before any
component sees them. This is enforced by lint, not convention:
`no-restricted-imports` blocks `src/content` imports from `src/app` and
`src/components`.

The rule has no exceptions. Site configuration has no publication status and
needs no filtering, but it is still exposed through `getSiteConfig()` rather
than imported directly — a boundary with carve-outs is one people learn to
route around.

**If you need content in a component, add or extend a selector.** Overriding the
lint rule is almost always the wrong fix.

---

## Three independent axes

A common mistake is collapsing these into one field. They answer different
questions.

| Axis | Question | Values |
|---|---|---|
| Publication Status | Does the website show this? | `draft`, `published`, `archived` |
| Delivery Status | What is the real state of the work? | `personal-project`, `in-development`, `completed`, `internal-release`, `proof-of-concept`, `production`, `archived` |
| Confidentiality | Is this safe to publish at all? | `public`, `sanitized`, `private`, `restricted` |

A project can be genuinely `completed` while its case study is still `draft`.
A `sanitized` case study is publishable; a `restricted` one never is, whatever
its publication status says.

`production` is special: it requires an explicit `productionConfirmation`
object, so the label cannot be applied by accident. Work that did not reach
production must not claim it.

---

## How unpublished projects stay hidden

Not by a runtime check. By not existing.

`src/app/projects/[slug]/page.tsx` sets `dynamicParams = false` and generates
params only from `getPublishedProjects()`. An unpublished project therefore has:

- no generated route
- no sitemap entry
- no metadata

An unknown slug and a Draft slug produce **byte-identical** 404 responses —
asserted in `e2e/navigation.spec.ts`, not merely assumed. Two 404s with
different copy would still leak.

`robots.ts` deliberately disallows nothing. A disallow entry would publish the
existence of the paths it is trying to hide.

The Not Found copy is tested against phrases like "not yet published" and
"private", because helpful-sounding wording is the easiest way to undo this.

---

## Two validation modes

Splitting these is what makes it possible to build against placeholder content.

**Structural** (`npm run validate:content`) runs on every pull request. Its
cross-record rules cover uniqueness, references, at most one active résumé per
variant, no Published private content, complete Published projects, career
chapters inside their roles' dates, at most one intro per mode, every intro
naming the engineer, and no project listed both as a case study and as an
overview (DEC-091). Passes today.

**Release** (`npm run validate:release`) runs before a release. It adds the
launch-readiness rules — among them, since V3 P5b, a Published intro for every
mode, because a mode without one would render no h1 — and a deep placeholder
scan across every Published record type. It failed for the whole of v1's
development, by design, and passed from 2026-08-09, when the launch content was
completed. From V3 P10 it failed on one condition, deliberately: the V3 hero
photograph was not supplied yet (OPEN-010). It arrived on 2026-11-21, and the gate
passes again. Since 2026-12-22 it also requires exactly one active Published
résumé of each variant (DEC-094).

That gate is the mechanism keeping Draft content out of production: Draft
records are ignored, and Published ones must be complete. Each rule is asserted
in both directions — it fires against content that violates it and stays quiet
on the real content — because a broken rule and a satisfied one otherwise look
identical.

The placeholder scan skips non-rendered keys such as ids, because an id like
`experience-placeholder-current` is internal bookkeeping no visitor reads.

---

## Client JavaScript

V3 allows six Client Components (DEC-057, Technical Design 13.4), and uses all
six:

| Component | Why it runs in the browser |
|---|---|
| `mode-switch.tsx` | The current mode comes from the pathname |
| `resume-menu.tsx` | Arrow keys, focus on open, and the "this page" marker. Open, close, and Escape are the native Popover API, so the menu works without JavaScript |
| `copy-email.tsx` | Clipboard access; it renders nothing where the browser cannot copy |
| `mode-hero.tsx` | The hero of the three mode routes, in the `(modes)` layout so it persists across a mode change (V3 P5). It picks the intro by pathname, gives the hero the mode's height (DEC-095, DEC-106), owns scroll and focus after a mode change (UX3 6.5), animates the change (V3 P8, with `mode-hero-motion.ts`: Web Animations, nothing under reduced motion), and brings the sky behind it (`use-mode-sky.ts`, below). `history-traversal.ts`, which the header installs, tells it Back and Forward from a click |
| `overall/career-journey.tsx` | Pins the career chapters on wide screens with motion allowed, and follows the scroll position (V3 P8). Stacked without JavaScript, below 900 px, and under reduced motion |
| `project/project-filter.tsx` | The projects filter, its state in `?discipline=` (V3 P7). It also exports `ProjectsBackLink`, the case study's way back to the filtered view. Without JavaScript every project shows |

`resume-menu.tsx` also exports `ResumeMenuTrigger`, a second button that opens
the same menu, used by the Overall page's Explore further. It is part of the
menu, not a seventh island.

`ModeHero` wraps the page below it rather than sitting beside it. React runs
layout effects children first, so the router's scroll handler for the page
runs before the hero's reset, and the reset decides where a mode change lands.
The layout reads the intros on the server and passes them in as plain data.

### The sky behind the heroes

The galaxies behind the mode heroes (UX3 8.3, DEC-105) are WebGL 2, written for
this site, with no library. They are not a Client Component of their own:
`ModeHero` loads them with `import()` after the page, and only where they can
show. The chunk is about 60 kB compressed. If anything about it fails, the hero
stays as it is.

```text
src/components/layout/
├── use-mode-sky.ts     When the sky comes and goes, and whether it is paused
├── mode-sky-note.tsx   Its caption, the pause button, "We are here"
└── mode-sky/
    ├── sky.ts          The page's side: pointer, words, scrolling, slow computers
    ├── scene.ts        What goes on in the sky, and how a picture of it is drawn
    ├── shaders.ts      The programs the graphics chip runs
    ├── graphics.ts     WebGL, reduced to what the sky needs
    ├── galaxies.ts     What the three galaxies are made of, and how they stand
    ├── star-field.ts   Where each of their 44,000 stars is
    ├── night-sky.ts    The real stars over Yogyakarta, from real-stars.ts
    ├── disturbance.ts  How stars move when a mouse goes through them
    ├── gesture.ts      Tells a drag from a hold
    ├── captions.ts     What the hero says about it, and where it can show
    └── noise.ts, rotation.ts, easing.ts
```

Three things in it are easy to undo by accident:

- **Starting must not hold up the page.** A browser has to compile the drawing
  programs, and an earlier version made it wait for six seconds. So noise comes
  from a table, star places are worked out in TypeScript, and nothing asks a
  program whether it is ready before it is.
- **Words decide how bright the sky may be.** `sky.ts` measures where the hero's
  words and the header's controls are, and the last shader keeps the sky dark
  there. Text that is added to the hero needs one of the attributes it looks for.
- **A test machine has no graphics chip.** The sky refuses graphics drawn by the
  processor, so every end-to-end suite but one sees the hero without it.
  `e2e/mode-sky.spec.ts` makes Chromium draw it anyway, coarsely. How it looks is
  judged by a person, on a computer with a graphics chip
  (`docs/release-checklist.md`).

The page learns about the sky from attributes on `<html>` (`data-sky` and its
relatives), which `globals.css` reads. They exist only while it shows.

v2's `mobile-navigation.tsx` was removed in P4 with the mobile menu: the V3
header has no menu.

Everything else is a Server Component. `Header` and `Footer` compose the
islands but stay server-rendered — marking them `"use client"` would pull the
whole chrome and everything it imports into the browser bundle.

Markdown rendering has raw HTML **disabled** and it stays that way. Enabling
`rehype-raw` would turn every content field into an injection surface. Three
tests assert that a script tag, an `img onerror`, and an iframe all fail to
become live elements.

---

## Layout of the source

```text
src/
├── app/          Routes, metadata, sitemap, robots, OG image
│   └── (modes)/  Overall, Backend, Infrastructure, sharing one layout and hero
├── components/
│   ├── layout/   Header, mode switch, Résumé menu, mode hero, Footer, Section
│   ├── overall/  The seven sections of the Overall page (V3 P5)
│   ├── modes/    The Backend and Infrastructure sections (V3 P6)
│   ├── shared/   Pieces two pages share, such as the project rows
│   ├── project/  Card, sections, responsibility split, navigation
│   └── ui/       Primitives everything composes from
├── content/      Typed content modules — the only data source
├── domain/
│   ├── content/  Types, schemas, define helpers, validation, selectors
│   ├── metadata/ Metadata construction
│   └── projects/ Delivery status labels, adjacent navigation
└── lib/          Constants, environment parsing, date and count formatting
```

`domain/` holds pure logic and is where the correctness-critical tests live.
`content/` holds data, not behaviour. `components/` holds presentation and
never filters.

---

## Commands

```bash
npm run dev              # development server
npm run check            # format, lint, typecheck, validate, test, build
npm run test:run         # unit and component tests
npm run test:e2e         # end-to-end and accessibility, production build
npm run validate:content # structural validation
npm run validate:release # launch gate — expected to fail until content is final
```

`npm run check` is what CI runs as the `quality` job. The job names `quality`
and `e2e` are matched by exact string in the branch ruleset, so renaming one
silently detaches the required check.

---

## Deliberate non-goals

No database, CMS, authentication, admin dashboard, contact form, API routes,
state-management library, UI component library, animation framework, or
analytics. Each is excluded by an approved decision, not an oversight.

Docker is a post-launch enhancement and must not block launch.

---

## Where the boundaries allow change

Pages depend on selector functions rather than raw content arrays. A future
migration to a CMS, an API client, or a database replaces the selector
implementations without touching a single component.

That boundary exists because it is useful now — one filtering rule in one place
— not to imitate infrastructure the project does not have.
