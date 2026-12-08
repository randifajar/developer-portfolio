import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    // Chosen rather than inherited. Vitest's default is 5000ms, which was never
    // a decision anyone made about *this* workload.
    //
    // Some tests must load a module by a name computed at runtime, so they call
    // vi.resetModules() and await import() inside the test body. That puts a
    // full re-transform and re-evaluation of a component subgraph on the clock.
    // overall-omission.test.tsx does it six times; its v2 predecessor,
    // homepage-section-omission.test.tsx, measured 573ms at worst.
    //
    // experience-grouping.test.tsx (removed with the v2 homepage in V3 P5) did
    // the same at ~1100ms — a margin of
    // about 4.5x — and on 2026-08-17 that margin ran out twice under full-suite
    // parallelism. It has since been restructured to import once, but the files
    // that genuinely need a computed module name cannot be, so they get real
    // headroom instead.
    //
    // A timeout is not a substitute for a test being fast; it is protection
    // against a machine being slow. The 2026-08-17 entry in
    // docs/release-audit.md records what the failure actually looked like.
    testTimeout: 20_000,
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      // The domain layer holds the correctness-critical logic: publication
      // filtering, confidentiality filtering, validation, and selectors.
      // Coverage is reported for it specifically so gaps are visible.
      //
      // The domain layer also holds one component, the social card
      // (src/domain/metadata/social-card.tsx), so its pattern names `.tsx` too.
      // Vitest 4 matched these patterns loosely, and `*.ts` caught the card
      // anyway. Vitest 5 matches them exactly (#173).
      include: ["src/domain/**/*.{ts,tsx}", "src/lib/**/*.ts", "src/components/**/*.tsx"],
    },
  },
});
