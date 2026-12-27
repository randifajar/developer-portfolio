import { defineResume } from "@/domain/content/define";
import { RESUME_PATHS } from "@/lib/constants";

/**
 * Résumés — PUBLISHED. One per variant (DEC-059, DEC-073).
 *
 * Both PDFs are Randi's, revised with him on 2026-12-22 and again on
 * 2026-12-27, when the line about this site was corrected (DEC-102), and he
 * confirmed these exact files for the site that day. They replace the v2
 * résumé, which listed the backend role as current. Each follows DEC-090: the
 * approved public project titles, accurate dates with the infrastructure role
 * ended in November 2026, the portfolio's contribution wording, and service
 * names only in the skills sections. They share one employment history and
 * differ only in emphasis.
 *
 * Checked before they were committed, because anything under public/ is served
 * the moment it is committed, whatever this record says: the text against the
 * published records, the file properties, every embedded stream, and the
 * links. Neither carries a street address, a date of birth, or an identity
 * number. Both carry the phone number the v2 résumé already published (D6).
 *
 * `/resume.pdf`, the v1 and v2 path, permanently redirects to the backend
 * résumé (next.config.ts), so there is one copy of each file.
 *
 * FAC-RESUME-004, amended: at most one active Published résumé per variant
 * (cross-record rule 6), and release validation requires exactly one of each.
 * Replacing a PDF means replacing its file and updating its record, not adding
 * a second record.
 */
export const resumes = [
  defineResume({
    id: "resume-backend",
    fileName: "Randi-Fajar-Wicaksono-Backend-Engineer.pdf",
    fileFormat: "pdf",
    version: "2026-12",
    publicationDate: "2026-12-27",
    publicPath: RESUME_PATHS.backend,
    isActive: true,
    variant: "backend",
    confidentialityClass: "public",
    publicationStatus: "published",
  }),
  defineResume({
    id: "resume-infrastructure",
    fileName: "Randi-Fajar-Wicaksono-Backend-and-Infrastructure-Engineer.pdf",
    fileFormat: "pdf",
    version: "2026-12",
    publicationDate: "2026-12-27",
    publicPath: RESUME_PATHS.infrastructure,
    isActive: true,
    variant: "infrastructure",
    confidentialityClass: "public",
    publicationStatus: "published",
  }),
];
