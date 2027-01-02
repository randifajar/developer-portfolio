/**
 * A table of chance for the soft noise in the shaders: 256 by 256 values, which
 * repeat. Looking one up is far cheaper than working it out for every pixel, and
 * a program that looks it up is ready sooner.
 */
export const NOISE_SIZE = 256;

const fraction = (value: number) => value - Math.floor(value);

export function createNoise(): Uint8Array<ArrayBuffer> {
  const table = new Uint8Array(NOISE_SIZE * NOISE_SIZE);

  for (let row = 0; row < NOISE_SIZE; row += 1) {
    for (let column = 0; column < NOISE_SIZE; column += 1) {
      // Counted from the middle, so that places left of it and above it have values of their own.
      const x = fraction((column < NOISE_SIZE / 2 ? column : column - NOISE_SIZE) * 0.1031);
      const y = fraction((row < NOISE_SIZE / 2 ? row : row - NOISE_SIZE) * 0.1031);
      const sum = x * (y + 33.33) + y * (x + 33.33) + x * (x + 33.33);
      table[row * NOISE_SIZE + column] = Math.round(
        fraction((x + sum + y + sum) * (x + sum)) * 255,
      );
    }
  }

  return table;
}
