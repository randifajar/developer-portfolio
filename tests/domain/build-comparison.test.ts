import { describe, expect, it } from "vitest";

import {
  BUILD_ID_PLACEHOLDER,
  buildsMatch,
  compareBuilds,
  fingerprint,
  withoutBuildId,
} from "@/domain/deployment/build-comparison";

/**
 * The build comparison behind the release checklist's "When nothing on the
 * site should change". The case that matters is the one found on 2026-12-08: a
 * documentation change gave the stylesheet a new name, and every page naming
 * it changed with it.
 */

const bytes = (text: string) => new TextEncoder().encode(text);

/** A miniature build: a manifest in the build id's folder, a stylesheet, and a page naming both. */
function build(buildId: string, stylesheet: string, css: string) {
  return fingerprint(buildId, [
    [`static/${buildId}/_buildManifest.js`, bytes(`self.__BUILD_MANIFEST={"id":"${buildId}"}`)],
    [`static/chunks/${stylesheet}`, bytes(css)],
    [
      "server/app/index.html",
      bytes(`<link href="/_next/static/chunks/${stylesheet}"/><script>"b":"${buildId}"</script>`),
    ],
  ]);
}

describe("two builds of the same source", () => {
  it("compare equal once the build id is set aside", () => {
    const result = compareBuilds(
      build("first-id", "site.css", "a{}"),
      build("second-id", "site.css", "a{}"),
    );

    expect(result).toEqual({ identical: 3, onlyInFirst: [], onlyInSecond: [], different: [] });
    expect(buildsMatch(result)).toBe(true);
  });
});

describe("a build whose stylesheet changed", () => {
  it("differs in the stylesheet and in every file that names it", () => {
    const result = compareBuilds(
      build("first-id", "old.css", "a{}"),
      build("second-id", "new.css", "a{}b{}"),
    );

    expect(result.onlyInFirst).toEqual(["static/chunks/old.css"]);
    expect(result.onlyInSecond).toEqual(["static/chunks/new.css"]);
    expect(result.different).toEqual(["server/app/index.html"]);
    expect(result.identical).toBe(1);
    expect(buildsMatch(result)).toBe(false);
  });

  it("differs when only the contents change", () => {
    const result = compareBuilds(
      build("first-id", "site.css", "a{}"),
      build("second-id", "site.css", "a{}b{}"),
    );

    expect(result.different).toEqual(["static/chunks/site.css"]);
    expect(buildsMatch(result)).toBe(false);
  });
});

describe("setting the build id aside", () => {
  it("replaces it in names as well as contents", () => {
    const { files } = fingerprint("abc", [["static/abc/manifest.js", bytes("abc")]]);

    expect(Object.keys(files)).toEqual([`static/${BUILD_ID_PLACEHOLDER}/manifest.js`]);
  });

  it("keeps every other byte of a binary file", () => {
    const binary = Uint8Array.from([0x00, 0xff, 0x80, ...bytes("ID"), 0xc3, 0x28]);

    expect([...withoutBuildId(binary, "ID")]).toEqual([
      0x00,
      0xff,
      0x80,
      ...bytes(BUILD_ID_PLACEHOLDER),
      0xc3,
      0x28,
    ]);
  });

  it("needs a build id", () => {
    expect(() => fingerprint("", [])).toThrow(/build id is required/);
  });
});

describe("a comparison of nothing", () => {
  it("is not a pass", () => {
    const empty = fingerprint("some-id", []);

    expect(buildsMatch(compareBuilds(empty, empty))).toBe(false);
  });
});
