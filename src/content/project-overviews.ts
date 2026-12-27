import { defineProjectOverview } from "@/domain/content/define";

/**
 * Project overviews — résumé projects shown briefly, with no case study and no
 * route (DEC-060). Four PUBLISHED, one ARCHIVED, one DRAFT.
 *
 * The Jenkins overview is archived because the case study of the same name
 * replaces it (DEC-091): the record is kept, and no entry appears twice. A
 * cross-record rule refuses the two Published together.
 *
 * The titles were working titles until 2026-11-26 (OPEN-011; Randi, 2026-11-19:
 * "all in here is draft, we can revise it later"). On 2026-11-26 he kept the
 * first five titles and summaries as they are and approved them for
 * publication. The sixth stays Draft by his decision; its record says why. A
 * test holds each record to its approved status.
 *
 * The rows on the pages show `contribution` since 2026-12-26 (DEC-099). They
 * showed `summary` before that, and nothing renders it now.
 *
 * Sources, line by line:
 *
 * - Each `contribution` is the project line from his résumés as they were when
 *   the record was written. Jenkins, the evaluation platform, and the
 *   three-application work come from the infrastructure résumé; data tables and
 *   the notification/document integrations from the backend résumé. The
 *   notification hub's and the evaluation platform's lines are on the current
 *   résumés (DEC-094) word for word, and since DEC-100 so is the data tables'
 *   line: Randi built them. The earlier résumé titles of three projects
 *   carried internal application names. They never appear here: the general
 *   titles replace them (DEC-060), and "three applications" replaces the
 *   internal list.
 * - The notification hub's contribution is generalized to the detail level of
 *   DEC-064: the AWS email-event delivery is described, its services are not
 *   named.
 * - Each `summary` is the one-line form from the approved V3.1 mockup, under
 *   the same rule.
 * - `technologies` lists only what the project's résumé line names. Two
 *   projects have none: their lines name no technology, and borrowing the
 *   role's stack would be inventing a project-specific claim.
 */
export const projectOverviews = [
  defineProjectOverview({
    id: "overview-jenkins-ci-cd-migration",
    title: "Jenkins CI/CD Migration and Agent Modernization",
    summary:
      "Build execution moved to an Ubuntu-based AWS EC2 agent with multi-architecture Docker " +
      "builds and automated quality and security checks.",
    contribution:
      "Contributed to the modernization of Jenkins infrastructure by migrating build execution " +
      "to an Ubuntu-based AWS EC2 agent, supporting multi-architecture Docker builds, automated " +
      "quality and security checks, and environment-specific deployment workflows.",
    technologies: ["Jenkins", "AWS EC2", "Docker Buildx"],
    disciplines: ["infrastructure"],
    confidentialityClass: "sanitized",
    // Replaced by the case study project-jenkins-ci-cd-migration (DEC-091).
    publicationStatus: "archived",
    sortOrder: 1,
  }),

  defineProjectOverview({
    id: "overview-notification-hub-aws-email-events",
    title: "Notification Hub and AWS Email Events",
    summary: "AWS email-event delivery with dead-letter handling, for notification tracking.",
    contribution:
      "Integrated AWS email-event delivery with dead-letter handling to support notification " +
      "tracking. Investigated cross-environment configuration issues, including AWS region " +
      "mismatches and event-routing failures.",
    technologies: ["AWS"],
    disciplines: ["infrastructure", "backend"],
    confidentialityClass: "sanitized",
    publicationStatus: "published",
    sortOrder: 2,
  }),

  defineProjectOverview({
    id: "overview-configurable-data-tables",
    title: "Configurable Data Tables and Export Workflows",
    summary:
      "Reusable MongoDB aggregation pipelines for dynamic fields, filtering, sorting, pagination " +
      "and Excel export.",
    contribution:
      "Built GraphQL queries and reusable MongoDB aggregation pipelines for dynamic fields, " +
      "filtering, sorting, pagination, and Excel export while reducing duplicated retrieval " +
      "logic.",
    technologies: ["GraphQL", "MongoDB"],
    disciplines: ["backend"],
    confidentialityClass: "sanitized",
    publicationStatus: "published",
    sortOrder: 3,
  }),

  defineProjectOverview({
    id: "overview-notification-and-document-integrations",
    title: "Notification and Document Service Integrations",
    summary:
      "Email, notification, Excel, PDF and document-processing integrations with background jobs.",
    contribution:
      "Contributed to email, notification, Excel export, PDF generation, and document-processing " +
      "integrations, including background jobs and cross-service troubleshooting.",
    disciplines: ["backend"],
    confidentialityClass: "sanitized",
    publicationStatus: "published",
    sortOrder: 4,
  }),

  defineProjectOverview({
    id: "overview-evaluation-and-certification-platform",
    title: "Evaluation and Certification Platform",
    summary:
      "GraphQL and MongoDB-backed evaluation workflows, with deployment verification across " +
      "environments.",
    contribution:
      "Developed and maintained GraphQL and MongoDB-backed evaluation workflows, including " +
      "validation, document generation, and cross-service integrations. Investigated application " +
      "issues and supported deployment verification across environments.",
    technologies: ["GraphQL", "MongoDB"],
    disciplines: ["backend", "infrastructure"],
    confidentialityClass: "sanitized",
    publicationStatus: "published",
    sortOrder: 5,
  }),

  defineProjectOverview({
    id: "overview-ai-assisted-development",
    title: "AI-Assisted Development Across Three Applications",
    summary:
      "Integrations, validation, filtering and export workflows, with AI tools for debugging, " +
      "testing and reviews.",
    contribution:
      "Developed service integrations, validation, filtering, and export workflows across three " +
      "applications, using AI tools for debugging, testing, and code reviews.",
    disciplines: ["backend", "infrastructure"],
    confidentialityClass: "sanitized",
    // Draft by Randi's decision of 2026-11-26. He would rather show AI-assisted
    // development through his engineering practice and his technical
    // contributions than present the use of AI as a project of its own.
    publicationStatus: "draft",
    sortOrder: 6,
  }),
];
