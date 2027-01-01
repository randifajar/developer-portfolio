import { SKY_CAPTIONS, SKY_HINT } from "@/components/layout/mode-sky/captions";
import type { SkyStatus } from "@/components/layout/use-mode-sky";
import type { Mode } from "@/domain/content/types";

/**
 * What the hero says about the sky behind it (UX3 8.3): which galaxy this is,
 * what a mouse can do with it, and a button to pause it.
 *
 * The sky is decoration, so its caption is hidden from assistive technology: it
 * would name something that cannot be perceived there. The button is not.
 * Whatever moves by itself for more than five seconds has to have one (WCAG
 * 2.2.2), also for someone who uses the keyboard or a screen reader.
 */
interface ModeSkyNoteProps {
  readonly mode: Mode;
  readonly status: SkyStatus;
  readonly onToggle: () => void;
}

export function ModeSkyNote({ mode, status, onToggle }: ModeSkyNoteProps) {
  if (status === "off") return null;
  const playing = status === "playing";

  return (
    <>
      <div className="absolute inset-x-0 top-0 mx-auto w-full max-w-(--spacing-hero) px-5 pt-4 sm:px-8 lg:px-12">
        {/* 54% is what the photograph leaves, as for the line above the name. */}
        <div
          data-sky-note=""
          className={`flex w-fit items-center gap-3 ${mode === "overall" ? "max-w-[54%]" : ""}`}
        >
          <p
            key={mode}
            aria-hidden="true"
            data-sky-caption=""
            className="text-kicker tracking-[0.02em] text-text-muted"
          >
            {SKY_CAPTIONS[mode]}
            {playing ? ` · ${SKY_HINT}` : null}
          </p>
          {status === "still" ? null : (
            <button
              type="button"
              onClick={onToggle}
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-border text-text-secondary hover:border-accent hover:text-accent"
            >
              <span className="sr-only">
                {playing ? "Pause the moving background" : "Play the moving background"}
              </span>
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-current">
                {playing ? (
                  <path d="M4.5 3.5h2.25v9H4.5zM9.25 3.5h2.25v9H9.25z" />
                ) : (
                  <path d="M5.25 3.25v9.5L12.5 8z" />
                )}
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Moved over the Sun, and shown, by mode-sky/sky.ts while the Milky Way is open. */}
      {mode === "overall" && playing ? (
        <div
          aria-hidden="true"
          data-sky-marker=""
          className="pointer-events-none fixed top-0 left-0 text-kicker tracking-[0.02em] whitespace-nowrap text-text-primary opacity-0 [text-shadow:0_0_8px_var(--color-background),0_0_3px_var(--color-background)]"
        >
          <span className="absolute -top-1.5 -left-1.5 size-3 rounded-full border-[1.5px] border-current" />
          <span className="absolute -top-2 left-3">We are here</span>
        </div>
      ) : null}
    </>
  );
}

/**
 * A small arrow: the page goes on below (DEC-106). Only where the hero fills the
 * screen on every mode; it nods twice and then keeps still.
 */
export function MoreBelow() {
  return (
    <svg
      aria-hidden="true"
      data-more-below=""
      viewBox="0 0 24 24"
      className="pointer-events-none absolute bottom-3 left-1/2 hidden size-7 -translate-x-1/2 fill-none stroke-current stroke-[1.5] text-text-secondary sky:block"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}
