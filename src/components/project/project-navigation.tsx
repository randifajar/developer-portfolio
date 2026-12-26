import Link from "next/link";
import { ResumeMenuTrigger } from "@/components/layout/resume-menu";
import { ProjectsBackLink } from "@/components/project/project-filter";
import { ButtonLink, buttonClassName } from "@/components/ui/button-link";
import type { ProjectCaseStudy, Resume } from "@/domain/content/schemas";
import type { Discipline } from "@/domain/content/types";
import { RESUME_LABELS, ROUTES, SECTION_IDS } from "@/lib/constants";

interface ProjectNavigationProps {
  readonly previous: ProjectCaseStudy | null;
  readonly next: ProjectCaseStudy | null;
  /** The case study's own disciplines, for the way back to the index. */
  readonly disciplines: readonly Discipline[];
  /** From getResumeForProject: one résumé, the visitor's choice, or none. */
  readonly resume: Pick<Resume, "variant" | "publicPath"> | "any" | null;
  readonly contactHref: string | null;
}

/**
 * Related navigation at the foot of a case study (UX 9.12, FAC-PROJECT-008).
 *
 * Previous and next appear only when they exist. The selector supplies them
 * from the already-filtered public list, so an unpublished neighbour can never
 * surface here.
 *
 * The résumé follows the case study's discipline and is named after it
 * (DEC-096). Until then every case study offered the backend one, the
 * infrastructure work included. Where the page cannot know which one a visitor
 * wants, the button opens the header's Résumé menu.
 */
export function ProjectNavigation({
  previous,
  next,
  disciplines,
  resume,
  contactHref,
}: ProjectNavigationProps) {
  return (
    <nav
      aria-label="Related project navigation"
      className="flex flex-col gap-8 border-t border-border pt-8"
    >
      {previous || next ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {previous ? (
            <Link
              href={ROUTES.projectDetail(previous.slug)}
              className="flex flex-col gap-1 rounded-(--radius-card) border border-border p-5 hover:border-accent"
            >
              <span className="text-meta text-text-muted">← Previous project</span>
              <span className="font-medium text-text-primary">{previous.title}</span>
            </Link>
          ) : (
            <div aria-hidden="true" />
          )}

          {next ? (
            <Link
              href={ROUTES.projectDetail(next.slug)}
              className="flex flex-col gap-1 rounded-(--radius-card) border border-border p-5 text-right hover:border-accent sm:items-end"
            >
              <span className="text-meta text-text-muted">Next project →</span>
              <span className="font-medium text-text-primary">{next.title}</span>
            </Link>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <ProjectsBackLink disciplines={disciplines} className={buttonClassName("secondary")}>
          Back to Projects
        </ProjectsBackLink>

        {resume === "any" ? (
          <ResumeMenuTrigger className={buttonClassName("secondary")}>
            Choose a résumé
          </ResumeMenuTrigger>
        ) : resume ? (
          <ButtonLink href={resume.publicPath} variant="secondary" external>
            {RESUME_LABELS[resume.variant]}
          </ButtonLink>
        ) : null}

        <ButtonLink href={contactHref ?? `#${SECTION_IDS.contact}`} variant="secondary">
          Contact
        </ButtonLink>
      </div>
    </nav>
  );
}
