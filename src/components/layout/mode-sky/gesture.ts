/**
 * Tells a turn from a hold (UX3 8.3).
 *
 * When the button goes down nobody knows yet what it will be. Moving makes it a
 * turn; staying where it is makes it a hold; letting go before either is a tap.
 * Once decided it stays that until the button comes up.
 */
export const HOLD_AFTER = 450;
/** In pixels. A hand that means to hold still moves a little. */
export const TURN_AFTER = 7;

export interface GestureActions {
  tap(): void;
  turn(dx: number, dy: number): void;
  letTurn(): void;
  /** Returns false when there is nothing to open yet. */
  hold(): boolean;
  letGo(): void;
}

export type GestureState = "idle" | "pressed" | "turning" | "holding";

export interface Gesture {
  readonly state: GestureState;
  press(x: number, y: number): void;
  /** `pressed`: whether the button is still down, which a page can miss. */
  move(x: number, y: number, pressed: boolean): void;
  release(): void;
  /** Ends it without a tap: the window lost the pointer, or the page moved on. */
  cancel(): void;
}

export function createGesture(actions: GestureActions): Gesture {
  let state: GestureState = "idle";
  let timer: ReturnType<typeof setTimeout> | undefined;
  let request = 0;
  let startX = 0;
  let startY = 0;

  const undecided = () => {
    clearTimeout(timer);
    cancelAnimationFrame(request);
  };

  const finish = (tapped: boolean) => {
    undecided();
    const ended = state;
    state = "idle";
    if (ended === "pressed" && tapped) actions.tap();
    if (ended === "turning") actions.letTurn();
    if (ended === "holding") actions.letGo();
  };

  return {
    get state() {
      return state;
    },

    press(x, y) {
      finish(false);
      state = "pressed";
      startX = x;
      startY = y;
      // Movements that are waiting arrive before the next picture, so they can
      // still make it a turn on a computer that has just been busy.
      timer = setTimeout(() => {
        request = requestAnimationFrame(() => {
          if (state === "pressed" && actions.hold()) state = "holding";
        });
      }, HOLD_AFTER);
    },

    move(x, y, pressed) {
      if (state === "idle") return;
      if (!pressed) {
        finish(false);
        return;
      }

      const dx = x - startX;
      const dy = y - startY;
      if (state === "pressed" && Math.hypot(dx, dy) > TURN_AFTER) {
        undecided();
        state = "turning";
      }
      if (state === "turning") actions.turn(dx, dy);
    },

    release: () => finish(true),
    cancel: () => finish(false),
  };
}
