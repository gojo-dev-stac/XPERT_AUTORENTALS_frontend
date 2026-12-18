// The camera starts head-on. Unprojecting each grid point at its painted depth
// keeps the artwork pixel-aligned at rest while allowing a small 3D orbit.
const vertexShader = `
  attribute vec2 uv;
  varying vec2 texCoord;
  uniform sampler2D depthMap;
  uniform vec2 orbit;
  void main() {
    texCoord = uv;
    vec2 plane = (uv - 0.5) * vec2(1.77778, -1.0);
    float z = texture2D(depthMap, uv).r - .5;
    vec3 point = vec3(plane * (1.0 - z / 2.4), z);
    vec2 c = cos(orbit), s = sin(orbit);
    point.xz = mat2(c.x, -s.x, s.x, c.x) * point.xz;
    point.yz = mat2(c.y, -s.y, s.y, c.y) * point.yz;
    vec2 margin = min(uv, 1.0-uv);
    float edge = smoothstep(0.0, .13, min(margin.x, margin.y));
    vec2 projection = mix(plane, point.xy / (1.0 - point.z / 2.4), edge);
    gl_Position = vec4(projection * vec2(1.125, 2.0), 0., 1.);
  }
`;

const fragmentShader = `
  precision mediump float;
  uniform sampler2D photo;
  varying vec2 texCoord;
  void main() {
    gl_FragColor = texture2D(photo, texCoord);
  }
`;

function createGrid(columns: number, rows: number) {
  const coords: number[] = [];
  const indices: number[] = [];
  for (let y = 0; y <= rows; y++) {
    for (let x = 0; x <= columns; x++) {
      coords.push(x / columns, y / rows);
      if (x < columns && y < rows) {
        const start = y * (columns + 1) + x;
        const next = start + columns + 1;
        indices.push(start, next, start + 1, next, next + 1, start + 1);
      }
    }
  }
  return { coords: new Float32Array(coords), indices: new Uint16Array(indices) };
}

function buildMesh(gl: WebGLRenderingContext, photo: HTMLImageElement, depth: HTMLImageElement) {
  const program = gl.createProgram();
  if (!program || !gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)) return;
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertexShader],
    [gl.FRAGMENT_SHADER, fragmentShader],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const grid = createGrid(160, 90);
  const vertices = gl.createBuffer();
  const faces = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, grid.coords, gl.STATIC_DRAW);
  const uv = gl.getAttribLocation(program, 'uv');
  gl.enableVertexAttribArray(uv);
  gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, grid.indices, gl.STATIC_DRAW);
  const textures = [photo, depth].map((image, unit) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.uniform1i(gl.getUniformLocation(program, unit ? 'depthMap' : 'photo'), unit);
    return texture;
  });
  const orbit = gl.getUniformLocation(program, 'orbit');
  return {
    render(x: number, y: number) {
      gl.uniform2f(orbit, x, y);
      gl.drawElements(gl.TRIANGLES, grid.indices.length, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      gl.deleteBuffer(vertices);
      gl.deleteBuffer(faces);
      textures.forEach((texture) => gl.deleteTexture(texture));
      gl.deleteProgram(program);
    },
  };
}

export function mountScene(
  hero: HTMLElement,
  image: HTMLImageElement,
  canvas: HTMLCanvasElement,
  name: string,
) {
  let disposed = false;
  let frame: number | undefined;
  let mesh: ReturnType<typeof buildMesh>;
  let x = -0.045;
  let y = 0.012;
  let aimX = 0;
  let aimY = 0;
  let scroll = 0;
  const events = new AbortController();
  const depth = new Image();
  depth.src = `/images/${name}-depth.png`;

  // Only draw during interaction and the short ease back to neutral.
  function draw() {
    frame = undefined;
    if (!mesh || disposed) return;
    x += (aimX - x) * 0.095;
    y += (aimY + scroll - y) * 0.095;
    mesh.render(x, y);
    canvas.style.opacity = '1';
    if (Math.abs(aimX - x) + Math.abs(aimY + scroll - y) > 0.00015) schedule();
  }

  function schedule() {
    if (frame === undefined) frame = requestAnimationFrame(draw);
  }

  function onScroll() {
    const box = hero.getBoundingClientRect();
    if (box.bottom < 0) return;
    scroll = Math.min(window.scrollY / box.height, 1) * 0.043;
    schedule();
  }

  function onMove(event: PointerEvent) {
    const rect = hero.getBoundingClientRect();
    aimX = ((event.clientX - rect.left) / rect.width - 0.5) * 0.128;
    aimY = (0.5 - (event.clientY - rect.top) / rect.height) * 0.06;
    schedule();
  }

  function reset() {
    aimX = aimY = 0;
    schedule();
  }

  function dispose() {
    events.abort();
    disposed = true;
    if (frame !== undefined) cancelAnimationFrame(frame);
    canvas.style.opacity = '0';
    mesh?.dispose();
  }

  Promise.all([image.decode(), depth.decode()])
    .then(() => {
      if (disposed) return;
      const gl = canvas.getContext('webgl', {
        antialias: false,
        alpha: false,
        depth: false,
        powerPreference: 'low-power',
      });
      if (!gl) return;
      mesh = buildMesh(gl, image, depth);
      if (!mesh) return;
      const opts = { signal: events.signal, passive: true };
      canvas.addEventListener('webglcontextlost', dispose, opts);
      hero.addEventListener('pointermove', onMove, opts);
      hero.addEventListener('pointerleave', reset, opts);
      hero.addEventListener('pointercancel', reset, opts);
      window.addEventListener('scroll', onScroll, opts);
      onScroll();
    })
    .catch(dispose);
  return dispose;
}
