/**
 * WebGL, reduced to what the sky needs: a graphics chip that is fast enough,
 * programs that are prepared in the background, and pictures to draw into.
 */

/**
 * Names of graphics that the processor draws by itself. Browsers fall back to
 * these on a computer without a usable graphics chip, and automated tests run on
 * them. They would show a few pictures a second and slow the whole page down.
 */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/** The graphics for this canvas, or null where the sky cannot be drawn well. */
export function openGraphics(canvas: HTMLCanvasElement): WebGL2RenderingContext | null {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;

  // Firefox names its graphics here. The others name only themselves, and the
  // graphics in an extension that Firefox would complain about.
  let name = String(gl.getParameter(gl.RENDERER));
  if (/^webkit/i.test(name)) {
    const details = gl.getExtension("WEBGL_debug_renderer_info");
    if (details) name = String(gl.getParameter(details.UNMASKED_RENDERER_WEBGL));
  }

  // Light is added up in numbers with a fraction, which needs this extension.
  if (SOFTWARE.test(name) || !gl.getExtension("EXT_color_buffer_float")) {
    closeGraphics(gl);
    return null;
  }

  return gl;
}

export function closeGraphics(gl: WebGL2RenderingContext) {
  gl.getExtension("WEBGL_lose_context")?.loseContext();
}

export const pause = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

/** Waits until the graphics chip has done everything it was asked for so far. */
export async function finished(gl: WebGL2RenderingContext): Promise<void> {
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!fence) return;
  const done = () =>
    gl.isContextLost() ||
    gl.clientWaitSync(fence, gl.SYNC_FLUSH_COMMANDS_BIT, 0) !== gl.TIMEOUT_EXPIRED;
  while (!done()) await pause(4);
  gl.deleteSync(fence);
}

export interface Program {
  use(): void;
  at(uniform: string): WebGLUniformLocation | null;
}

/** Where each picture is expected, for every program that asks for it by this name. */
const PICTURE_UNITS: Record<string, number> = {
  uLight: 0,
  uMist: 0,
  uPlan: 0,
  uPush: 1,
  uGlow: 2,
  uDiscPicture: 3,
  uHaze: 4,
  uNoise: 5,
};
export const unitOf = (name: keyof typeof PICTURE_UNITS) => PICTURE_UNITS[name]!;

/**
 * Prepares programs one after another, without holding up the page: the browser
 * translates each in the background, and nothing asks for the result before it
 * is there, because asking makes the page wait. Null if a program is refused or
 * `wanted` turns false.
 *
 * `constants`: whole numbers that are the same for every picture. `settled`:
 * when nothing moves on the page any more. Firefox translates on the same
 * thread that puts pictures on the screen, so there it has to wait for that.
 */
export async function preparePrograms<Name extends string>(
  gl: WebGL2RenderingContext,
  sources: Readonly<Record<Name, readonly [places: string, colours: string]>>,
  constants: Readonly<Record<string, number>>,
  wanted: () => boolean,
  settled?: Promise<unknown>,
): Promise<Record<Name, Program> | null> {
  const background = gl.getExtension("KHR_parallel_shader_compile");
  const names = Object.keys(sources) as Name[];
  const started: [Name, WebGLProgram][] = [];
  if (!background) await settled;

  for (const name of names) {
    const program = gl.createProgram();
    const [places, colours] = sources[name];
    for (const [type, source] of [
      [gl.VERTEX_SHADER, places],
      [gl.FRAGMENT_SHADER, colours],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    gl.flush();
    started.push([name, program]);

    if (background) {
      while (!gl.getProgramParameter(program, background.COMPLETION_STATUS_KHR)) {
        await pause(10);
        if (!wanted() || gl.isContextLost()) return null;
      }
    } else {
      await finished(gl);
    }
    if (!wanted()) return null;
  }

  const ready = {} as Record<Name, Program>;
  for (const [name, program] of started) {
    if (!background) await pause(0);
    if (!wanted() || !gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

    const places = new Map<string, WebGLUniformLocation | null>();
    const at = (uniform: string) => {
      const known = places.get(uniform);
      if (known !== undefined) return known;
      const place = gl.getUniformLocation(program, uniform);
      places.set(uniform, place);
      return place;
    };
    gl.useProgram(program);
    for (const [uniform, value] of Object.entries({ ...PICTURE_UNITS, ...constants })) {
      const place = at(uniform);
      if (place) gl.uniform1i(place, value);
    }
    ready[name] = { use: () => gl.useProgram(program), at };
  }

  return ready;
}

export interface Picture {
  readonly texture: WebGLTexture;
  readonly width: number;
  readonly height: number;
  resize(width: number, height: number): void;
  /** What is drawn next goes here. `part`: into this much of it, from a corner. */
  target(part?: number): void;
}

/**
 * A picture to draw into, in numbers with a fraction. `light` holds only light,
 * at half the size in memory; the others have an alpha as well. `levels` keeps
 * smaller copies, which `shrink` makes.
 */
export function createPicture(
  gl: WebGL2RenderingContext,
  { light = false, levels = false } = {},
): Picture {
  const texture = gl.createTexture();
  const frame = gl.createFramebuffer();
  let width = 0;
  let height = 0;

  return {
    texture,
    get width() {
      return width;
    },
    get height() {
      return height;
    },
    resize(toWidth, toHeight) {
      if (width === toWidth && height === toHeight) return;
      width = toWidth;
      height = toHeight;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      const shrunk = levels ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, shrunk);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (light) {
        const packed = gl.UNSIGNED_INT_10F_11F_11F_REV;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R11F_G11F_B10F, width, height, 0, gl.RGB, packed, null);
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    },
    target(part = 1) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.viewport(0, 0, Math.round(width * part), Math.round(height * part));
    },
  };
}

/** Puts a picture where the programs expect it. */
export function show(gl: WebGL2RenderingContext, unit: number, texture: WebGLTexture) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
}

/** Makes the smaller copies of a picture that has `levels`. */
export function shrink(gl: WebGL2RenderingContext, picture: Picture) {
  show(gl, 0, picture.texture);
  gl.generateMipmap(gl.TEXTURE_2D);
}

/** A table of values that the programs look things up in. */
export function createTable(gl: WebGL2RenderingContext, unit: number, repeats: boolean) {
  const texture = gl.createTexture();
  show(gl, unit, texture);
  const edge = repeats ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, edge);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, edge);
  return texture;
}
