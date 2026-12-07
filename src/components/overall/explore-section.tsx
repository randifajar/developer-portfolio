import Link from "next/link";
import { ResumeMenuTrigger } from "@/components/layout/resume-menu";
import { Section } from "@/components/layout/section";
import { Eyebrow } from "@/components/ui/eyebrow";
import {
  getPublishedProjectOverviews,
  getPublishedProjects,
  getPublishedResumeVariants,
} from "@/domain/content/selectors";
import type { Discipline } from "@/domain/content/types";
import { DISCIPLINE_LABELS, ROUTES } from "@/lib/constants";
import { countedNoun } from "@/lib/numbers";

/**
 * Explore further — the paths onward from the Overall page (UX3 7.1):
 * Backend, Infrastructure, All projects, Résumés. Contact follows in the
 * footer, as on every page.
 *
 * Each entry is named by everything it shows, its label and then its line of
 * description, so the name contains the visible text (WCAG 2.5.3, Label in
 * Name; DEC-092). Until 2026-12-07 the label alone was the name and the line
 * its accessible description, which axe-core 4.14 flags. The arrow is
 * decoration, hidden from assistive technology.
 *
 * The descriptions are the approved mockup's, with one change: its "Seven
 * pieces of work, by discipline" is a count, so it is counted here from what
 * is published.
 *
 * The Résumé row opens the header's menu rather than repeating it, so the two
 * can never list different résumés. Its wording comes from the résumés that are
 * published (DEC-074). It used to say "Résumés — Backend and infrastructure
 * versions." as fixed copy, which was untrue while only the backend résumé
 * existed.
 */
const HEADING_ID = "explore-heading";

/**
 * The Résumé row's label and description, from the variants that have a
 * Published résumé (DEC-074). One reads "Résumé — Backend engineering résumé.";
 * two read "Résumés — Backend and infrastructure versions." With none, there
 * is no row, since nothing would open.
 */
export function describeResumes(
  variants: readonly Discipline[],
): { readonly label: string; readonly description: string } | null {
  const [only] = variants;

  if (only === undefined) {
    return null;
  }
  if (variants.length === 1) {
    return { label: "Résumé", description: `${DISCIPLINE_LABELS[only]} engineering résumé.` };
  }

  const names = variants.map((variant, index) =>
    index === 0 ? DISCIPLINE_LABELS[variant] : DISCIPLINE_LABELS[variant].toLowerCase(),
  );

  return { label: "Résumés", description: `${names.join(" and ")} versions.` };
}

const ROW_CLASS =
  "flex w-full items-center justify-between gap-6 border-t border-border py-6 text-left hover:text-accent";

interface Destination {
  readonly id: string;
  readonly href: string;
  readonly label: string;
  readonly description: string;
}

export function ExploreSection() {
  const workCount = getPublishedProjects().length + getPublishedProjectOverviews().length;
  const resumes = describeResumes(getPublishedResumeVariants());

  const destinations: readonly Destination[] = [
    {
      id: "backend",
      href: ROUTES.backend,
      label: "Backend",
      description: "Services, data, integrations and debugging.",
    },
    {
      id: "infrastructure",
      href: ROUTES.infrastructure,
      label: "Infrastructure",
      description: "Jenkins, Linux and Docker, AWS, and the troubleshooting between them.",
    },
    {
      id: "projects",
      href: ROUTES.projects,
      label: "All projects",
      description: `${countedNoun(workCount, "piece")} of work, by discipline.`,
    },
  ];

  return (
    <Section surface="dark" labelledBy={HEADING_ID}>
      <div className="flex flex-col gap-8">
        <Eyebrow as="h2" id={HEADING_ID}>
          Explore further
        </Eyebrow>

        <ul className="flex flex-col border-b border-border">
          {destinations.map((destination) => (
            <li key={destination.id}>
              <Link href={destination.href} className={ROW_CLASS}>
                <RowText label={destination.label} description={destination.description} />
                <span aria-hidden="true" className="text-page-title text-accent">
                  →
                </span>
              </Link>
            </li>
          ))}
          {resumes ? (
            <li>
              <ResumeMenuTrigger className={ROW_CLASS}>
                <RowText label={resumes.label} description={resumes.description} />
                <span aria-hidden="true" className="text-page-title text-accent">
                  ↗
                </span>
              </ResumeMenuTrigger>
            </li>
          ) : null}
        </ul>
      </div>
    </Section>
  );
}

/**
 * The space between the two lines is never drawn, since whitespace between
 * flex items is not rendered, but it keeps the label and the description two
 * words apart in the accessible name wherever styles do not apply.
 */
function RowText({ label, description }: { readonly label: string; readonly description: string }) {
  return (
    <span className="flex flex-col gap-1">
      <span className="text-page-title font-semibold">{label}</span>{" "}
      <span className="text-body text-text-secondary">{description}</span>
    </span>
  );
}
