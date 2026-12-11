import type { Rig } from "@/lib/site/rigs";

/**
 * Brings a still picture of Nib to life in the browser: its parts swing a
 * little and it blinks. One sharp still is bent in WebGL at the screen's own
 * resolution, so nothing is enlarged or compressed frame by frame. All the
 * pictures on a page share one WebGL context, and only those in view move.
 */
const PERIOD = 3600;
const FRAME = 1000 / 30;
const MAX_PARTS = 6;

const vertex = `#version 300 es
in vec2 at; out vec2 uv;
void main(){ uv = vec2(at.x, 1. - at.y); gl_Position = vec4(at * 2. - 1., 0., 1.); }`;

// Each pixel asks where in the still it came from: the swing is a forward
// move, so its inverse is found by a few steps of fixed-point iteration.
const fragment = `#version 300 es
precision highp float;
uniform sampler2D still; uniform vec2 size; uniform float time; uniform int count;
uniform vec4 place[${MAX_PARTS}]; uniform vec4 swing[${MAX_PARTS}];
in vec2 uv; out vec4 color;
vec2 moved(vec2 p){
  vec2 sum = vec2(0.);
  for (int i = 0; i < ${MAX_PARTS}; i++) {
    if (i >= count) break;
    float d = distance(p, place[i].xy) / place[i].z;
    float w = smoothstep(0., 1., clamp((1.25 - d) / .75, 0., 1.));
    float a = w * swing[i].z * sin(time - swing[i].w + place[i].w * d * .6);
    vec2 r = p - swing[i].xy;
    sum += vec2(r.x * cos(a) - r.y * sin(a), r.x * sin(a) + r.y * cos(a)) - r;
  }
  return sum;
}
void main(){
  vec2 p = uv * size; vec2 q = p;
  for (int i = 0; i < 6; i++) q = p - moved(q);
  vec2 t = q / size;
  // Sample every pixel, with the gradients of the unbent picture: a lookup
  // skipped by some pixels of a 2x2 block leaves the others no gradient, and
  // the GPU then draws a coarse mipmap as a faint line along the edge.
  vec4 c = textureGrad(still, t, dFdx(uv), dFdy(uv));
  vec2 inside = step(vec2(0.), t) * step(t, vec2(1.));
  color = c * inside.x * inside.y;
}`;

interface Player {
  rig: Rig;
  image: HTMLImageElement;
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  open: WebGLTexture;
  closed: WebGLTexture;
  visible: boolean;
  place: Float32Array;
  swing: Float32Array;
}

interface Stage {
  gl: WebGL2RenderingContext;
  canvas: HTMLCanvasElement;
  at: Record<"size" | "time" | "count" | "place" | "swing", WebGLUniformLocation | null>;
  players: Set<Player>;
  frame: number;
  last: number;
}

let stage: Stage | null | undefined;

function createStage(): Stage | null {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "at");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  return {
    gl,
    canvas,
    at: {
      size: uniform("size"),
      time: uniform("time"),
      count: uniform("count"),
      place: uniform("place"),
      swing: uniform("swing"),
    },
    players: new Set(),
    frame: 0,
    last: 0,
  };
}

function texture(gl: WebGL2RenderingContext, source: TexImageSource): WebGLTexture {
  const made = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, made);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return made;
}

/** Keeps the canvas exactly over the picture, at the screen's resolution. */
function fit({ canvas, image }: Player) {
  const width = image.offsetWidth;
  const height = image.offsetHeight;
  const style = getComputedStyle(image);
  Object.assign(canvas.style, {
    left: `${image.offsetLeft}px`,
    top: `${image.offsetTop}px`,
    width: `${width}px`,
    height: `${height}px`,
    objectFit: style.objectFit,
    objectPosition: style.objectPosition,
  });
  // The drawing keeps the picture's shape; object-fit places it in the box.
  const ratio = image.naturalWidth / image.naturalHeight;
  const drawn = style.objectFit === "contain" ? Math.min(width, height * ratio) : width;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(drawn * scale));
  canvas.height = Math.max(1, Math.round((drawn / ratio) * scale));
}

/** Where a point of the still is now, for the mouths that follow the head. */
function follow(player: Player, x: number, y: number, time: number): [number, number] {
  const width = player.image.naturalWidth;
  const height = player.image.naturalHeight;
  const px = x * width;
  const py = y * height;
  let dx = 0;
  let dy = 0;
  for (const [cx, cy, radius, pivotX, pivotY, degrees, phase, lag] of player.rig.parts) {
    const d = Math.hypot(px - cx * width, py - cy * height) / (radius * width);
    const t = Math.min(1, Math.max(0, (1.25 - d) / 0.75));
    const angle =
      t * t * (3 - 2 * t) * ((degrees * Math.PI) / 180) * Math.sin(time - phase + lag * d * 0.6);
    const rx = px - pivotX * width;
    const ry = py - pivotY * height;
    dx += rx * Math.cos(angle) - ry * Math.sin(angle) - rx;
    dy += rx * Math.sin(angle) + ry * Math.cos(angle) - ry;
  }
  return [(px + dx) / width, (py + dy) / height];
}

function drawMouths(player: Player, now: number, time: number) {
  const { context, canvas } = player;
  const turn = Math.floor(now / 1800) % 2;
  for (const mouth of player.rig.mouths ?? []) {
    const speaking = mouth.voice === turn && now % 1800 > 120 && now % 1800 < 1650;
    const level = speaking ? 0.2 + 0.8 * Math.abs(Math.sin(now / 57)) : 0;
    const [x, y] = follow(player, mouth.x, mouth.y, time);
    const w = canvas.width * (0.019 + 0.004 * level);
    const h = canvas.height * (0.006 + 0.028 * level);
    context.save();
    context.translate(x * canvas.width, y * canvas.height + h * 0.4);
    context.beginPath();
    context.roundRect(-w, -h, w * 2, h * 2, Math.min(w, h) * 0.95);
    context.fillStyle = mouth.color;
    context.fill();
    if (level > 0.25) {
      context.clip();
      context.beginPath();
      context.ellipse(0, h * 0.85, w * 0.6, h * 0.7, 0, 0, Math.PI * 2);
      context.fillStyle = "#ff8f8f";
      context.fill();
    }
    context.restore();
  }
}

function paint(now: number) {
  if (!stage) return;
  stage.frame = 0;
  const moving = [...stage.players].filter((player) => player.visible);
  if (moving.length === 0) return;
  stage.frame = requestAnimationFrame(paint);
  if (now - stage.last < FRAME - 2) return;
  stage.last = now;
  const { gl, canvas, at } = stage;
  const time = (now / PERIOD) * Math.PI * 2;
  for (const player of moving) {
    const { width, height } = player.canvas;
    if (canvas.width < width) canvas.width = width;
    if (canvas.height < height) canvas.height = height;
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const shut = now % PERIOD > 1300 && now % PERIOD < 1480;
    gl.bindTexture(gl.TEXTURE_2D, shut ? player.closed : player.open);
    gl.uniform2f(at.size, player.image.naturalWidth, player.image.naturalHeight);
    gl.uniform1f(at.time, time);
    gl.uniform1i(at.count, player.rig.parts.length);
    gl.uniform4fv(at.place, player.place);
    gl.uniform4fv(at.swing, player.swing);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // The picture may be moved or turned by its own styles.
    const { translate, rotate, scale, transform, zIndex } = getComputedStyle(player.image);
    Object.assign(player.canvas.style, { translate, rotate, scale, transform, zIndex });
    player.context.clearRect(0, 0, width, height);
    player.context.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
    if (player.rig.mouths) drawMouths(player, now, time);
    if (player.image.style.opacity !== "0") player.image.style.opacity = "0";
  }
}

const wake = () => {
  if (stage && !stage.frame) stage.frame = requestAnimationFrame(paint);
};

async function load(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

/** Starts moving a picture, and returns how to stop. Does nothing where WebGL is missing. */
export async function bringToLife(image: HTMLImageElement, rig: Rig): Promise<() => void> {
  const parent = image.parentElement;
  if (!image.complete) await new Promise((done) => image.addEventListener("load", done, { once: true }));
  const blink = rig.blink ? await load(`/art/${rig.blink.file}`) : null;
  stage ??= createStage();
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!stage || !context || !parent || !image.isConnected || image.naturalWidth === 0) return () => {};
  const { gl } = stage;
  const width = image.naturalWidth;
  const height = image.naturalHeight;

  let closedSource: TexImageSource = image;
  if (blink && rig.blink) {
    const eyes = document.createElement("canvas");
    eyes.width = width;
    eyes.height = height;
    const draw = eyes.getContext("2d");
    const [x, y, w, h] = rig.blink.box;
    if (draw) {
      draw.drawImage(image, 0, 0);
      draw.clearRect(x, y, w, h);
      draw.drawImage(blink, x, y);
      closedSource = eyes;
    }
  }
  const place = new Float32Array(MAX_PARTS * 4);
  const swing = new Float32Array(MAX_PARTS * 4);
  rig.parts.slice(0, MAX_PARTS).forEach(([cx, cy, radius, px, py, degrees, phase, lag], i) => {
    place.set([cx * width, cy * height, radius * width, lag], i * 4);
    swing.set([px * width, py * height, (degrees * Math.PI) / 180, phase], i * 4);
  });
  const player: Player = {
    rig,
    image,
    canvas,
    context,
    open: texture(gl, image),
    closed: texture(gl, closedSource),
    visible: false,
    place,
    swing,
  };

  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { position: "absolute", pointerEvents: "none", maxWidth: "none" });
  if (getComputedStyle(parent).position === "static") parent.style.position = "relative";
  // Right after the picture, so it stays behind whatever the picture is behind.
  image.after(canvas);
  fit(player);
  stage.players.add(player);

  const resize = new ResizeObserver(() => fit(player));
  resize.observe(image);
  const sight = new IntersectionObserver(
    ([entry]) => {
      player.visible = entry.isIntersecting;
      wake();
    },
    { rootMargin: "80px" },
  );
  sight.observe(image);
  return () => {
    resize.disconnect();
    sight.disconnect();
    stage?.players.delete(player);
    gl.deleteTexture(player.open);
    gl.deleteTexture(player.closed);
    canvas.remove();
    image.style.opacity = "";
  };
}
