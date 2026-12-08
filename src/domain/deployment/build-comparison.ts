import { createHash } from "node:crypto";

/**
 * Does a promotion that says nothing on the site changes leave the build as it
 * was? (Release checklist, "When nothing on the site should change".)
 *
 * src/app/globals.css imports Tailwind without naming its sources, so Tailwind
 * reads class names from every file git does not ignore: documentation, tests
 * and scripts as well as src/. A change that touches no page can still add a
 * rule to the stylesheet, and with it change every page that links the
 * stylesheet. The 2026-12-08 promotion entry in docs/release-audit.md records
 * the break test that showed it: one class name added to that file changed 48
 * of the 206 files the site is served from.
 *
 * Two builds of the same source differ only in their build id, which Next
 * writes into file names and contents. A fingerprint replaces it with a
 * placeholder and hashes each file, so two builds compare equal exactly when
 * they serve the same bytes. These functions are pure; the runner in
 * scripts/compare-builds.ts reads .next.
 */

/** What every occurrence of the build id becomes. */
export const BUILD_ID_PLACEHOLDER = "<BUILD_ID>";

/**
 * The parts of .next the site is served from: every asset, and each route's
 * prerendered HTML and payload, social card, robots.txt and sitemap.
 */
export const SERVED_DIRECTORIES = ["static", "server/app"] as const;

export interface BuildFingerprint {
  readonly buildId: string;
  /** Each file's path under .next and the hash of its contents, both with the build id replaced. */
  readonly files: Readonly<Record<string, string>>;
}

export interface BuildComparison {
  readonly identical: number;
  readonly onlyInFirst: readonly string[];
  readonly onlyInSecond: readonly string[];
  readonly different: readonly string[];
}

/**
 * Replaces the build id in a file's bytes. latin1 maps each byte to one
 * character and back, so a binary file such as a font or an image keeps every
 * other byte as it was.
 */
export function withoutBuildId(bytes: Uint8Array, buildId: string): Buffer {
  const id = Buffer.from(buildId, "utf8").toString("latin1");
  const text = Buffer.from(bytes).toString("latin1");
  return Buffer.from(text.split(id).join(BUILD_ID_PLACEHOLDER), "latin1");
}

export function fingerprint(
  buildId: string,
  files: Iterable<readonly [path: string, bytes: Uint8Array]>,
): BuildFingerprint {
  if (buildId.trim() === "") {
    throw new Error("A build id is required: without one, no two builds would ever compare equal.");
  }

  const hashes: Record<string, string> = {};
  for (const [path, bytes] of files) {
    const name = path.split(buildId).join(BUILD_ID_PLACEHOLDER);
    if (Object.hasOwn(hashes, name)) {
      throw new Error(`Two files have the same name once the build id is replaced: ${name}`);
    }
    hashes[name] = createHash("sha256").update(withoutBuildId(bytes, buildId)).digest("hex");
  }

  return { buildId, files: hashes };
}

export function compareBuilds(first: BuildFingerprint, second: BuildFingerprint): BuildComparison {
  const inFirst = (path: string) => Object.hasOwn(first.files, path);
  const inSecond = (path: string) => Object.hasOwn(second.files, path);

  const shared = Object.keys(first.files).filter(inSecond);
  const different = shared.filter((path) => first.files[path] !== second.files[path]).sort();

  return {
    identical: shared.length - different.length,
    onlyInFirst: Object.keys(first.files)
      .filter((path) => !inSecond(path))
      .sort(),
    onlyInSecond: Object.keys(second.files)
      .filter((path) => !inFirst(path))
      .sort(),
    different,
  };
}

/**
 * Whether two builds serve the same files. Two empty fingerprints do not
 * match: a comparison of nothing is not a pass.
 */
export function buildsMatch(comparison: BuildComparison): boolean {
  return (
    comparison.identical > 0 &&
    comparison.onlyInFirst.length === 0 &&
    comparison.onlyInSecond.length === 0 &&
    comparison.different.length === 0
  );
}
