/**
 * What the pointer does to the stars (UX3 8.3): they are drawn towards its path
 * a little, then a gap opens along it, and then they float back.
 *
 * The page is covered by a coarse grid that remembers how far everything there
 * has been moved. Each point of it hangs on a soft spring, and on its
 * neighbours, so a movement spreads slowly and comes to rest. The stars and
 * their glow read from the grid.
 */
const SPACING = 26;

/** How fast a spring swings back, how soon it stops, and how far a movement spreads, in pixels. */
const SPRING = { speed: 1.35, damping: 0.85, spread: 45 };

/** How far from the pointer's path it is felt, in pixels. */
const REACH = 99;
const PULL = 135;
const ALONG = 95;
const GAP = 430;
const GAP_LASTS = 1.25;

export interface Disturbance {
  readonly columns: number;
  readonly rows: number;
  /** The width and the height the grid covers, in pixels. */
  readonly covered: { readonly width: number; readonly height: number };
  /** How far each point has been moved, in pixels: x and y for each. */
  readonly moved: Float32Array<ArrayBuffer>;
  /** The furthest any point is from rest, in pixels. */
  readonly most: number;
  resize(width: number, height: number): void;
  clear(): void;
  point(x: number, y: number): void;
  leave(): void;
  /** Pushes everything away from a place, most at this distance from it. */
  push(x: number, y: number, strength: number, distance: number, width: number): void;
  /** Goes on for this many seconds. `felt`: whether the pointer moves the stars. */
  advance(seconds: number, felt: boolean): void;
}

export function createDisturbance(): Disturbance {
  let columns = 0;
  let rows = 0;
  let moved = new Float32Array(0);
  let speeds = new Float32Array(0);
  let gaps = new Float32Array(0);
  let most = 0;

  const pointer = { x: 0, y: 0, known: false };
  const before = { x: 0, y: 0 };
  const speed = { x: 0, y: 0 };

  return {
    get columns() {
      return columns;
    },
    get rows() {
      return rows;
    },
    get covered() {
      return { width: columns * SPACING, height: rows * SPACING };
    },
    get moved() {
      return moved;
    },
    get most() {
      return most;
    },

    resize(width, height) {
      columns = Math.ceil(width / SPACING) + 1;
      rows = Math.ceil(height / SPACING) + 1;
      moved = new Float32Array(columns * rows * 2);
      speeds = new Float32Array(columns * rows * 2);
      gaps = new Float32Array(columns * rows * 2);
      most = 0;
    },

    clear() {
      for (const values of [moved, speeds, gaps]) values.fill(0);
      speed.x = speed.y = 0;
      pointer.known = false;
      most = 0;
    },

    point(x, y) {
      if (!pointer.known) Object.assign(before, { x, y });
      Object.assign(pointer, { x, y, known: true });
    },

    leave() {
      pointer.known = false;
    },

    push(x, y, strength, distance, width) {
      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const index = (row * columns + column) * 2;
          const dx = column * SPACING - x;
          const dy = row * SPACING - y;
          const far = Math.hypot(dx, dy) || 1;
          const share =
            (strength * Math.exp(-(((far - distance) / width) ** 2)) * Math.min(1, far / 30)) / far;
          speeds[index]! += dx * share;
          speeds[index + 1]! += dy * share;
        }
      }
      most = Math.max(most, strength);
    },

    advance(seconds, felt) {
      const follow = Math.min(1, seconds * 18);
      speed.x += ((pointer.known ? (pointer.x - before.x) / seconds : 0) - speed.x) * follow;
      speed.y += ((pointer.known ? (pointer.y - before.y) / seconds : 0) - speed.y) * follow;

      const fast = Math.hypot(speed.x, speed.y);
      const share = felt && fast > 15 ? Math.min(1, fast / 850) : 0;
      const aheadX = fast ? speed.x / fast : 0;
      const aheadY = fast ? speed.y / fast : 0;
      const pathX = pointer.x - before.x;
      const pathY = pointer.y - before.y;
      const pathSquared = pathX * pathX + pathY * pathY || 1;
      const grip = 1 - Math.exp(-seconds * 16);

      const spring = SPRING.speed ** 2;
      const drag = 2 * SPRING.damping * SPRING.speed;
      const tension = (SPRING.spread / SPACING) ** 2;
      const fade = Math.exp(-seconds / GAP_LASTS);
      most = 0;

      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const index = (row * columns + column) * 2;

          if (share > 0) {
            // The nearest point of the path since the last picture.
            const x = column * SPACING - before.x;
            const y = row * SPACING - before.y;
            const t = Math.min(1, Math.max(0, (x * pathX + y * pathY) / pathSquared));
            const dx = x - pathX * t;
            const dy = y - pathY * t;
            const far = Math.hypot(dx, dy) || 1;
            const touch = Math.exp(-((far / REACH) ** 2)) * grip;

            if (touch > 0.002) {
              const aside = (Math.min(1, far / 46) * share) / far;
              speeds[index]! +=
                (-dx * aside * PULL + aheadX * share * ALONG - speeds[index]!) * touch;
              speeds[index + 1]! +=
                (-dy * aside * PULL + aheadY * share * ALONG - speeds[index + 1]!) * touch;
              gaps[index]! += (dx * aside * GAP - gaps[index]!) * touch;
              gaps[index + 1]! += (dy * aside * GAP - gaps[index + 1]!) * touch;
            }
          }

          const left = column > 0 ? index - 2 : index;
          const right = column < columns - 1 ? index + 2 : index;
          const above = row > 0 ? index - columns * 2 : index;
          const below = row < rows - 1 ? index + columns * 2 : index;
          for (let axis = 0; axis < 2; axis += 1) {
            const here = moved[index + axis]!;
            const neighbours =
              moved[left + axis]! +
              moved[right + axis]! +
              moved[above + axis]! +
              moved[below + axis]! -
              4 * here;
            speeds[index + axis]! +=
              (-spring * here -
                drag * speeds[index + axis]! +
                tension * neighbours +
                gaps[index + axis]!) *
              seconds;
            gaps[index + axis]! *= fade;
          }
        }
      }

      for (let index = 0; index < moved.length; index += 1) {
        const step = speeds[index]!;
        moved[index]! += step * seconds;
        most = Math.max(most, Math.abs(moved[index]!), Math.abs(step));
      }

      Object.assign(before, { x: pointer.x, y: pointer.y });
    },
  };
}
