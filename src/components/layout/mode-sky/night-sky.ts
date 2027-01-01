import { REAL_STARS } from "@/components/layout/mode-sky/real-stars";
import { RADIANS, type Mat3 } from "@/components/layout/mode-sky/rotation";

/**
 * The real stars in front of the galaxies, as they stand over Yogyakarta now
 * (UX3 8.3). Nobody has to notice that; it is simply easier to believe than
 * stars scattered by chance.
 */
const YOGYAKARTA = { latitude: -7.8, longitude: 110.36 };

/** Where the page looks: south, this high, and this much from side to side. In degrees. */
const VIEW = { height: 27, across: 108 };

/** The sky turns this many times faster than it does, which is just enough to see. */
const FASTER = 75;
const SIDEREAL_DAY = 86164;

/** Four numbers per star: its direction on the sky, and its magnitude. */
export function unpackRealStars(packed: string = REAL_STARS): Float32Array<ArrayBuffer> {
  const bytes = Uint8Array.from(atob(packed), (letter) => letter.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const count = Math.floor(bytes.length / 5);
  const stars = new Float32Array(count * 4);

  for (let index = 0; index < count; index += 1) {
    const at = index * 5;
    const ascension = (view.getUint16(at, true) / 65535) * 2 * Math.PI;
    const declination = ((view.getUint16(at + 2, true) / 65535) * 180 - 90) * RADIANS;
    stars[index * 4] = Math.cos(declination) * Math.cos(ascension);
    stars[index * 4 + 1] = Math.cos(declination) * Math.sin(ascension);
    stars[index * 4 + 2] = Math.sin(declination);
    stars[index * 4 + 3] = view.getUint8(at + 4) / 30 - 1.5;
  }

  return stars;
}

/** The right ascension that stands due south over Yogyakarta at this moment, in degrees. */
export function siderealTime(date: Date): number {
  const days = date.getTime() / 86400000 + 2440587.5 - 2451545;
  return (((280.46061837 + 360.98564736629 * days + YOGYAKARTA.longitude) % 360) + 360) % 360;
}

/** The sidereal time this many seconds later, on the page. */
export const turnedOn = (sidereal: number, seconds: number) =>
  (sidereal + (360 / SIDEREAL_DAY) * FASTER * seconds) % 360;

/**
 * Turns directions on the sky into the page's: x to the right, which is west
 * when looking south, y up, and z forward.
 */
export function skyOnPage(sidereal: number): Mat3 {
  const [sinT, cosT] = [Math.sin(sidereal * RADIANS), Math.cos(sidereal * RADIANS)];
  const latitude = YOGYAKARTA.latitude * RADIANS;
  const [sinP, cosP] = [Math.sin(latitude), Math.cos(latitude)];
  const [sinH, cosH] = [Math.sin(VIEW.height * RADIANS), Math.cos(VIEW.height * RADIANS)];
  const west = [sinT, -cosT, 0] as const;
  const up = [cosT * cosP, sinT * cosP, sinP] as const;
  const south = [cosT * sinP, sinT * sinP, -cosP] as const;
  const column = (axis: 0 | 1 | 2) =>
    [
      west[axis],
      up[axis] * cosH - south[axis] * sinH,
      south[axis] * cosH + up[axis] * sinH,
    ] as const;

  return [...column(0), ...column(1), ...column(2)];
}

/** How many pixels one unit of the flattened sky takes on a page this wide. */
export const skyScale = (width: number) => width / 4 / Math.tan((VIEW.across / 4) * RADIANS);
