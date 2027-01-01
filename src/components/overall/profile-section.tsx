import { Section } from "@/components/layout/section";
import { Eyebrow } from "@/components/ui/eyebrow";
import {
  getMostRecentExperience,
  getPublishedEducation,
  getPublishedExperience,
  getPublishedProfile,
} from "@/domain/content/selectors";
import { SECTION_IDS } from "@/lib/constants";
import { completedYearsInRoles } from "@/lib/dates";

/**
 * Profile — the first section under the Overall hero (UX3 7.1), and the hero
 * action's target.
 *
 * The statement is Randi's approved profile statement (DEC-097). Its first
 * paragraph is set large as the section's opening line; the rest follows as
 * body text.
 *
 * Every fact in the list is derived from a record, none is typed here: the
 * location from the profile, the role and the employer from the most recent
 * experience record, the years from the dates of every role, and the education
 * from the first education record. "Software delivery" is the approved
 * mockup's wording for those years.
 *
 * The years count only months with a role (DEC-104), so they stand still while
 * no role is current. They count completed years and never round up: the 29
 * months from July 2024 to November 2026 are "2+ years". They are counted when
 * the site is built, so a current role moves them on a rebuild, not on the
 * anniversary.
 */
const HEADING_ID = "profile-heading";

interface Fact {
  readonly term: string;
  readonly value: string;
}

export function ProfileSection() {
  const profile = getPublishedProfile();

  if (!profile?.statement) {
    return null;
  }

  const [opening, ...paragraphs] = profile.statement.split(/\n{2,}/);
  const facts = profileFacts(profile.location);

  return (
    <Section surface="light" id={SECTION_IDS.profile} labelledBy={HEADING_ID}>
      <div className="grid gap-12 min-[900px]:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] min-[900px]:gap-16">
        <div className="flex flex-col gap-8">
          <Eyebrow as="h2" id={HEADING_ID}>
            Profile
          </Eyebrow>
          <p className="text-page-title font-medium text-balance">
            {opening ? withWholeWords(opening) : null}
          </p>
          {paragraphs.map((paragraph) => (
            <p
              key={paragraph}
              className="max-w-(--spacing-prose) text-lead text-pretty text-text-secondary"
            >
              {paragraph}
            </p>
          ))}
        </div>

        {facts.length > 0 ? (
          <dl className="flex flex-col self-start border-t border-border">
            {facts.map((fact) => (
              <div key={fact.term} className="flex flex-col gap-1 border-b border-border py-4">
                <dt className="text-kicker font-semibold text-text-muted uppercase">{fact.term}</dt>
                <dd className="text-body font-medium">{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </Section>
  );
}

/**
 * The text with its hyphenated words kept on one line each. A browser may break
 * a line after a hyphen, and at the opening line's size a line that ends in
 * "hands-" reads as a mistake.
 */
function withWholeWords(text: string) {
  // The pattern's group keeps the hyphenated words in the result, at the odd places.
  return text.split(/(\S+-\S+)/).map((part, index) =>
    index % 2 === 1 ? (
      <span key={index} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

function profileFacts(location: string): Fact[] {
  // The current role, or else the one that ended last. Both labels say which it
  // is (DEC-072): the profile never presents an ended role, or its employer, as
  // current.
  const latest = getMostRecentExperience();
  const years = completedYearsInRoles(getPublishedExperience());
  const [degree] = getPublishedEducation();

  return [
    { term: "Based in", value: location },
    ...(latest
      ? [
          {
            term: latest.isCurrent ? "Current role" : "Most recent role",
            value: latest.position,
          },
          {
            term: latest.isCurrent ? "Current employer" : "Most recent employer",
            value: latest.companyName,
          },
        ]
      : []),
    ...(years >= 1
      ? [
          {
            term: "Experience",
            value: `${years}+ ${years === 1 ? "year" : "years"} in software delivery`,
          },
        ]
      : []),
    ...(degree ? [{ term: "Education", value: degree.qualification }] : []),
  ];
}
