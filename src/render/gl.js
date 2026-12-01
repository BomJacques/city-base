// A small sprite renderer on the graphics chip: textured four-cornered shapes, each with a colour it is multiplied by.
// Colours are { r, g, b } from 0 to 255; positions are screen units.
const BATCH = 8000;
const VERT = `#version 300 es
layout(location=0) in vec2 a_pos; layout(location=1) in vec2 a_uv; layout(location=2) in vec4 a_col;
uniform vec2 u_size; out vec2 v_uv; out vec4 v_col;
void main() { v_uv = a_uv; v_col = a_col; gl_Position = vec4(a_pos.x / u_size.x * 2.0 - 1.0, 1.0 - a_pos.y / u_size.y * 2.0, 0.0, 1.0); }`;
const FRAG = `#version 300 es
precision mediump float; in vec2 v_uv; in vec4 v_col; uniform sampler2D u_tex; uniform vec4 u_haze; uniform float u_fade; uniform vec3 u_light; out vec4 colour;
// (a corner with no solidity at all is light itself: it is added to what is there, and the hour does not dim it)
void main() { vec4 c = texture(u_tex, v_uv, -0.35) * v_col; if (v_col.a > 0.0) c.rgb *= u_light; c.rgb = mix(c.rgb, u_haze.rgb * c.a, u_haze.a); colour = c * u_fade; }`;

// blurring: one three-cornered shape over the whole target, nine samples in a line (five reads, by taking them in pairs)
const WIDE_VERT = `#version 300 es
out vec2 v_uv; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); v_uv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const BLUR_FRAG = `#version 300 es
precision mediump float; in vec2 v_uv; uniform sampler2D u_tex; uniform vec2 u_step; out vec4 colour;
void main() {
  vec4 c = texture(u_tex, v_uv) * 0.227027;
  c += (texture(u_tex, v_uv + u_step * 1.384615) + texture(u_tex, v_uv - u_step * 1.384615)) * 0.316216;
  c += (texture(u_tex, v_uv + u_step * 3.230769) + texture(u_tex, v_uv - u_step * 3.230769)) * 0.070270;
  colour = c;
}`;

const WHITE = { r: 255, g: 255, b: 255 };
const seen = new Map();
/** '#rrggbb' as { r, g, b }. */
export function rgb(hex) { let c = seen.get(hex); if (!c) { const n = parseInt(hex.slice(1), 16); c = { r: n >> 16, g: (n >> 8) & 255, b: n & 255 }; seen.set(hex, c); } return c; }
const pack = (c, a) => (((a * 255 + 0.5) << 24) | ((c.b * a + 0.5) << 16) | ((c.g * a + 0.5) << 8) | (c.r * a + 0.5)) >>> 0;

/** Returns null if the browser cannot do it. onRestore is called after the graphics chip has been taken away and given back.
 *  makeMoving paints a second sheet, for the things that move. */
export function createRenderer(canvas, makeAtlas, onRestore, makeMoving) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return null;
  const buffer = new ArrayBuffer(BATCH * 4 * 20); const floats = new Float32Array(buffer); const ints = new Uint32Array(buffer);
  let program; let sizeAt; let hazeAt; let fadeAt; let lightAt; let vbo; let atlas; let sheet; let moving = null; let moveSheet = null; let current = null; let n = 0; let drawn = 0; let lost = false;
  // for blur: the rows behind are drawn small off screen, softened there, and then laid on the screen
  let shapes; let wide; let softer; let stepAt; let targets = null; let soft = null; let screen = { w: 1, h: 1, ratio: 1 };

  function setup() {
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    program = gl.createProgram(); gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    softer = gl.createProgram(); gl.attachShader(softer, shader(gl.VERTEX_SHADER, WIDE_VERT)); gl.attachShader(softer, shader(gl.FRAGMENT_SHADER, BLUR_FRAG)); gl.linkProgram(softer);
    if (!gl.getProgramParameter(softer, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(softer));
    stepAt = gl.getUniformLocation(softer, 'u_step'); wide = gl.createVertexArray(); targets = null; soft = null;
    gl.useProgram(program); sizeAt = gl.getUniformLocation(program, 'u_size'); hazeAt = gl.getUniformLocation(program, 'u_haze'); fadeAt = gl.getUniformLocation(program, 'u_fade'); lightAt = gl.getUniformLocation(program, 'u_light');
    shapes = gl.createVertexArray(); gl.bindVertexArray(shapes);
    vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, buffer.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 8);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 16);
    const index = new Uint16Array(BATCH * 6);
    for (let i = 0; i < BATCH; i++) index.set([0, 1, 2, 0, 2, 3].map((k) => i * 4 + k), i * 6);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    atlas = makeAtlas(gl.getParameter(gl.MAX_TEXTURE_SIZE));
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    sheet = texture(atlas.canvas);
    if (makeMoving) { moving = makeMoving(gl.getParameter(gl.MAX_TEXTURE_SIZE)); moveSheet = texture(moving.canvas); moving.canvas.width = 0; moving.canvas.height = 0; gl.bindTexture(gl.TEXTURE_2D, sheet); }
    current = sheet;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    // the large picture is on the graphics chip now; let go of the copy
    atlas.canvas.width = 0; atlas.canvas.height = 0;
  }
  /** Copies a picture to the graphics chip, with smaller copies for looking from further off. */
  function texture(source) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  setup();
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; setup(); onRestore(); });

  const flush = () => {
    if (!n) return;
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, floats, 0, n * 20);
    gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0); drawn += n; n = 0;
  };
  /** Two pictures off screen, w by h, to blur from one to the other. */
  function offScreen(w, h) {
    if (targets && targets.w === w && targets.h === h) return targets;
    for (const t of targets?.both ?? []) { gl.deleteFramebuffer(t.frame); gl.deleteTexture(t.picture); }
    const make = () => {
      const picture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, picture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const frame = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
      return { picture, frame };
    };
    targets = { w, h, both: [make(), make()] }; gl.bindTexture(gl.TEXTURE_2D, current);
    return targets;
  }
  /** Draws one whole picture over the target now bound, blurred along (dx, dy). */
  function across(picture, dx, dy) { gl.bindTexture(gl.TEXTURE_2D, picture); gl.uniform2f(stepAt, dx, dy); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  const vertex = (i, x, y, u, v, col) => { floats[i] = x; floats[i + 1] = y; floats[i + 2] = u; floats[i + 3] = v; ints[i + 4] = col; };

  return {
    gl,
    get places() { return atlas.places; },
    get res() { return atlas.res; },
    /** Device pixels to a unit of the screen. */
    get ratio() { return screen.ratio; },
    /** Where each moving piece is on its sheet. */
    get movers() { return moving?.places; },
    /** Takes what is drawn next from the sheet of moving pieces, or (false) from the main one again. */
    moving(on) { const want = on ? moveSheet : sheet; if (want === current) return; flush(); current = want; gl.bindTexture(gl.TEXTURE_2D, want); },
    get lost() { return lost; },
    /** Starts a frame on a screen of w by h units, with ratio device pixels to each. */
    begin(w, h, ratio) {
      const W = Math.round(w * ratio); const H = Math.round(h * ratio); screen = { w, h, ratio }; if (soft) { soft = null; gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      gl.viewport(0, 0, W, H); gl.uniform2f(sizeAt, w, h); gl.uniform4f(hazeAt, 0, 0, 0, 0); gl.uniform1f(fadeAt, 1); gl.uniform3f(lightAt, 1, 1, 1); gl.clearColor(0.14, 0.14, 0.18, 1); gl.clear(gl.COLOR_BUFFER_BIT); n = 0; drawn = 0;
    },
    /** Four corners: top left, top right, bottom right, bottom left, and the part of the atlas to stretch over them. */
    quad(x0, y0, x1, y1, x2, y2, x3, y3, u0, v0, u1, v1, tint = WHITE, alpha = 1) {
      if (n === BATCH) flush();
      const i = n * 20; const col = pack(tint, alpha);
      vertex(i, x0, y0, u0, v0, col); vertex(i + 5, x1, y1, u1, v0, col); vertex(i + 10, x2, y2, u1, v1, col); vertex(i + 15, x3, y3, u0, v1, col); n++;
    },
    /** What is drawn next is seen by light of this colour: [r, g, b], 1 for full daylight. */
    light(colour = [1, 1, 1]) { flush(); gl.uniform3f(lightAt, colour[0], colour[1], colour[2]); },
    /** Adds light: a part of the sheet over a rectangle, in a colour, added to what is already there. */
    glow(x0, y0, x1, y1, u0, v0, u1, v1, tint = WHITE, strength = 1) {
      if (n === BATCH) flush();
      const k = Math.max(0, Math.min(1, strength)); const col = (((tint.b * k) << 16) | ((tint.g * k) << 8) | (tint.r * k)) >>> 0;
      const i = n * 20; vertex(i, x0, y0, u0, v0, col); vertex(i + 5, x1, y0, u1, v0, col); vertex(i + 10, x1, y1, u1, v1, col); vertex(i + 15, x0, y1, u0, v1, col); n++;
    },
    /** Adds light over four corners: top left, top right, bottom right, bottom left. */
    glowQuad(x0, y0, x1, y1, x2, y2, x3, y3, u0, v0, u1, v1, tint = WHITE, strength = 1) {
      if (n === BATCH) flush();
      const k = Math.max(0, Math.min(1, strength)); const col = (((tint.b * k) << 16) | ((tint.g * k) << 8) | (tint.r * k)) >>> 0;
      const i = n * 20; vertex(i, x0, y0, u0, v0, col); vertex(i + 5, x1, y1, u1, v0, col); vertex(i + 10, x2, y2, u1, v1, col); vertex(i + 15, x3, y3, u0, v1, col); n++;
    },
    /** A solid quad with its own lightness at each corner (top left, top right, bottom right, bottom left). */
    shaded(x0, y0, x1, y1, x2, y2, x3, y3, u0, v0, u1, v1, tint, shade) {
      if (n === BATCH) flush();
      const i = n * 20; const at = (k) => (0xff000000 | (Math.min(255, tint.b * k) << 16) | (Math.min(255, tint.g * k) << 8) | Math.min(255, tint.r * k)) >>> 0;
      vertex(i, x0, y0, u0, v0, at(shade[0])); vertex(i + 5, x1, y1, u1, v0, at(shade[1])); vertex(i + 10, x2, y2, u1, v1, at(shade[2])); vertex(i + 15, x3, y3, u0, v1, at(shade[3])); n++;
    },
    /** A flat rectangle that fades from one colour at the top to another at the bottom. */
    fade(x, y, w, h, top, bottom, topAlpha = 1, bottomAlpha = topAlpha) {
      if (n === BATCH) flush();
      const i = n * 20; const { u0, v0 } = atlas.places.white; const a = pack(top, topAlpha); const b = pack(bottom, bottomAlpha);
      vertex(i, x, y, u0, v0, a); vertex(i + 5, x + w, y, u0, v0, a); vertex(i + 10, x + w, y + h, u0, v0, b); vertex(i + 15, x, y + h, u0, v0, b); n++;
    },
    /** What is drawn from here goes off screen, to be softened: at this share of the screen's size. */
    softStart(share = 0.5) {
      flush(); const w = Math.max(1, Math.round(canvas.width * share)); const h = Math.max(1, Math.round(canvas.height * share));
      soft = offScreen(w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, soft.both[0].frame); gl.viewport(0, 0, w, h); gl.clearColor(0.14, 0.14, 0.18, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    },
    /** Blurs everything drawn since softStart, by about this many screen units. */
    soften(radius) {
      if (!soft || !(radius > 0)) return;
      flush();
      // (nine samples stretch smoothly only so far: a wider blur is made of several narrower ones)
      const reach = (radius * screen.ratio * soft.w) / canvas.width / 3.23; const times = Math.max(1, Math.min(6, Math.ceil((reach / 1.4) ** 2))); const step = reach / Math.sqrt(times);
      const [a, b] = soft.both;
      gl.useProgram(softer); gl.bindVertexArray(wide); gl.disable(gl.BLEND);
      for (let i = 0; i < times; i++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, b.frame); across(a.picture, step / soft.w, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, a.frame); across(b.picture, 0, step / soft.h);
      }
      gl.enable(gl.BLEND); gl.useProgram(program); gl.bindVertexArray(shapes); gl.bindTexture(gl.TEXTURE_2D, current);
    },
    /** Lays the softened picture on the screen; what follows is drawn sharp over it. */
    softEnd() {
      if (!soft) return;
      flush(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(softer); gl.bindVertexArray(wide); gl.disable(gl.BLEND); across(soft.both[0].picture, 0, 0);
      gl.enable(gl.BLEND); gl.useProgram(program); gl.bindVertexArray(shapes); gl.bindTexture(gl.TEXTURE_2D, current); soft = null;
    },
    /** How what is drawn next is hazed (a colour and how much of it) and how solid it is. */
    air(colour, amount = 0, solid = 1) { flush(); gl.uniform4f(hazeAt, colour.r / 255, colour.g / 255, colour.b / 255, amount); gl.uniform1f(fadeAt, solid); },
    /** A picture of its own (a drawn building), kept on the chip until dropped. */
    upload(source) { flush(); const t = texture(source); gl.bindTexture(gl.TEXTURE_2D, current); return t; },
    drop(t) { gl.deleteTexture(t); },
    /** Draws such a picture over a rectangle. */
    picture(t, x, y, w, h, tint = WHITE, alpha = 1, flip = false) {
      flush(); gl.bindTexture(gl.TEXTURE_2D, t); this.quad(x, y, x + w, y, x + w, y + h, x, y + h, flip ? 1 : 0, 0, flip ? 0 : 1, 1, tint, alpha); flush(); gl.bindTexture(gl.TEXTURE_2D, current);
    },
    /** Adds such a picture as light. */
    pictureGlow(t, x, y, w, h, tint = WHITE, strength = 1, flip = false) {
      flush(); gl.bindTexture(gl.TEXTURE_2D, t); this.glow(x, y, x + w, y + h, flip ? 1 : 0, 0, flip ? 0 : 1, 1, tint, strength); flush(); gl.bindTexture(gl.TEXTURE_2D, current);
    },
    end() { flush(); return drawn; },
  };
}
