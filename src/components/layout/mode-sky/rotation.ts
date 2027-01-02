/**
 * Turning things in three dimensions: x to the right, y up, z away from the
 * eye. Angles are in radians, matrices in columns, as WebGL wants them.
 */
export type Vec3 = readonly [number, number, number];
export type Mat3 = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export const RADIANS = Math.PI / 180;

export const aroundX = (angle: number): Mat3 => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return [1, 0, 0, 0, c, s, 0, -s, c];
};

export const aroundY = (angle: number): Mat3 => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return [c, 0, -s, 0, 1, 0, s, 0, c];
};

export const aroundZ = (angle: number): Mat3 => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return [c, s, 0, -s, c, 0, 0, 0, 1];
};

export function applied(m: Mat3, [x, y, z]: Vec3): Vec3 {
  return [
    m[0] * x + m[3] * y + m[6] * z,
    m[1] * x + m[4] * y + m[7] * z,
    m[2] * x + m[5] * y + m[8] * z,
  ];
}

/** Does `second` first, then `first`. */
export function combined(first: Mat3, second: Mat3): Mat3 {
  const [a, b, c] = [
    applied(first, [second[0], second[1], second[2]]),
    applied(first, [second[3], second[4], second[5]]),
    applied(first, [second[6], second[7], second[8]]),
  ];
  return [...a, ...b, ...c];
}
