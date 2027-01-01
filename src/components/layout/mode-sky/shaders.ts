import { EYE, LONG_ARM } from "@/components/layout/mode-sky/galaxies";

/**
 * The programs the graphics chip runs to draw the sky (UX3 8.3, DEC-105), in
 * GLSL. `scene.ts` runs them, in this order:
 *
 * 1. `plan`: a map of one galaxy from above. Drawn once.
 * 2. `glow`: that galaxy's gas and dust, seen from where the visitor is. Drawn
 *    again only when it turns or changes.
 * 3. `soft`: clouds and glow, laid into the sky.
 * 4. `nightSky` and `stars`: the real stars, and those of the galaxy.
 * 5. `ring` and `bend`, while there is a black hole: the disc around it, and
 *    the sky as its gravity bends it.
 * 6. `small`, `haze` and `photo`: light that spreads around bright things, calm
 *    behind words, and how a camera would show it all.
 *
 * They are kept small for a reason. A browser has to translate them before it
 * can draw, on some computers with a slow compiler: an earlier version took six
 * seconds. So noise is looked up in a table, where a star stands is worked out
 * in `star-field.ts`, and long loops have no fixed end, or they would be
 * written out step by step.
 */

/** Places for the words on the page that the sky has to stay calm behind. */
export const WORDS = 16;

/** The disc around the black hole has a picture of its own, this many of its radii wide and high. */
export const DISC = { width: 672, height: 496, across: 23, down: 17 };
/** How the disc is tilted towards the eye, and how it lies on the page. */
const DISC_TILT = 0.2;
const DISC_ROLL = -0.24;

/**
 * How often each loop runs. Told from outside, and only once: a compiler writes
 * a loop out step by step when it knows its end, and that takes it long.
 */
export const LOOPS: Readonly<Record<string, number>> = {
  uOctaves: 5,
  uGlowSteps: 26,
  uRingSteps: 110,
};

const number = (value: number) => value.toFixed(4);

const HEAD = `#version 300 es
precision highp float;
precision highp int;`;

const TURNED = `mat2 turned(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }`;

/* A little noise of its own for every pixel. */
const GRAIN = `float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`;

/* Soft noise between 0 and 1, from the table that noise.ts fills. */
const NOISE = `
uniform sampler2D uNoise;
uniform int uOctaves;
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  return textureLod(uNoise, (i + f * f * (3. - 2. * f) + .5) / 256., 0.).r;
}
float cloud(vec2 p) {
  float sum = 0., size = .5;
  for (int i = 0; i < uOctaves; i++) { sum += size * noise(p); p = mat2(.8, .6, -.6, .8) * p * 2.05 + 7.7; size *= .5; }
  return sum;
}`;

/* Draws over the whole picture. */
const WHOLE = `${HEAD}
layout(location = 0) in vec2 aAt;
void main() { gl_Position = vec4(aAt, 0., 1.); }`;

/* What one galaxy is made of. */
const GALAXY = `
uniform vec4 uDisc;  // how fast it fades outward, thickness, winding of the arms, where they start
uniform vec4 uArms;  // how crowded two arms are, four arms, how narrow they are, dust
uniform vec4 uCore;  // the middle: size, flatness, strength; half the length of a bar
uniform vec4 uRing;  // a ring of young stars: where, how strong, how wide; whether an arm goes on
const float TAU = 6.2831853;`;

/* A star is a small square that faces the eye. This draws its light: round, with
   a tail when it moves fast, and with rays when it is bright. */
const STAR = `${HEAD}
in vec2 vAt;
in vec3 vColor;
in vec3 vStar; // length of its tail, size, rays
out vec4 color;
void main() {
  float along = vAt.x > 0. ? vAt.x : vAt.x < -vStar.x ? vAt.x + vStar.x : 0.;
  float d = length(vec2(along, vAt.y)) / vStar.y;
  float light = exp(-d * d * 1.05) * mix(.12, 1., clamp(1. + vAt.x / max(vStar.x, .001), 0., 1.));
  if (vStar.z > 0.) {
    vec2 a = abs(vAt);
    float fall = mix(.42, .11, vStar.z);
    float rays = exp(-a.x * fall - a.y * a.y * 1.9) + exp(-a.y * fall - a.x * a.x * 1.9);
    light += vStar.z * (rays * .5 + .32 * exp(-length(vAt) * mix(.5, .2, vStar.z)));
  }
  color = vec4(vColor * light, 1.);
}`;

/*
 * Where each star of a galaxy is on the page, and how bright.
 *
 * Index 0 is the galaxy that is leaving, 1 the one that is arriving; at rest
 * both are the same. The second version also lets stars fall into the black hole
 * and come home again. It is prepared later, as nothing needs it at first.
 */
const starPlaces = (falls: boolean) => `${HEAD}
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aLook; // size, brightness, rays, paleness
layout(location = 2) in vec4 aOwn;  // four numbers of its own
layout(location = 3) in vec4 aFrom; // distance from the middle, direction, height, how far off its arm
layout(location = 4) in vec2 aFromKind; // brightness, kind
layout(location = 5) in vec4 aTo;
layout(location = 6) in vec2 aToKind;
uniform vec4 uWind[2]; // how crowded two arms are, four arms, how they wind, where they start
uniform vec4 uSpot[2]; // middle x and y on the page, size in pixels, direction of the arms
uniform vec3 uKeep[2]; // thickness of the disc, how fast its stars go round, how bright they are
uniform mat3 uFace[2]; // turns it into view: x right, y up, z away from the eye
uniform vec2 uSize, uPushSize;
uniform float uTime, uMorph, uDust;
uniform sampler2D uPush, uGlow;
out vec2 vAt;
out vec3 vColor;
out vec3 vStar;
${TURNED}

/* In the galaxy's own space. Stars slow down where the arms are. That is what
   the arms of a real galaxy are: places where the traffic is dense. */
vec3 inGalaxy(int g, vec4 place, vec2 kind) {
  float r = place.x, a = place.y, moving = step(1.5, kind.y), young = mod(kind.y, 2.);
  a += moving * uTime * uKeep[g].y / (.12 + r);
  float off = uSpot[g].w - uWind[g].z * log(max(r, .03) / uWind[g].w) - a;
  a += moving * mix(.55, .95, young) * .5 * (uWind[g].x * sin(2. * off) + uWind[g].y * .5 * sin(4. * off));
  a += place.w + moving * .09 * sin(r * 19. + a * 3.);
  return vec3(cos(a) * r, sin(a) * r, place.z * mix(1., uKeep[g].x, moving));
}

/* On the page, with the dust between it and the eye taken into account. */
vec2 onPage(int g, vec4 place, vec2 kind, out float depth, out float shown) {
  vec3 p = uFace[g] * inGalaxy(g, place, kind), up = uFace[g][2];
  depth = p.z;
  vec2 at = uSpot[g].xy + vec2(p.x, -p.y) * ${number(EYE)} / (${number(EYE)} + p.z) * uSpot[g].z;
  float middle = abs(up.z) > .02 ? clamp(-(up.x * p.x + up.y * p.y) / up.z, -1.2, 1.2) : 0.;
  float through = textureLod(uGlow, vec2(at.x, uSize.y - at.y) / uSize, 0.).a;
  // From the side, the dust that counts is on this side of the middle.
  float behind = max(smoothstep(-.22, .22, depth - middle), smoothstep(.3, .05, abs(up.z)) * .9);
  shown = kind.x * uKeep[g].z * mix(1., through, behind * uDust);
  return at;
}
${
  falls
    ? `
uniform vec3 uHold;    // the black hole: x, y, how far it is open
uniform vec4 uRelease; // after it: x, y, seconds since or -1, how far it was open
uniform float uReach;  // how far its disc of stars goes, in pixels
float more(float n) { return fract(dot(aOwn, vec4(n, n * 1.7, n * .6, n * 2.3)) * 13.7); }

/* Falling into the black hole, along a spiral that gets tighter and faster. */
vec2 falling(float t, out float shown) {
  float life = fract(more(3.1) + t * mix(.10, .19, aOwn.x));
  float r = mix(.72 + .5 * aOwn.z * aOwn.z, .24, pow(life, 1.25)), seat = more(5.3);
  float lane = (floor(seat * 2.) + pow(fract(seat * 2.), 1.9)) * .5;
  float a = mix(lane, seat, step(.72, more(7.9))) * 6.2831853 - 3.1 * log(r) + t * .55;
  // What has been swallowed does not come back while it is open.
  shown = smoothstep(0., .2, life) * smoothstep(1., .84, life) * mix(.55, 1.3, life) * step(more(11.3), .6);
  vec2 p = vec2(cos(a), sin(a) * ${number(Math.sin(DISC_TILT))}) * r * uReach;
  p.y += (more(13.7) - .5) * uReach * .07 * r;
  return turned(${number(DISC_ROLL)}) * p;
}`
    : ""
}

void main() {
  float depth, shown, young = mod(aToKind.y, 2.), thread = 0., tail = 0.;
  vec2 head = onPage(1, aTo, aToKind, depth, shown), way = vec2(1., 0.);
  if (uMorph < 1.) {
    // On its way from its place in one galaxy to its place in the next.
    float d, s, m = clamp(uMorph * 1.35 - aOwn.z * .35, 0., 1.);
    m = m * m * m * (m * (m * 6. - 15.) + 10.);
    vec2 old = onPage(0, aFrom, aFromKind, d, s), middle = mix(uSpot[0].xy, uSpot[1].xy, m);
    head = middle + turned(sin(m * 3.14159) * .9) * (mix(old, head, m) - middle);
    depth = mix(d, depth, m);
    shown = mix(s, shown, m);
    young = mix(mod(aFromKind.y, 2.), young, m);
  }
  head += textureLod(uPush, head / uPushSize, 0.).xy * mix(1.25, .75, smoothstep(-.8, .8, depth)) * mix(.8, 1.2, aOwn.w);
${
  falls
    ? `
  // Where it is falling, or was when it was let go; and where a moment before or after.
  bool letGo = uRelease.z >= 0.;
  float t = uTime - max(uRelease.z, 0.), lit, lit2;
  vec2 home = head, before = head, fall = falling(t, lit), other = falling(t + (letGo ? .02 : -.045), lit2);
  if (!letGo) {
    float pulled = smoothstep(aOwn.z * .78, aOwn.z * .78 + .22, uHold.z), m = pulled * pulled * (3. - 2. * pulled);
    vec2 from = uHold.xy + turned((1. - pulled) * pulled * -2.4) * (home - uHold.xy) * (1. - .4 * pulled);
    head = mix(from, uHold.xy + fall, m);
    before = mix(from, uHold.xy + other, m);
    depth *= 1. - m;
    shown = mix(shown, lit * .75, m);
    thread = m;
  } else if (aOwn.z * .78 + .1 < uRelease.w) {
    // Nothing holds it any more: it drifts on the way it was going, and then home.
    float fast = step(.992, more(17.9));
    vec2 onward = normalize(normalize(other - fall) + normalize(fall + .001) * mix(.25, .75, more(19.1)));
    vec2 ages = max(vec2(uRelease.z, uRelease.z - .045), 0.);
    vec2 far = mix(90. * (1. - exp(-ages * 1.4)), mix(420., 900., more(23.3)) * ages / (1. + ages * .5), fast);
    vec2 back = smoothstep(mix(.1, .7, fast), mix(3.1, 3.6, fast), ages * mix(.9, 1.15, more(29.7)));
    head = mix(uRelease.xy + fall + onward * far.x, home, back.x);
    before = mix(uRelease.xy + fall + onward * far.y, home, back.y);
    shown = mix(lit * mix(.6, 1.1, fast), shown, back.x);
    thread = fast * (1. - back.x);
  }
  float moved = length(head - before);
  tail = min(max(moved - 1.6, 0.) * mix(1.5, 2.6, thread), mix(56., 64., thread));
  if (tail > 0.) way = (head - before) / moved;`
    : ""
}
  float near = smoothstep(.1, -.9, depth), twinkle = .8 + .2 * sin(uTime * mix(.5, 2.6, aOwn.x) + aOwn.y * 40.);
  float light = aLook.y * twinkle * shown * mix(.85, 1.25, near) / (1. + tail * mix(.03, .012, thread));
  if (light < .012) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float size = mix(aLook.x * mix(1., 1.25, near), .62, thread * .7), rays = aLook.z * (1. - thread) * (1. - smoothstep(0., 14., tail));
  vec2 half_ = vec2(size * 2.5) + rays * 46. + step(.01, rays) * 6.;
  vec2 local = vec2(mix(-tail - half_.x, half_.x, aCorner.x * .5 + .5), aCorner.y * half_.y);
  vec2 p = head + way * local.x + vec2(-way.y, way.x) * local.y;
  vec3 tint = mix(mix(vec3(.52, .7, 1.), vec3(.24, .48, 1.), young), vec3(.78, .89, 1.), aLook.w);
  vColor = mix(tint, vec3(.94, .97, 1.), aLook.z * .7) * light;
  vAt = local;
  vStar = vec3(tail, size, rays);
  gl_Position = vec4(p / uSize * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;

/* The real stars, as they stand over Yogyakarta. */
const NIGHT_SKY = `${HEAD}
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aStar; // direction on the sky, magnitude
uniform vec2 uSize, uPushSize;
uniform float uTime, uScale, uDim;
uniform mat3 uSky;
uniform sampler2D uPush;
out vec2 vAt;
out vec3 vColor;
out vec3 vStar;
float more(float n) { return fract(sin(dot(aStar.xyz, vec3(n * 91.7, n * 47.3, n * 73.1))) * 43758.5453); }
void main() {
  vec3 seen = uSky * aStar.xyz;
  if (seen.z < -.3) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vec2 p = uSize * .5 + vec2(seen.x, -seen.y) * 2. / (1. + seen.z) * uScale;
  p += textureLod(uPush, p / uPushSize, 0.).xy * .3;
  float bright = pow(10., -.4 * .62 * (aStar.w - 2.1));
  float great = smoothstep(.55, 3.2, bright), wink = sin(uTime * mix(.7, 3.4, more(1.)) + more(2.) * 40.);
  float size = mix(.62, 1.25, smoothstep(.05, .8, bright)) + great * 1.9;
  float light = (.3 + 1.5 * min(bright, 1.) + great * 2.6) * (.8 + .3 * wink * abs(wink) * (1. + .5 * more(3.))) * uDim;
  float rays = great * .9;
  vec2 half_ = vec2(size * 3.) + rays * 46. + step(.01, rays) * 6.;
  vAt = aCorner * half_;
  vStar = vec3(0., size, rays);
  vColor = mix(mix(vec3(.34, .57, 1.), vec3(.8, .9, 1.), more(4.)), vec3(.94, .97, 1.), great * .7) * light;
  gl_Position = vec4((p + vAt) / uSize * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;

/* One galaxy from straight above, as a map: old stars, young stars, dust, and
   how the sheet of dust bends. */
const PLAN = `${HEAD}
${GALAXY}
uniform float uExtent, uPlanSize;
out vec4 color;
${NOISE}
void main() {
  vec2 q = (gl_FragCoord.xy / uPlanSize * 2. - 1.) * uExtent;
  float r = length(q), a = atan(q.y, q.x);
  color = vec4(0., 0., 0., .5);
  if (r > 1.1) {
    if (uRing.w < .5 || r > ${number(LONG_ARM.end + 0.03)}) return;
    // The long arm goes on.
    float t = clamp((r - 1.) / ${number(LONG_ARM.end - 1)}, 0., 1.);
    float b = uDisc.z * log(uDisc.w) - ${number(LONG_ARM.opens)} * (1. - pow(1. - t, 1.6)) - a;
    float d = (b - TAU * floor(b / TAU + .5)) * r / .085;
    color.g = .4 * exp(-d * d) * (1. - t * t) * smoothstep(1.1, 1.14, r) * (.4 + 1.2 * cloud(q * 9.));
    return;
  }
  // Clouds are drawn out along the arms, as the disc turns faster inside than outside.
  float off = a + uDisc.z * log(max(r, .03) / uDisc.w);
  vec2 round_ = vec2(cos(off), sin(off));
  float drawn = noise(round_ * 5. + r * 11. + 4.) * .6 + noise(round_ * 13. - r * 25. + 1.) * .4;
  float rough = mix(cloud(q * 6. + 3.), drawn, .4), slow = noise(q * 4.3 + 9.), twist = off + (rough - .5) * .8;
  // Just above zero: a power of exactly zero is not a number on some chips.
  vec4 wave = max(.5 + .5 * cos(vec4(2. * twist, 4. * twist, 2. * twist + .8, 4. * twist + 1.1)), 1e-4);
  float arms = pow(wave.x, uArms.z) * uArms.x + pow(wave.y, uArms.z * 1.2) * uArms.y;
  // Dust lies on the inner side of the arms, where the gas is pressed together.
  float inner = pow(wave.z, uArms.z * 2.2) * uArms.x + pow(wave.w, 3.) * uArms.y;
  float ringed = (r - uRing.x) / uRing.z;
  float ring = exp(-ringed * ringed) * uRing.y, hoop = exp(-(ringed + 1.5) * (ringed + 1.5) * 2.) * uRing.y;
  float rim = smoothstep(1.08, .66, r), old = exp(-r / uDisc.x) * .5;
  float young = (exp(-r / (uDisc.x * 1.7)) * arms * 1.35 + ring * .42) * mix(.25, 1.9, smoothstep(.2, .8, rough));
  if (uCore.w > 0.) {
    vec2 b = abs(q) / vec2(uCore.w, .07);
    old += exp(-b.x * b.x * b.x * b.x - b.y * b.y) * 1.7;
  }
  // Thin veins where the clouds meet, and soft clumps between them.
  float vein = clamp(1. - abs(cloud(q * 8. + rough * 2.5) - .5) * 6.5, 0., 1.), clumps = smoothstep(.34, .68, rough);
  float dust = (.2 + 1.9 * inner + 1.6 * hoop) * (clumps * .75 + vein * vein * .75) * uArms.w;
  color = vec4(old * rim, young * rim, dust * rim * smoothstep(.04, .17, r) * exp(-r * .8), slow);
}`;

/* The glow of one galaxy. Each line of sight is followed through the disc: gas
   and stars add light to it, and dust takes it away. What is left of the light
   from behind goes into the alpha. */
const GLOW = `${HEAD}
${GALAXY}
uniform vec4 uSpot;     // middle x and y on the page, size in pixels, direction of the arms
uniform vec4 uMates[2]; // two small companions: place and size
uniform mat3 uFace;
uniform vec2 uSize, uScreen;
uniform float uShown, uExtent;
uniform int uGlowSteps;
uniform sampler2D uPlan;
out vec4 color;
${TURNED}
${GRAIN}
${NOISE}
/* The dark lane a disc shows from the side: torn at its edges, with arms that
   reach out of it. First how dark it is, then how uneven the light around it. */
vec2 lane(float u, float v) {
  vec2 q = vec2(u, v) * 7.5;
  float rough = cloud(q * 1.3 + 2.), fine = cloud(q * 3.4 + 9.);
  float middle = v - .004 - .017 * sin(u * 5.1 + .4) - (rough - .5) * .06;
  float rift = smoothstep(.034 + (fine - .5) * .05, 0., abs(middle));
  float arms = smoothstep(.53, .71, cloud(q * vec2(1.1, 2.1) + vec2(4., 1.3))) * smoothstep(.12, .015, abs(v - .01));
  return vec2(clamp(max(rift * .96, arms * .8), 0., 1.) * smoothstep(1.02, .7, abs(u)), rough);
}
/* A soft ball of stars, seen along a line: how bright, and how much of it is in front. */
vec2 ball(vec3 eye, vec3 way, vec3 middle, vec3 size, float plane) {
  vec3 o = (eye - middle) / size, d = way / size;
  float l = length(d), t = -dot(o, d) / (l * l), b = dot(o, o) - t * t * l * l;
  return vec2(exp(-.5 * b) / l, .5 + .5 * tanh(clamp(1.2 * (plane - t) * l, -6., 6.)));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uScreen.y - gl_FragCoord.y) * uSize / uScreen, q = (p - uSpot.xy) / uSpot.z;
  color = vec4(0., 0., 0., 1.);
  if (dot(q, q) > 4.) return;
  vec3 eye = vec3(0., 0., -${number(EYE)}) * uFace, way = normalize(vec3(q.x, -q.y, ${number(EYE)})) * uFace;

  // From where to where the line is inside the disc.
  float thick = uDisc.y, deep = thick * 3.2, slope = abs(way.z), low = 0., high = abs(eye.z) < deep ? 9. : -1.;
  if (slope > 1e-4) { float a = (-deep - eye.z) / way.z, b = (deep - eye.z) / way.z; low = min(a, b); high = max(a, b); }
  float b = dot(eye.xy, way.xy), a = max(dot(way.xy, way.xy), 1e-5), e = b * b - a * (dot(eye.xy, eye.xy) - mix(1.2, 2.4, uRing.w));
  if (e < 0.) high = -1.;
  else { float s = sqrt(e); low = max(low, (-b - s) / a); high = min(high, (-b + s) / a); }

  float plane = slope > .002 ? -eye.z / way.z : ${number(EYE)}, left = 1., edge = smoothstep(.3, .05, slope);
  vec3 light = vec3(0.);
  if (high > low) {
    float step_ = (high - low) / float(uGlowSteps), t = low + step_ * grain(gl_FragCoord.xy), per = .046 / thick;
    float opaque = mix(24., 3.5, edge) * per * step_;
    mat2 back = turned(-uSpot.w) / (2. * uExtent);
    for (int i = 0; i < uGlowSteps; i++) {
      vec3 at = eye + way * t;
      vec4 plan = textureLod(uPlan, back * at.xy + .5, 1.);
      float z = at.z / thick, up = abs(z), sheet = z + (plan.a - .5) * 1.3;
      light += left * (plan.r * exp(-up * 1.15) * vec3(.38, .63, 1.) + plan.g * exp(-up * 1.7) * vec3(.10, .40, 1.));
      left *= exp(-plan.b * exp(-sheet * sheet * mix(4., 15., plan.a)) * opaque);
      t += step_;
    }
    light *= step_ * per * 2.6 * mix(.72, 1.9, slope);
  }

  // The middle: a bright heart in a wider glow. The part behind the disc is seen through its dust.
  vec2 heart = ball(eye, way, vec3(0.), uCore.x * vec3(.5, .5, .25 + .25 * uCore.y), plane);
  vec2 wide = ball(eye, way, vec3(0.), uCore.x * vec3(1.5, 1.5, 1.5 * uCore.y), plane);
  light += uCore.z * (vec3(.76, .90, 1.) * heart.x * mix(left, 1., heart.y) * 11. + vec3(.36, .63, 1.) * wide.x * mix(left, 1., wide.y) * 2.6);
  for (int i = 0; i < 2; i++) {
    vec4 mate = uMates[i];
    if (mate.w <= 0.) continue;
    vec2 m = ball(eye, way, mate.xyz, vec3(mate.w), plane), n = ball(eye, way, mate.xyz, vec3(mate.w * .38), plane);
    light += (vec3(.34, .58, 1.) * m.x * 2. + vec3(.66, .84, 1.) * n.x * 6.) * mix(left, 1., m.y);
  }

  // From the side, the nearest dust decides what is seen.
  if (edge > 0.) {
    vec3 nearest = eye - way * dot(eye.xy, way.xy) / dot(way.xy, way.xy);
    vec2 torn = lane(dot(nearest.xy, normalize(vec2(-way.y, way.x))), nearest.z);
    light *= mix(1., (1. - torn.x * .93) * mix(.62, 1.5, torn.y), edge);
    left = mix(left, min(1., left + .75) * (1. - torn.x * .95), edge);
  }
  color = vec4(light * uShown, mix(1., left, uShown));
}`;

const CLOUDS = `${HEAD}
uniform vec2 uScreen;
out vec4 color;
${NOISE}
void main() {
  vec2 p = gl_FragCoord.xy / uScreen.y * 2.3;
  float bend = cloud(p * .8 + 3.), c = cloud(p + bend * 1.9), dark = cloud(p * 1.7 + 11.);
  float thick = smoothstep(.42, .82, c) * smoothstep(.25, .6, dark);
  color = vec4(mix(vec3(.03, .09, .42), vec3(.10, .30, .95), smoothstep(.5, .85, c)) * thick, 1.);
}`;

/* The soft layers of the sky: the clouds and the glow of the galaxy. They bend
   with the stars in them, get thinner where those have been drawn apart, and run
   empty as the black hole feeds. */
const SOFT = `${HEAD}
uniform sampler2D uMist, uGlow, uPush;
uniform vec2 uScreen, uSize, uPushSize, uGrid;
uniform vec3 uHole; // x, y, how far it has swallowed everything
out vec4 color;
${TURNED}
${GRAIN}
vec2 pushed(vec2 p) { return textureLod(uPush, p / uPushSize, 0.).xy; }
vec4 cubic(float v) {
  vec4 n = vec4(1., 2., 3., 4.) - v, s = n * n * n;
  float x = s.x, y = s.y - 4. * s.x, z = s.z - 4. * s.y + 6. * s.x;
  return vec4(x, y, z, 6. - x - y - z) / 6.;
}
/* Makes the small picture large without steps. */
vec3 stretched(vec2 uv) {
  vec2 c = uv * uGrid - .5, f = fract(c);
  c -= f;
  vec4 xc = cubic(f.x), yc = cubic(f.y), s = vec4(xc.xz + xc.yw, yc.xz + yc.yw);
  vec4 o = (c.xxyy + vec4(-.5, 1.5, -.5, 1.5) + vec4(xc.yw, yc.yw) / s) / uGrid.xxyy;
  float sx = s.x / (s.x + s.y), sy = s.z / (s.z + s.w);
  return mix(mix(textureLod(uGlow, o.yw, 0.), textureLod(uGlow, o.xw, 0.), sx), mix(textureLod(uGlow, o.yz, 0.), textureLod(uGlow, o.xz, 0.), sx), sy).rgb;
}
void main() {
  color = vec4(0., 0., 0., 1.);
  float g = uHole.z;
  if (g > .97) return;
  vec2 p = vec2(gl_FragCoord.x, uScreen.y - gl_FragCoord.y) * uSize / uScreen, h = vec2(28., 0.);
  float apart = (pushed(p + h.xy).x - pushed(p - h.xy).x + pushed(p + h.yx).y - pushed(p - h.yx).y) / 56.;
  p -= pushed(p);
  vec3 mist = textureLod(uMist, vec2(p.x, uSize.y - p.y) / uSize, 0.).rgb;
  if (g > 0.) {
    vec2 d = p - uHole.xy;
    p = uHole.xy + turned(g * 1.5 * exp(-length(d) / 260.)) * d * (1. + g * .5 * exp(-length(d) / 420.));
  }
  vec3 light = stretched(vec2(p.x, uSize.y - p.y) / uSize) * .9 * clamp(1. - apart * 1.25, .2, 1.9);
  color.rgb = (light * (1. - g) * (1. - g) * (1. - .55 * g) + mist * .1 * (1. - g)) * (1. + (grain(gl_FragCoord.xy) - .5) * .05);
}`;

/* The disc around the black hole. Each line of sight is followed as it bends
   around the mass (Schwarzschild), so the far side of the disc shows above it.
   Alpha: how much of the sky behind it is hidden. */
const RING = `${HEAD}
uniform vec2 uScreen;
uniform float uTime;
uniform int uRingSteps;
out vec4 color;
${NOISE}
float grain(float r, float a) {
  vec2 u = vec2(cos(a), sin(a));
  return noise(u * 2.4 + r * 2.1) * .46 + noise(u * 5.5 + vec2(r * 6.3, -r * 4.4)) * .32 + noise(u * 12. + r * 14.) * .22;
}
vec4 disc(vec3 hit, float r, vec3 eye) {
  float a = atan(hit.z, hit.x), spin = 3.4 * pow(r, -1.5), one = fract(uTime * .14), two = fract(uTime * .14 + .5);
  float g = mix(grain(r, a - spin * one / .14), grain(r + 7., a - spin * two / .14), abs(2. * one - 1.));
  float thick = smoothstep(2.55, 3.2, r) * smoothstep(10.2, 5.4, r) * mix(.25, 1.25, smoothstep(.28, .72, g));
  // The side that comes towards the eye is brighter.
  float beam = 1. / (1. - sqrt(.5 / (r - 1.)) * dot(normalize(vec3(-hit.z, 0., hit.x)), eye) * .85), hot = pow(3. / r, .8) * beam;
  vec3 c = mix(vec3(.015, .05, .34), vec3(.10, .31, 1.), smoothstep(.28, .62, hot));
  c = mix(c, vec3(.45, .72, 1.), smoothstep(.62, 1.05, hot));
  c = mix(c, vec3(.9, .96, 1.), smoothstep(1.05, 1.7, hot));
  return vec4(c * 3.1 * pow(3. / r, 1.15) * mix(beam, beam * beam, .8) * thick, min(thick * .9, 1.));
}
void main() {
  vec2 q = (gl_FragCoord.xy / uScreen - .5) * vec2(${number(DISC.across)}, ${number(DISC.down)});
  vec2 tilt = vec2(${number(Math.sin(DISC_TILT))}, ${number(Math.cos(DISC_TILT))});
  vec3 eye = vec3(0., tilt.x, -tilt.y), pos = eye * 13. + vec3(q.x, 0., 0.) + q.y * vec3(0., tilt.y, tilt.x), way = -eye, turn = cross(pos, way);
  float bend = dot(turn, turn), solid = 0., nearest = 99.;
  vec3 glow = vec3(0.);
  bool caught = false;
  for (int i = 0; i < uRingSteps; i++) {
    float r2 = dot(pos, pos), r = sqrt(r2), dt = clamp(r * .085, .05, 1.1);
    way -= 1.5 * bend * pos / (r2 * r2 * r) * dt;
    vec3 next = pos + way * dt;
    nearest = min(nearest, r);
    if (pos.y * next.y < 0.) {
      vec3 hit = mix(pos, next, pos.y / (pos.y - next.y));
      float far = length(hit.xz);
      if (far > 2.5 && far < 10.3) {
        vec4 light = disc(hit, far, eye) * smoothstep(1.62, 1.95, nearest);
        glow += (1. - solid) * light.rgb;
        solid += (1. - solid) * light.a;
      }
    }
    pos = next;
    if (dot(pos, pos) < 1.05) { caught = true; break; }
    if (dot(pos, pos) > 190. && dot(pos, way) > 0.) break;
  }
  color = vec4(glow, caught ? 1. : solid);
}`;

/* The sky as the black hole lets it through, with the disc laid over it. */
const BEND = `${HEAD}
uniform sampler2D uLight, uDiscPicture;
uniform vec2 uSize, uScreen;
uniform vec4 uHole; // x, y, its radius in pixels, how bright its disc is
uniform float uPart; // how much of the disc's picture is used
out vec4 color;
${TURNED}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uScreen.y - gl_FragCoord.y) * uSize / uScreen, d = p - uHole.xy;
  float size = uHole.z, far = length(d), ring = size * 2.8;
  vec2 from = uHole.xy + d * (1. - min(ring * ring / max(far * far, 1.), 6.));
  vec3 sky = textureLod(uLight, clamp(vec2(from.x, uSize.y - from.y) / uSize, .001, .999), 0.).rgb;
  sky *= mix(1., smoothstep(2.35, 2.75, far / size), smoothstep(1., 5., size));
  vec2 q = turned(${number(-DISC_ROLL)}) * d / size, uv = vec2(q.x / ${number(DISC.across)}, -q.y / ${number(DISC.down)}) + .5;
  vec4 light = vec4(0.);
  if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) {
    vec2 rim = smoothstep(vec2(0.), vec2(.08), uv) * smoothstep(vec2(1.), vec2(.92), uv);
    light = textureLod(uDiscPicture, uv * uPart, 0.) * rim.x * rim.y * uHole.w;
  }
  color = vec4(sky * (1. - light.a) + light.rgb, 1.);
}`;

/* A quarter of the size: the first step to the light that spreads around bright things. */
const SMALL = `${HEAD}
uniform sampler2D uLight;
uniform vec2 uScreen, uFull;
out vec4 color;
void main() {
  vec2 uv = gl_FragCoord.xy / uScreen, e = 1. / uFull;
  color = vec4((textureLod(uLight, uv + e, 0.) + textureLod(uLight, uv - e, 0.) + textureLod(uLight, uv + vec2(e.x, -e.y), 0.) + textureLod(uLight, uv + vec2(-e.x, e.y), 0.)).rgb * .25, 1.);
}`;

/* The light that spreads, and in the alpha how bright the sky may be there:
   calm behind words, so they can always be read (DEC-052). */
const HAZE = `${HEAD}
uniform sampler2D uLight;
uniform vec2 uSize, uScreen;
uniform vec4 uHole, uWords[${WORDS}];
uniform float uCalm;
out vec4 color;
vec3 halo(vec2 uv, float level) {
  vec2 e = exp2(level) * .5 / uScreen;
  return (textureLod(uLight, uv + e, level) + textureLod(uLight, uv - e, level) + textureLod(uLight, uv + vec2(e.x, -e.y), level) + textureLod(uLight, uv + vec2(-e.x, e.y), level)).rgb * .25;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uScreen.y - gl_FragCoord.y) * uSize / uScreen, uv = gl_FragCoord.xy / uScreen;
  float away = 1e3;
  for (int i = 0; i < ${WORDS}; i++) away = min(away, length(max(max(uWords[i].xy - p, p - uWords[i].zw), 0.)));
  vec3 soft = halo(uv, 0.) * .2 + halo(uv, 1.) * .2 + halo(uv, 2.) * .2 + halo(uv, 3.) * .18 + halo(uv, 4.) * .15;
  if (uHole.z > .5) soft *= mix(.06, 1., smoothstep(1.7, 3.4, length(p - uHole.xy) / uHole.z));
  color = vec4(soft, mix(1., mix(.155, 1., smoothstep(6., 104., away)), uCalm));
}`;

/* What a camera would show: bright light turns white instead of burning out. */
const PHOTO = `${HEAD}
uniform sampler2D uLight, uHaze;
uniform vec2 uScreen;
uniform float uGround; // 1: the page's own near-black, 0: black
out vec4 color;
${GRAIN}
void main() {
  vec2 uv = gl_FragCoord.xy / uScreen;
  vec4 haze = textureLod(uHaze, uv, 0.);
  vec3 light = textureLod(uLight, uv, 0.).rgb + haze.rgb;
  float most = max(light.r, max(light.g, light.b)) + 1e-5;
  vec3 shown = mix(light / most, vec3(.88, .94, 1.), smoothstep(1.8, 9., most) * .9) * (1. - exp(-most * 1.05));
  vec3 dark = mix(vec3(.003, .005, .011), vec3(.0225, .036, .062), uGround);
  color = vec4(dark + shown * haze.a + (grain(gl_FragCoord.xy) - .5) / 200., 1.);
}`;

/** What the first picture needs: for each program, what places things and what colours them. */
export const SKY_PROGRAMS = {
  plan: [WHOLE, PLAN],
  glow: [WHOLE, GLOW],
  clouds: [WHOLE, CLOUDS],
  soft: [WHOLE, SOFT],
  nightSky: [NIGHT_SKY, STAR],
  stars: [starPlaces(false), STAR],
  small: [WHOLE, SMALL],
  haze: [WHOLE, HAZE],
  photo: [WHOLE, PHOTO],
} as const;

/** What the black hole needs as well. */
export const BLACK_HOLE_PROGRAMS = {
  fallingStars: [starPlaces(true), STAR],
  ring: [WHOLE, RING],
  bend: [WHOLE, BEND],
} as const;
