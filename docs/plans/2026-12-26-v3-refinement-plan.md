# V3 Refinement Plan

## Document Information

| Field | Value |
|---|---|
| Date | 2026-12-26 |
| Status | **Done.** Live since the promotion of 2026-12-27 (#226) |
| Source | A review of the live site, checked against the repository and in a browser on 2026-12-26, and Randi's answers of the same day (DEC-095 to DEC-099) and the next (DEC-100 to DEC-102) |
| Scope | Refine V3, not redesign it. The three modes, the design system, the routes, the résumé addresses, the content-governance and confidentiality rules, and the release gate stay as they are |
| Delivery | Six pull requests into `staging`, each gated in full and merged only with Randi's approval. Then one promotion, after his Staging Preview review and with its own approval |

---

## 1. Findings

| ID | Finding | Pull request |
|---|---|---|
| V3R-01 | On wide screens the surname crosses the photograph and loses its contrast | 1 |
| V3R-02 | Every case study offers the backend résumé, the Jenkins one included | 2 |
| V3R-03 | The portfolio's own case study still describes Version 1 | 4 |
| V3R-04 | Nearly half of the Backend and Infrastructure heroes is empty | 1 |
| V3R-05 | Selected work starts about five screens down the Overall page | 3 |
| V3R-06 | The Backend page describes the same work up to four times | 3 |
| V3R-07 | The Infrastructure page says what the role was not, rather than what it covered | 3 |
| V3R-08 | "Company" and some bullets of ended roles read as a current job | 3 |
| V3R-09 | The project overviews do not say what Randi did | 3 |
| V3R-10 | The projects filter outlasts the project it belongs to, and the two back links on a case study disagree | 2 |
| V3R-11 | There is no section for personal projects | Deferred (section 3) |
| V3R-12 | The portfolio's case study makes absolute promises about confidentiality | 4 |

Three defects the review did not list belong to the same parts of the page, and go with
pull request 1:

- **The Résumé menu opened away from its button** on wide screens, by 40 px at 1280 px and
  360 px at 1920 px, and on top of it at 360 px, where the header wraps to two rows.
- **The hero's text could stay invisible.** A visitor who pressed another mode and returned
  within about a third of a second, while the text was still leaving, was left with an empty
  hero until the next mode change. The first correction (#218) missed one moment: a visitor
  who returned just as the text had left got the text of the mode they had come back from. A
  second correction followed on the same day.
- **Back between modes could be taken for a click.** It was, for a visitor whose first page
  was a projects page: focus moved to the heading, which Back should leave alone.

Two more turned up while the text was being prepared. Each has a pull request of its own:

- **Both résumés promised more of this site than its checks guarantee** (5), as its case
  study did (V3R-12).
- **Dates broke across two lines**, such as "Aug" and "2026 – Nov 2026" (6): in the role
  facts of the Infrastructure page and in the education list of the Overall page, on wide
  screens and on many phones.

---

## 2. Pull requests

| Order | Contents | State |
|---|---|---|
| 1 | Hero layout, header alignment, Résumé menu position | Merged into `staging` on 2026-12-26 (#218), with a second correction to the hero's text the same day (#219) |
| 2 | Résumé and back links on case studies | Merged into `staging` on 2026-12-26 (#220) |
| 3 | Text of the Overall, Backend, Infrastructure and Projects pages | Merged into `staging` on 2026-12-27 (#222) |
| 4 | The portfolio's own case study | Merged into `staging` on 2026-12-27 (#223) |
| 5 | The line about this site in both résumés | Merged into `staging` on 2026-12-27 (#224) |
| 6 | Dates kept on one line | Merged into `staging` on 2026-12-27 (#225) |

All of it went live on 2026-12-27 with the promotion #226, after Randi's Staging Preview review.
The release audit records how it was gated and verified, and the speed of the live site after it.

---

## 3. Not in this plan

- **The Jenkins case study's wording.** Randi approved it word for word on 2026-12-21
  (DEC-093).
- **A section for personal projects.** None is ready to publish, and a Draft record in a
  public repository is itself public (DEC-085).
- **New case studies or overviews.** Each needs its facts and its approval from Randi first.
