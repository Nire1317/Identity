import { useEffect, useRef } from 'react';
import { cn } from '../../lib/cn';
import { useTheme, type ResolvedTheme } from '../../lib/theme';

/* ---------------------------------------------------------------------------------------- */
/* Geometry: flat-shaded regular polyhedra, built once.                                      */
/* ---------------------------------------------------------------------------------------- */

type Vec3 = [number, number, number];

const PHI = (1 + Math.sqrt(5)) / 2;

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const normalize = (a: Vec3): Vec3 => {
  const length = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};

function cyclic(points: Vec3[]): Vec3[] {
  return points.flatMap(([x, y, z]) => [[x, y, z] as Vec3, [y, z, x] as Vec3, [z, x, y] as Vec3]);
}

function signs(x: number, y: number, z: number): Vec3[] {
  const out: Vec3[] = [];
  for (const sx of x === 0 ? [1] : [1, -1])
    for (const sy of y === 0 ? [1] : [1, -1])
      for (const sz of z === 0 ? [1] : [1, -1]) out.push([x * sx, y * sy, z * sz]);
  return out;
}

/**
 * Triangulates the convex hull of a point set by brute force (fine for ≤ 20 points): every
 * triple whose plane has all other points behind it lies on the surface.
 */
function hullTriangles(vertices: Vec3[]): { positions: number[]; normals: number[] } {
  const points = vertices.map(normalize);
  const positions: number[] = [];
  const normals: number[] = [];
  for (let i = 0; i < points.length; i += 1)
    for (let j = i + 1; j < points.length; j += 1)
      for (let k = j + 1; k < points.length; k += 1) {
        const a = points[i]!;
        let b = points[j]!;
        let c = points[k]!;
        let normal = cross(sub(b, a), sub(c, a));
        if (Math.hypot(...normal) < 1e-6) continue;
        normal = normalize(normal);
        if (dot(normal, a) < 0) {
          normal = [-normal[0], -normal[1], -normal[2]];
          [b, c] = [c, b];
        }
        const offset = dot(normal, a);
        const onHull = points.every((p) => dot(normal, p) <= offset + 1e-5);
        if (!onHull) continue;
        positions.push(...a, ...b, ...c);
        normals.push(...normal, ...normal, ...normal);
      }
  return { positions, normals };
}

const SHAPES = [
  hullTriangles(cyclic(signs(0, 1, PHI))), // icosahedron
  hullTriangles([...signs(1, 1, 1), ...cyclic(signs(0, 1 / PHI, PHI))]), // dodecahedron
  hullTriangles(cyclic(signs(1, 0, 0))), // octahedron
];

/* ---------------------------------------------------------------------------------------- */
/* Minimal matrix helpers (column-major, as WebGL expects).                                  */
/* ---------------------------------------------------------------------------------------- */

function perspective(fovY: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1 / Math.tan(fovY / 2);
  const nf = 1 / (near - far);
  // prettier-ignore
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

/** Rotation (Euler X then Y then Z) as a 3×3 column-major matrix. */
function rotation(rx: number, ry: number, rz: number): Float32Array {
  const [cx, sx, cy, sy, cz, sz] = [
    Math.cos(rx),
    Math.sin(rx),
    Math.cos(ry),
    Math.sin(ry),
    Math.cos(rz),
    Math.sin(rz),
  ];
  // R = Rz * Ry * Rx
  // prettier-ignore
  return new Float32Array([
    cz * cy, sz * cy, -sy,
    cz * sy * sx - sz * cx, sz * sy * sx + cz * cx, cy * sx,
    cz * sy * cx + sz * sx, sz * sy * cx - cz * sx, cy * cx,
  ]);
}

/* ---------------------------------------------------------------------------------------- */
/* Shaders                                                                                  */
/* ---------------------------------------------------------------------------------------- */

const VERTEX = `
attribute vec3 aPosition;
attribute vec3 aNormal;
uniform mat4 uProjection;
uniform mat3 uRotation;
uniform vec3 uTranslation;
uniform float uScale;
varying vec3 vNormal;
varying float vDepth;
void main() {
  vec3 world = uRotation * (aPosition * uScale) + uTranslation;
  vNormal = uRotation * aNormal;
  vec4 view = vec4(world - vec3(0.0, 0.0, 16.0), 1.0);
  vDepth = -view.z;
  gl_Position = uProjection * view;
}`;

const FRAGMENT = `
precision mediump float;
uniform vec3 uColor;
uniform vec3 uBackground;
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vNormal;
varying float vDepth;
void main() {
  vec3 n = normalize(vNormal);
  float key = max(dot(n, normalize(vec3(-0.45, 0.75, 0.55))), 0.0);
  float fill = max(dot(n, normalize(vec3(0.6, -0.35, 0.45))), 0.0);
  float rim = pow(1.0 - max(n.z, 0.0), 2.0);
  vec3 color = uColor * (0.38 + 0.62 * key + 0.18 * fill) + rim * 0.08;
  float fog = smoothstep(uFogNear, uFogFar, vDepth);
  gl_FragColor = vec4(mix(color, uBackground, fog * 0.85), 1.0);
}`;

/* ---------------------------------------------------------------------------------------- */
/* Scene                                                                                    */
/* ---------------------------------------------------------------------------------------- */

interface Body {
  shape: number;
  home: Vec3;
  offset: Vec3;
  scale: number;
  angle: Vec3;
  spin: Vec3;
  tone: number;
  phase: number;
  /** Seconds before this body assembles into place during the intro. */
  delay: number;
}

const PALETTES: Record<ResolvedTheme, { background: Vec3; tones: Vec3[] }> = {
  light: {
    background: [1, 1, 1],
    tones: [
      [0.96, 0.96, 0.96],
      [0.88, 0.88, 0.88],
      [0.78, 0.78, 0.78],
      [0.62, 0.62, 0.62],
      [0.16, 0.16, 0.16],
    ],
  },
  dark: {
    background: [0.067, 0.067, 0.067],
    tones: [
      [0.36, 0.36, 0.36],
      [0.27, 0.27, 0.27],
      [0.2, 0.2, 0.2],
      [0.15, 0.15, 0.15],
      [0.82, 0.82, 0.82],
    ],
  },
};

/** Deterministic random so the composition is the same on every visit. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function createBodies(count: number, seed: number): Body[] {
  const random = seeded(seed);
  const bodies: Body[] = [];
  let attempts = 0;
  while (bodies.length < count && attempts < 4000) {
    attempts += 1;
    // An elongated cloud, wider than tall, like a band behind the headline.
    const home: Vec3 = [
      (random() * 2 - 1) * 9.5,
      (random() * 2 - 1) * 4.2,
      (random() * 2 - 1) * 3.2,
    ];
    const ellipse = (home[0] / 9.5) ** 2 + (home[1] / 4.2) ** 2 + (home[2] / 3.2) ** 2;
    if (ellipse > 1) continue;
    const scale = 0.55 + random() * 1.05;
    const clear = bodies.every(
      (other) => Math.hypot(...sub(home, other.home)) > (scale + other.scale) * 0.82,
    );
    if (!clear) continue;
    const toneRoll = random();
    bodies.push({
      shape: Math.floor(random() * SHAPES.length),
      home,
      offset: [0, 0, 0],
      scale,
      angle: [random() * Math.PI * 2, random() * Math.PI * 2, random() * Math.PI * 2],
      spin: [(random() - 0.5) * 0.35, (random() - 0.5) * 0.35, (random() - 0.5) * 0.2],
      // Mostly light tones with an occasional dark accent body.
      tone: toneRoll > 0.9 ? 4 : Math.floor(random() * 4),
      phase: random() * Math.PI * 2,
      // Assemble from the centre outwards, with a little jitter.
      delay: 0.1 + Math.hypot(home[0] / 9.5, home[1] / 4.2) * 0.55 + random() * 0.25,
    });
  }
  return bodies;
}

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

/** Ease-out with a slight overshoot, for bodies popping into place. */
function easeOutBack(t: number): number {
  const c = 1.4;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
}

interface PolyFieldProps {
  className?: string;
  /** Bodies on wide screens; narrow screens get a little over half. */
  count?: number;
  /** Changes the composition while keeping it stable between visits. */
  seed?: number;
  /** Bodies spread out and fly towards the camera as the field scrolls off the top. */
  scrollSpread?: boolean;
}

/**
 * Real-time field of flat-shaded polyhedra rendered with WebGL. Bodies assemble the first
 * time the field is on screen, drift and turn slowly, and scatter away from the cursor before
 * settling back. Decorative only: hidden from assistive tech, paused off-screen, and drawn as a
 * single still frame when reduced motion is preferred.
 */
export function PolyField({
  className,
  count = 46,
  seed = 7,
  scrollSpread = false,
}: PolyFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolved } = useTheme();
  const themeRef = useRef<ResolvedTheme>(resolved);
  const redrawRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    themeRef.current = resolved;
    redrawRef.current();
  }, [resolved]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', {
      antialias: true,
      alpha: true,
      premultipliedAlpha: false,
    });
    if (!gl) return;

    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) return;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const attribute = {
      position: gl.getAttribLocation(program, 'aPosition'),
      normal: gl.getAttribLocation(program, 'aNormal'),
    };
    const uniform = {
      projection: gl.getUniformLocation(program, 'uProjection'),
      rotation: gl.getUniformLocation(program, 'uRotation'),
      translation: gl.getUniformLocation(program, 'uTranslation'),
      scale: gl.getUniformLocation(program, 'uScale'),
      color: gl.getUniformLocation(program, 'uColor'),
      background: gl.getUniformLocation(program, 'uBackground'),
      fogNear: gl.getUniformLocation(program, 'uFogNear'),
      fogFar: gl.getUniformLocation(program, 'uFogFar'),
    };

    const buffers = SHAPES.map((shape) => {
      const position = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, position);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shape.positions), gl.STATIC_DRAW);
      const normal = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, normal);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shape.normals), gl.STATIC_DRAW);
      return { position, normal, count: shape.positions.length / 3 };
    });

    gl.enable(gl.DEPTH_TEST);
    gl.enableVertexAttribArray(attribute.position);
    gl.enableVertexAttribArray(attribute.normal);
    gl.uniform1f(uniform.fogNear, 13);
    gl.uniform1f(uniform.fogFar, 22);

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let bodies = createBodies(window.innerWidth < 640 ? Math.round(count * 0.56) : count, seed);
    let aspect = 1;
    let worldHalfWidth = 10;
    let worldHalfHeight = 5;
    const pointer = { x: 0, y: 0, active: false };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.floor(canvas.clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      aspect = width / height;
      const fov = (34 * Math.PI) / 180;
      // Fit the cloud's width on narrow screens by pulling the camera back via the FOV.
      // Portrait screens show only the middle of the cloud, which still fills the frame.
      const fit = aspect < 1.2 ? Math.min(1.3, 1.2 / aspect) : 1;
      gl.uniformMatrix4fv(uniform.projection, false, perspective(fov * fit, aspect, 0.1, 60));
      worldHalfHeight = Math.tan((fov * fit) / 2) * 16;
      worldHalfWidth = worldHalfHeight * aspect;
    };

    let last = performance.now();
    let elapsed = 0;

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!reduceMotion) elapsed += dt;

      const palette = PALETTES[themeRef.current];
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3fv(uniform.background, palette.background);

      // 0 while the field is fully on screen, 1 once it has scrolled up out of view.
      let spread = 0;
      if (scrollSpread && !reduceMotion) {
        const rect = canvas.getBoundingClientRect();
        spread = Math.min(Math.max(-rect.top / Math.max(rect.height, 1), 0), 1);
        spread = spread * spread * (3 - 2 * spread);
      }

      for (const body of bodies) {
        // Intro: each body pops in, turning, after its own delay. `elapsed` only advances
        // while the field is on screen, so the intro plays when it is first seen.
        const grow = reduceMotion
          ? 1
          : easeOutBack(Math.min(Math.max((elapsed - body.delay) / 0.9, 0), 1));
        if (grow <= 0) continue;

        if (!reduceMotion) {
          body.angle[0] += body.spin[0] * dt;
          body.angle[1] += body.spin[1] * dt;
          body.angle[2] += body.spin[2] * dt;

          // Scatter away from the cursor, then ease back home.
          let target: Vec3 = [0, 0, 0];
          if (pointer.active) {
            const dx = body.home[0] - pointer.x;
            const dy = body.home[1] - pointer.y;
            const distance = Math.hypot(dx, dy) || 0.001;
            const radius = 3.4;
            if (distance < radius) {
              const push = ((radius - distance) / radius) ** 1.5 * 2.6;
              target = [(dx / distance) * push, (dy / distance) * push, push * 0.6];
            }
          }
          const ease = 1 - Math.pow(0.0015, dt);
          body.offset[0] += (target[0] - body.offset[0]) * ease;
          body.offset[1] += (target[1] - body.offset[1]) * ease;
          body.offset[2] += (target[2] - body.offset[2]) * ease;
        }

        const bob = Math.sin(elapsed * 0.6 + body.phase) * 0.12;
        const buffer = buffers[body.shape]!;
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer.position);
        gl.vertexAttribPointer(attribute.position, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer.normal);
        gl.vertexAttribPointer(attribute.normal, 3, gl.FLOAT, false, 0, 0);
        const twist = (1 - Math.min(grow, 1)) * 2.2 + spread * 1.4;
        gl.uniformMatrix3fv(
          uniform.rotation,
          false,
          rotation(body.angle[0] + twist, body.angle[1] + twist, body.angle[2]),
        );
        gl.uniform3f(
          uniform.translation,
          body.home[0] * (1 + spread * 0.7) + body.offset[0],
          body.home[1] * (1 + spread * 0.7) + body.offset[1] + bob,
          body.home[2] + body.offset[2] + spread * 6,
        );
        gl.uniform1f(uniform.scale, body.scale * grow);
        gl.uniform3fv(uniform.color, palette.tones[body.tone]!);
        gl.drawArrays(gl.TRIANGLES, 0, buffer.count);
      }
    };

    let frame = 0;
    let visible = true;
    const loop = (now: number) => {
      draw(now);
      if (!reduceMotion && visible) frame = window.requestAnimationFrame(loop);
    };
    const start = () => {
      window.cancelAnimationFrame(frame);
      last = performance.now();
      frame = window.requestAnimationFrame(loop);
    };

    redrawRef.current = () => window.requestAnimationFrame(draw);

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reduceMotion || !visible) window.requestAnimationFrame(draw);
    });
    resizeObserver.observe(canvas);

    const intersection = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible && !reduceMotion) start();
    });
    intersection.observe(canvas);

    // The canvas sits behind the hero content, so listen on the window.
    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      pointer.active = inside && event.pointerType === 'mouse';
      pointer.x = (((event.clientX - rect.left) / rect.width) * 2 - 1) * worldHalfWidth;
      pointer.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1) * worldHalfHeight;
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);

    const onContextLost = (event: Event) => {
      event.preventDefault();
      window.cancelAnimationFrame(frame);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    resize();
    if (reduceMotion) window.requestAnimationFrame(draw);
    else start();

    return () => {
      window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      redrawRef.current = () => undefined;
      bodies = [];
      buffers.forEach((buffer) => {
        gl.deleteBuffer(buffer.position);
        gl.deleteBuffer(buffer.normal);
      });
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    };
  }, [count, seed, scrollSpread]);

  return <canvas ref={canvasRef} className={cn('block size-full', className)} aria-hidden />;
}
