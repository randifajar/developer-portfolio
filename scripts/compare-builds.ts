/**
 * Compares two builds of the site by what they serve (release checklist, "When
 * nothing on the site should change"):
 *
 *   npm run compare:builds -- snapshot <file.json>
 *   npm run compare:builds -- compare <first.json> <second.json>
 *
 * snapshot records the build in .next. Make each build from a clean .next with
 * the same SITE_URL. Snapshots are written outside the checkout only, so that
 * the checkout holds nothing but the tree being compared: Tailwind reads every
 * file under src/, so a snapshot there would be read into the next build, and
 * one anywhere else could be committed by mistake. compare lists each file that
 * differs and exits 1 if any does.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";

import {
  SERVED_DIRECTORIES,
  buildsMatch,
  compareBuilds,
  fingerprint,
  type BuildFingerprint,
} from "@/domain/deployment/build-comparison";

const CHECKOUT = process.cwd();
const NEXT_DIR = join(CHECKOUT, ".next");
const USAGE =
  "usage: npm run compare:builds -- snapshot <file.json> | compare <first.json> <second.json>";

function filesUnder(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return filesUnder(path);
    return entry.isFile() ? [path] : [];
  });
}

function* servedFiles(): Generator<readonly [string, Uint8Array]> {
  for (const directory of SERVED_DIRECTORIES) {
    const root = join(NEXT_DIR, ...directory.split("/"));
    for (const path of filesUnder(root)) {
      yield [`${directory}/${relative(root, path).split(sep).join("/")}`, readFileSync(path)];
    }
  }
}

function insideCheckout(path: string): boolean {
  const fromCheckout = relative(CHECKOUT, resolve(path));
  return !isAbsolute(fromCheckout) && fromCheckout !== ".." && !fromCheckout.startsWith(`..${sep}`);
}

function snapshot(out: string): void {
  if (insideCheckout(out)) {
    throw new Error(
      `Write the snapshot outside the checkout, for example ../${out}: the checkout holds only the tree being compared.`,
    );
  }
  const buildIdFile = join(NEXT_DIR, "BUILD_ID");
  if (!existsSync(buildIdFile)) {
    throw new Error(
      "There is no build in .next. Build first, from a clean .next with SITE_URL set.",
    );
  }

  const result = fingerprint(readFileSync(buildIdFile, "utf8").trim(), servedFiles());
  writeFileSync(out, `${JSON.stringify(result, null, 1)}\n`);
  console.log(`${Object.keys(result.files).length} files from build ${result.buildId} -> ${out}`);
}

function readSnapshot(path: string): BuildFingerprint {
  const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (typeof parsed === "object" && parsed !== null && "buildId" in parsed && "files" in parsed) {
    const { buildId, files } = parsed;
    if (
      typeof buildId === "string" &&
      typeof files === "object" &&
      files !== null &&
      Object.values(files).every((hash) => typeof hash === "string")
    ) {
      return { buildId, files: files as Record<string, string> };
    }
  }
  throw new Error(`${path} is not a snapshot written by compare:builds.`);
}

function compare(firstPath: string, secondPath: string): void {
  const first = readSnapshot(firstPath);
  const second = readSnapshot(secondPath);
  const result = compareBuilds(first, second);

  for (const path of result.onlyInFirst) console.log(`only in the first   ${path}`);
  for (const path of result.onlyInSecond) console.log(`only in the second  ${path}`);
  for (const path of result.different) console.log(`different           ${path}`);

  console.log(
    `\n${result.identical} identical, ${result.different.length} different, ` +
      `${result.onlyInFirst.length} only in the first, ${result.onlyInSecond.length} only in the second ` +
      `(builds ${first.buildId} and ${second.buildId})`,
  );
  process.exitCode = buildsMatch(result) ? 0 : 1;
}

const [command, ...paths] = process.argv.slice(2);

try {
  if (command === "snapshot" && paths.length === 1 && paths[0]) {
    snapshot(paths[0]);
  } else if (command === "compare" && paths.length === 2 && paths[0] && paths[1]) {
    compare(paths[0], paths[1]);
  } else {
    console.error(USAGE);
    process.exitCode = 2;
  }
} catch (error: unknown) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 2;
}
