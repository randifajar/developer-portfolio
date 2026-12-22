import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";
import { getPublishedResumeFor } from "@/domain/content/selectors";

/**
 * `/resume.pdf` was the résumé's only path in v1 and v2, so it is on CVs and
 * applications already sent. Since V3 each variant has its own file (DEC-073),
 * and the old path redirects to the backend one instead of serving a copy.
 *
 * The redirect lives in next.config.ts, which cannot read the content records
 * itself. This test is what keeps it pointed at the backend record's path: move
 * the file and forget the redirect, and it fails here before a visitor gets a
 * 404. The end-to-end suite then follows the redirect on a real server.
 */
describe("the legacy résumé path (DEC-073)", () => {
  it("redirects permanently to the backend résumé's own path", async () => {
    const backend = getPublishedResumeFor("backend");
    const redirects = await nextConfig.redirects?.();

    expect(backend).not.toBeNull();
    expect(redirects).toContainEqual({
      source: "/resume.pdf",
      destination: backend?.publicPath,
      permanent: true,
    });
  });
});
