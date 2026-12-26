/**
 * Whether the navigation now rendering came from Back or Forward.
 *
 * The browser returns to its own scroll position then, so the hero leaves
 * scroll and focus alone and brings its copy along with the page (UX3 6.5,
 * 8.2).
 *
 * The header's mode switch installs the listeners, because the order counts:
 * the popstate one has to be registered before the router's. React renders the
 * page Back leads to as soon as the router's listener returns, before a later
 * one has run. Effects run children first, so an effect in the header, which
 * every page has from its first load, is in time. The hero used to install
 * them, and a visitor whose first page was a case study got a hero only later:
 * their Back between modes was taken for a click.
 *
 * Every other way into a mode route begins with a click on a link (Enter on a
 * focused link fires one too). The click clears the flag, so a traversal that
 * never reached a hero, such as Back to an in-page anchor, cannot leave it set
 * for a later click.
 */
let traversing = false;
let installed = false;

export function trackHistoryTraversal() {
  if (installed) return;
  installed = true;

  window.addEventListener("popstate", () => {
    traversing = true;
  });
  document.addEventListener(
    "click",
    () => {
      traversing = false;
    },
    { capture: true },
  );
}

export function isHistoryTraversal(): boolean {
  return traversing;
}

/** Reads the flag and clears it, once the page has changed. */
export function consumeHistoryTraversal(): boolean {
  const traversal = traversing;
  traversing = false;
  return traversal;
}
