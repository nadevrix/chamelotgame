// Brings the picture of the chameleon to life. The picture is stretched over a fine net, and each part of the
// body moves the net its own way: the feet stay on the branch while the body rocks, breathes, looks and curls.
const WIDE = 1400
const TALL = 572
const ROOM = { x: 0.1, y: 0.25 } // free space around the picture, so nothing is cut when it moves
const NET = { x: 100, y: 42 }

const SHAPE = `#version 300 es
in vec2 at;
uniform float time, nod, drop;
out vec2 spot;
vec2 turn(vec2 p, vec2 around, float a) { vec2 d = p - around; return around + vec2(cos(a) * d.x - sin(a) * d.y, sin(a) * d.x + cos(a) * d.y); }
void main() {
  float x = at.x, y = at.y;
  vec2 p = at;
  float tail = mix(smoothstep(960., 1240., x), smoothstep(1040., 1095., x), smoothstep(270., 330., y));
  float head = (1. - smoothstep(245., 345., x)) * (1. - smoothstep(325., 375., y));
  float hand = (1. - smoothstep(215., 300., x)) * smoothstep(335., 365., y) * (1. - smoothstep(485., 500., y));
  float loose = max(max(smoothstep(545., 330., y), tail), (1. - smoothstep(290., 320., x)) * (1. - smoothstep(482., 500., y)));

  vec2 middle = vec2(1215., 405.);
  float curl = .2 * sin(time * .8 - .9) * (1. - smoothstep(20., 185., distance(at, middle))) * tail;
  p = turn(p, middle, curl);
  p = turn(p, vec2(1120., 235.), .055 * sin(time * .8) * tail);
  p = turn(p, vec2(285., 372.), (.11 * sin(time * 1.15) + .035 * sin(time * 3.1)) * hand);
  p = turn(p, vec2(318., 225.), nod * head);

  float chest = exp(-pow((x - 600.) / 270., 2.)) * (1. - smoothstep(390., 450., y));
  p.y += (y - 250.) / 170. * 6.5 * sin(time * 1.9) * chest;
  float rock = sin(time * 1.25) + .35 * sin(time * 3.75);
  p += vec2(13. * rock, 3.5 * cos(time * 2.5)) * loose;

  spot = at;
  p.y += drop;
  vec2 room = vec2(${ROOM.x.toFixed(2)}, ${ROOM.y.toFixed(2)});
  vec2 part = (p / vec2(${WIDE}., ${TALL}.) + room) / (1. + 2. * room);
  gl_Position = vec4(part.x * 2. - 1., 1. - part.y * 2., 0., 1.);
}`

const PAINT = `#version 300 es
precision highp float;
in vec2 spot;
uniform sampler2D skin;
uniform vec2 gaze;
uniform float shut, drop;
out vec4 color;
void main() {
  if (drop > 0.) { color = vec4(.02, .09, .08, 1.) * texture(skin, spot / vec2(${WIDE}., ${TALL}.), 4.).a * .4; return; }
  vec2 eye = vec2(171., 160.);
  vec2 from = spot - eye;
  float far = length(from);
  vec2 see = spot - gaze * 15. * (1. - smoothstep(12., 50., far));
  see += from / max(far, 1.) * shut * 24. * (1. - smoothstep(4., 46., far));
  color = texture(skin, see / vec2(${WIDE}., ${TALL}.));
}`

/** Puts a living copy over the picture inside `holder`. Returns null when the browser cannot. */
export function wake(holder) {
  const picture = holder.querySelector('img')
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [kind, text] of [[gl.VERTEX_SHADER, SHAPE], [gl.FRAGMENT_SHADER, PAINT]]) {
    const shader = gl.createShader(kind)
    gl.shaderSource(shader, text)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)

  const points = []
  const corners = []
  for (let j = 0; j <= NET.y; j++) for (let i = 0; i <= NET.x; i++) points.push(i / NET.x * WIDE, j / NET.y * TALL)
  for (let j = 0; j < NET.y; j++) for (let i = 0; i < NET.x; i++) {
    const a = j * (NET.x + 1) + i
    corners.push(a, a + 1, a + NET.x + 1, a + 1, a + NET.x + 2, a + NET.x + 1)
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(corners), gl.STATIC_DRAW)
  const at = gl.getAttribLocation(program, 'at')
  gl.enableVertexAttribArray(at)
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
  const set = Object.fromEntries(['time', 'nod', 'drop', 'gaze', 'shut'].map((name) => [name, gl.getUniformLocation(program, name)]))
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

  let ready = false
  picture.decode().then(() => {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    ready = true
  }, () => {})
  holder.append(canvas)

  let gaze = { x: 0, y: 0 }
  let nod = 0
  /** `to` is where it looks, from -1 to 1 on each side. */
  function draw(time, dt, to) {
    if (!ready) return
    const sharp = Math.min(devicePixelRatio, 2)
    const width = Math.round(picture.clientWidth * (1 + 2 * ROOM.x) * sharp)
    const height = Math.round(picture.clientHeight * (1 + 2 * ROOM.y) * sharp)
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; gl.viewport(0, 0, width, height) }
    const quick = Math.min(1, dt * 11)
    gaze = { x: gaze.x + (to.x - gaze.x) * quick, y: gaze.y + (to.y - gaze.y) * quick }
    nod += (-to.y * 0.1 - nod) * Math.min(1, dt * 2.2)
    const blink = time % 4.7
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform1f(set.time, time)
    gl.uniform1f(set.nod, nod)
    gl.uniform2f(set.gaze, gaze.x, gaze.y)
    gl.uniform1f(set.shut, blink < 0.26 ? Math.sin(blink / 0.26 * Math.PI) : 0)
    for (const drop of [14, 0]) {
      gl.uniform1f(set.drop, drop)
      gl.drawElements(gl.TRIANGLES, corners.length, gl.UNSIGNED_SHORT, 0)
    }
    holder.classList.add('awake')
  }
  return { draw, sleep: () => gl.getExtension('WEBGL_lose_context')?.loseContext() }
}
