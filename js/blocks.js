// The 3D blocks behind the page. The same blocks show the landing photo, then
// rebuild themselves into a new shape for every [data-shape] section.
globalThis.Blocks = (() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = matchMedia("(max-width: 900px)").matches;
  const SIDE = small ? 38 : 52; // the photo is SIDE x SIDE blocks
  const N = SIDE * SIDE;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (x) => x * x * (3 - 2 * x);

  // Same numbers on every visit, so the shapes never look unlucky.
  let seed = 5;
  const rnd = () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const hex = (h) => {
    const c = new V.Color(h);
    return [c.r, c.g, c.b];
  };

  // ---- Shapes: each returns pos (x,y,z per block), size and colour ----
  const empty = () => ({ pos: new Float32Array(N * 3), size: new Float32Array(N), col: new Float32Array(N * 3).fill(0.02) });

  // Fills a volume with blocks. at(x, y, z) says which colour is there, or nothing.
  // Only the outer skin is kept, and the block size is searched so that it takes about N of them.
  function volume([w, h, d], at) {
    let lo = 0.05, hi = 0.6, best = null;
    for (let k = 0; k < 9; k++) {
      const s = (lo + hi) / 2;
      const nx = Math.ceil(w / s) + 2, ny = Math.ceil(h / s) + 2, nz = Math.ceil(d / s) + 2;
      const grid = new Array(nx * ny * nz);
      const id = (x, y, z) => x + nx * (y + ny * z);
      const c = (i, n) => (i - (n - 1) / 2) * s;
      for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) grid[id(x, y, z)] = at(c(x, nx), c(y, ny), c(z, nz));
      const cells = [];
      for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
        const g = grid[id(x, y, z)];
        if (g && !(grid[id(x - 1, y, z)] && grid[id(x + 1, y, z)] && grid[id(x, y - 1, z)] && grid[id(x, y + 1, z)] && grid[id(x, y, z - 1)] && grid[id(x, y, z + 1)])) cells.push([c(x, nx), c(y, ny), c(z, nz), g]);
      }
      if (cells.length <= N) { best = { cells, s }; hi = s; } else lo = s;
    }
    return place(best.cells.map(([x, y, z, g]) => [x, y, z, best.s * 0.97, g]));
  }

  // Puts a list of [x, y, z, size, colour] on the N blocks. Spare blocks wait, tiny, inside the shape.
  function place(cells) {
    const out = empty();
    const seen = {};
    cells = cells.map((c) => [c, c[1] + rnd() * 1.6]).sort((a, b) => b[1] - a[1]).map((c) => c[0]);
    for (let i = 0; i < N; i++) {
      const c = cells[i] || cells[(i * 7) % cells.length];
      out.pos.set([c[0], c[1], c[2]], i * 3);
      out.size[i] = i < cells.length ? c[3] : 0.0001;
      out.col.set((seen[c[4]] ??= hex(c[4])), i * 3);
    }
    return out;
  }

  // A flat drawing, given depth.
  function drawing(paint, w, h, d) {
    const S = 256;
    const cv = document.createElement("canvas");
    cv.width = cv.height = S;
    const g = cv.getContext("2d", { willReadFrequently: true });
    paint(g, S);
    const px = g.getImageData(0, 0, S, S).data;
    const names = {};
    return volume([w, h, d], (x, y) => {
      const u = Math.floor((x / w + 0.5) * S), v = Math.floor((0.5 - y / h) * S);
      if (u < 0 || v < 0 || u >= S || v >= S) return null;
      const i = (v * S + u) * 4;
      if (px[i + 3] < 128) return null;
      const k = (px[i] << 16) | (px[i + 1] << 8) | px[i + 2];
      return (names[k] ??= `rgb(${px[i]},${px[i + 1]},${px[i + 2]})`);
    });
  }

  const WIDE = 6.6; // width of the photo
  const make = {
    photo() {
      const out = empty();
      const s = WIDE / SIDE;
      for (let i = 0; i < N; i++) {
        const x = (i % SIDE) - (SIDE - 1) / 2, y = (SIDE - 1) / 2 - Math.floor(i / SIDE);
        // The edge of the photo comes loose; the face never does.
        const r = Math.max(Math.abs(x), Math.abs(y) * 0.98) / (SIDE / 2);
        const loose = r > 0.8 && y > -SIDE * 0.36 ? Math.pow((r - 0.8) / 0.2, 1.5) : 0;
        const away = loose > rnd() * 1.1 ? loose : 0;
        out.pos.set([x * s * (1 + away * rnd() * 0.9), y * s * (1 + away * rnd() * 0.25), away * (rnd() - 0.3) * 3], i * 3);
        out.size[i] = s * (away ? 0.4 + rnd() * 0.5 : 0.998);
      }
      return out;
    },
    // Loose blocks around the edges of the screen, leaving the middle free for words.
    drift() {
      const out = empty();
      for (let i = 0; i < N; i++) {
        const a = rnd() * Math.PI * 2, r = 4.7 + rnd() * 4;
        out.pos.set([Math.cos(a) * r * 1.55, Math.sin(a) * r * 0.95, -2.5 + rnd() * 4.5], i * 3);
        out.size[i] = rnd() < 0.6 ? 0.0001 : 0.06 + rnd() * rnd() * 0.34;
        const g = 0.03 + rnd() * 0.2;
        out.col.set(rnd() < 0.12 ? hex("#ff3b1d") : [g, g, g], i * 3);
      }
      return out;
    },
    burst() {
      const out = empty();
      for (let i = 0; i < N; i++) {
        const a = rnd() * Math.PI * 2, b = Math.acos(2 * rnd() - 1), r = 5 + rnd() * 6;
        out.pos.set([Math.sin(b) * Math.cos(a) * r, Math.sin(b) * Math.sin(a) * r, Math.cos(b) * r * 0.7 - 2], i * 3);
        out.size[i] = 0.0001;
      }
      return out;
    },
    // A neural network: four layers of nodes, and every connection between them.
    network() {
      const layers = [[-2.7, 3, 0.36], [-0.9, 5, 0.3], [0.9, 5, 0.3], [2.7, 2, 0.44]];
      const nodes = layers.map(([x, n, r], l) => Array.from({ length: n }, (_, i) => [x, (i - (n - 1) / 2) * (l === 3 ? 1.9 : 1.2), Math.sin(i * 2.1 + l) * 0.75, r]));
      const cells = [];
      const all = nodes.flat();
      const edges = nodes.slice(1).flatMap((to, l) => nodes[l].flatMap((a) => to.map((b) => [a, b])));
      const perNode = Math.floor((N * 0.56) / all.length), perEdge = Math.floor((N * 0.44) / edges.length);
      for (const [x, y, z, r] of all) for (let i = 0; i < perNode; i++) {
        const k = 1 - (2 * (i + 0.5)) / perNode, q = Math.sqrt(1 - k * k), a = i * 2.39996;
        cells.push([x + Math.cos(a) * q * r, y + k * r, z + Math.sin(a) * q * r, r * 0.36, "#0a0505"]);
      }
      edges.forEach(([a, b], e) => {
        for (let i = 0; i < perEdge; i++) {
          const t = 0.13 + (0.74 * (i + 0.5)) / perEdge;
          cells.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 0.055, e % 4 ? "#fff3ee" : "#0a0505"]);
        }
      });
      return place(cells);
    },
    window: () => drawing((g, S) => {
      const box = (c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
      box("#121014", 0, 0, S, S, 22);
      box("#f4f4f6", 0, 0, S, 46, [22, 22, 0, 0]);
      for (const [i, c] of ["#ff4b2e", "#ffb000", "#19b86a"].entries()) box(c, 14 + i * 26, 13, 20, 20, 3);
      g.fillStyle = "#ff8a2b";
      g.beginPath(); g.moveTo(94, 88); g.lineTo(94, 214); g.lineTo(184, 151); g.fill();
    }, 6, 4.4, 0.7),
    pointer: () => drawing((g) => {
      const arrow = new Path2D("M60 14 60 202 104 162 134 236 168 222 138 150 198 150Z");
      g.lineJoin = "round";
      g.lineWidth = 26; g.strokeStyle = "#fff"; g.stroke(arrow);
      g.fillStyle = "#101010"; g.fill(arrow);
    }, 5.4, 5.4, 0.9),
    phone: () => drawing((g, S) => {
      const box = (c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
      box("#0c0716", 0, 0, S, S, [44, 44, 44, 44]);
      box("#efeaff", 18, 10, S - 36, S - 20, [28, 28, 28, 28]);
      box("#0c0716", 92, 17, 72, 9, 4);
      [["#4b22d6", 40, 172, 48], ["#4b22d6", 82, 142, 78], ["#4b22d6", 124, 106, 114], ["#ff7a1a", 166, 62, 158]].forEach(([c, x, y, h]) => box(c, x, y, 30, h, 3));
    }, 3, 5.8, 0.55),
    frog: () => volume([5.4, 4.6, 4], (x, y, z) => {
      const ball = (cx, cy, cz, rx, ry, rz) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 < 1;
      const m = Math.abs(x);
      if (Math.hypot(m - 0.98, y - 1.24, z - 0.72) < 0.56) return z > 0.98 && Math.hypot(m - 0.92, y - 1.24) < 0.27 ? "#0d1a10" : "#ffffff";
      if (Math.hypot(m - 0.98, y - 1.12, z - 0.46) < 0.68) return "#2fbf4a";
      if (ball(0, 0, 0, 1.85, 1.3, 1.42)) {
        if (z > 0.7 && Math.abs(y - (0.16 + m * m * 0.1)) < 0.075 && m < 1.25) return "#0d1a10";
        if (z > 0.6 && Math.hypot(m - 1.32, y - 0.02) < 0.24) return "#ff7d9c";
        return z > 0.35 && y < 0.05 && m < 1.3 ? "#d9f59a" : "#2fbf4a";
      }
      const f = [m, y, z];
      const leg = (cx, cy, cz, rx, ry, rz) => ((f[0] - cx) / rx) ** 2 + ((f[1] - cy) / ry) ** 2 + ((f[2] - cz) / rz) ** 2 < 1;
      if (leg(1.82, -0.62, -0.2, 0.62, 0.82, 1)) return "#1f9c3a";
      if (leg(1.95, -1.32, 0.6, 0.6, 0.2, 0.72) || leg(0.8, -1.3, 1.25, 0.46, 0.2, 0.5)) return "#2fbf4a";
      return null;
    }),
    cap: () => volume([6.2, 4.2, 6.2], (x, y, z) => {
      const m = Math.abs(x) + Math.abs(z);
      if (Math.abs(x) < 0.16 && Math.abs(z) < 0.16 && y > 0.9 && y < 1.2) return "#ffc22e";
      if (m < 2.95 && y > 0.6 && y < 0.93) return m > 2.72 ? "#1d6b52" : "#0a0f0d";
      if (y <= 0.6 && y > -0.75 && Math.hypot(x, z) < 1.42 && Math.hypot(x, z) > 1.05) return y < -0.5 ? "#ffc22e" : "#0a0f0d";
      const over = y > 0.93 && y < 1.08 && Math.abs(x - z) < 0.2 && x > 0 && x < 1.5;
      if (over) return "#ffc22e";
      if (Math.abs(x - 1.52) < 0.15 && Math.abs(z - 1.52) < 0.15 && y < 1.08 && y > -0.7) return "#ffc22e";
      if (Math.hypot(x - 1.52, z - 1.52) < 0.3 && y <= -0.7 && y > -1.5) return "#ffc22e";
      return null;
    }),
    at: () => drawing((g, S) => {
      g.font = `900 300px Anybody, Arial Black, sans-serif`;
      g.fontStretch = "normal";
      g.textAlign = "center";
      const m = g.measureText("@");
      const k = Math.min((S - 6) / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight), (S - 6) / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
      g.fillStyle = "#ff3b1d";
      g.translate(S / 2 + ((m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2) * k, S / 2 + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) * k);
      g.scale(k, k);
      g.fillText("@", 0, 0);
    }, 5.6, 5.6, 1.1),
  };

  // Where each shape stands: x and y as a share of the visible half screen, its size, and its resting turn.
  const STAND = {
    photo: { x: 0, y: -0.02, k: 1.1, ry: 0, rx: 0 },
    drift: { x: 0, y: 0, k: 1, ry: -0.06, rx: 0 },
    network: { x: 0.53, y: 0.12, k: 0.9, ry: -0.5, rx: 0.12 },
    window: { x: 0.53, y: 0.3, k: 0.84, ry: -0.55, rx: 0.12 },
    pointer: { x: 0.5, y: 0.08, k: 1.02, ry: -0.5, rx: 0.1 },
    phone: { x: 0.48, y: 0.06, k: 1.02, ry: -0.6, rx: 0.08 },
    frog: { x: 0.46, y: 0.16, k: 1.05, ry: -0.35, rx: 0.12 },
    cap: { x: 0.46, y: 0.12, k: 0.95, ry: -0.2, rx: 0.42 },
    at: { x: 0.55, y: 0.24, k: 0.82, ry: -0.4, rx: 0.08 },
  };

  function start(canvas, stage) {
    let renderer;
    try {
      renderer = new V.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      return null; // No 3D here: the plain photo and coloured sections stay.
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 1.8));
    renderer.toneMapping = V.NeutralToneMapping;
    const scene = new V.Scene();
    const camera = new V.PerspectiveCamera(32, 1, 0.1, 60);
    camera.position.z = 14;
    const pmrem = new V.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new V.RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.75;
    const sun = new V.DirectionalLight("#fff", 2.4);
    sun.position.set(-4, 6, 8);
    scene.add(sun);

    const geo = new V.RoundedBoxGeometry(1, 1, 1, small ? 1 : 2, 0.07);
    const uv = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) uv.set([(i % SIDE) / SIDE, 1 - (Math.floor(i / SIDE) + 1) / SIDE], i * 2);
    geo.setAttribute("tile", new V.InstancedBufferAttribute(uv, 2));
    const tex = new V.TextureLoader().load(globalThis.PHOTO);
    tex.colorSpace = V.SRGBColorSpace;
    tex.anisotropy = 4;
    const uni = { uPhoto: { value: tex }, uMix: { value: 1 } };
    const mat = new V.MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.25 });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uni);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec2 tile; varying vec2 vTile; varying float vFront;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>\nvTile = tile + (position.xy + 0.5) / ${SIDE}.0; vFront = step(0.4, position.z);`);
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D uPhoto; uniform float uMix; varying vec2 vTile; varying float vFront;")
        .replace("#include <opaque_fragment>", "float lean = clamp(normalize(vNormal).z, 0.0, 1.0);\noutgoingLight = mix(outgoingLight, texture2D(uPhoto, vTile).rgb * (0.3 + 0.7 * smoothstep(0.0, 0.8, lean)) + outgoingLight * 0.05, uMix * vFront);\n#include <opaque_fragment>");
    };
    const mesh = new V.InstancedMesh(geo, mat, N);
    mesh.instanceMatrix.setUsage(V.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.setColorAt(0, new V.Color());
    mesh.instanceColor.setUsage(V.DynamicDrawUsage);
    const group = new V.Group();
    group.add(mesh);
    scene.add(group);

    const shapes = {};
    const shape = (name) => (shapes[name] ??= make[name]());

    // Each block's own habits while it travels.
    const delay = new Float32Array(N), way = new Float32Array(N * 3), push = new Float32Array(N), phase = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      delay[i] = rnd() * 0.45;
      phase[i] = rnd() * 6.28;
      way.set([(rnd() - 0.5) * 5, (rnd() - 0.5) * 4, rnd() * 5 - 1], i * 3);
    }

    const list = [...document.querySelectorAll("[data-shape]")].map((el) => ({ el, shape: el.dataset.shape, color: new V.Color(el.dataset.color), css: el.dataset.color, joins: "joins" in el.dataset }));
    const ray = new V.Raycaster(), plane = new V.Plane(new V.Vector3(0, 0, 1), 0), hit = new V.Vector3(99, 99, 0), mouse = { x: 0, y: 0, sx: 0, sy: 0, on: false };
    const o = new V.Object3D(), bg = new V.Color(), v2 = new V.Vector2();
    let W = 0, H = 0, halfW = 1, halfH = 1, wide = true, speed = 0;
    const intro = { t: still ? 1 : 0 };
    const hop = { y: 0, s: 1 };

    function size() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (w === W && h === H) return;
      W = w; H = h;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      halfW = halfH * camera.aspect;
      wide = W > 900;
    }
    const stand = (name) => {
      const s = STAND[name];
      if (wide) {
        // Never wider than the half of the screen it stands in.
        const k = name === "photo" || name === "drift" ? s.k : s.k * Math.min(1, halfW / 6.6);
        return { ...s, x: s.x * halfW, y: s.y * halfH, k };
      }
      if (name === "drift") return { ...s, x: 0, y: 0, k: 0.8 };
      const k = name === "photo" ? (halfW * 2.02) / WIDE : (halfW * 1.5) / 6;
      return { ...s, x: 0, y: name === "photo" ? halfH * 0.98 - (68 / H) * 2 * halfH - (WIDE * k) / 2 : halfH * 0.38, k };
    };

    let was = "";
    function frame(now) {
      if (document.hidden) return;
      size();
      // Which section are we in, and how far has it come in?
      let at = 0;
      const tops = list.map((s) => s.el.getBoundingClientRect());
      for (let i = 1; i < list.length; i++) if (tops[i].top < H) at = i;
      const cur = list[at];
      const box = tops[at];
      const gone = box.bottom <= 0; // an opaque section covers the whole screen
      canvas.style.visibility = gone ? "hidden" : "";
      if (gone) return;
      let t = at ? clamp((H - box.top) / (H * 0.95)) : 1;
      const from = !at ? "burst" : cur.joins ? list[at - 1].shape : "burst";
      if (!at) t = intro.t;
      if (still && at) t = t > 0.5 ? 1 : 0;
      const inside = clamp(-box.top / Math.max(1, box.height - H));

      bg.copy(cur.joins ? list[at - 1].color : cur.color);
      if (cur.joins) bg.lerp(cur.color, smooth(clamp(t * 1.6 - 0.3)));
      const css = `#${bg.getHexString()}`;
      if (css !== was) stage.style.backgroundColor = was = css;

      const A = shape(from), B = shape(cur.shape);
      const sa = stand(from === "burst" ? cur.shape : from), sb = stand(cur.shape), e = smooth(t);
      // On phones the games text is long, so the frog scrolls away with it.
      if (!wide) {
        const up = (i) => (Math.max(0, -tops[i].top) / H) * 2 * halfH;
        if (cur.shape === "frog") sb.y += up(at);
        if (from === "frog") sa.y += up(at - 1);
      }
      const mixTo = (k) => sa[k] + (sb[k] - sa[k]) * e;
      mouse.sx += (mouse.x - mouse.sx) * 0.07;
      mouse.sy += (mouse.y - mouse.sy) * 0.07;
      const T = still ? 0 : now / 1000;
      const face = cur.shape === "photo" ? 1 : 0;
      const turn = face ? 0 : cur.shape === "drift" ? inside * 0.12 : (inside - 0.35) * 0.9 + Math.sin(T * 0.5) * 0.08;
      const lift = at === 0 ? clamp(-box.top / H) : 0; // leaving the landing page
      group.position.set(mixTo("x"), mixTo("y") + hop.y + (face ? lift * halfH * 0.5 : Math.sin(T * 0.9) * 0.07), 0);
      group.rotation.set(mixTo("rx") + mouse.sy * (face ? 0.09 : 0.16), mixTo("ry") + turn + mouse.sx * (face ? 0.16 : 0.3), 0);
      group.scale.set(mixTo("k") / Math.sqrt(hop.s), mixTo("k") * hop.s, mixTo("k") / Math.sqrt(hop.s));
      group.updateMatrixWorld();

      if (mouse.on) {
        ray.setFromCamera(v2.set(mouse.x, -mouse.y), camera);
        if (ray.ray.intersectPlane(plane, hit)) group.worldToLocal(hit);
      } else hit.set(99, 99, 0);

      uni.uMix.value = face ? 1 : from === "photo" ? 1 - smooth(clamp(t * 2)) : 0;
      const M = mesh.instanceMatrix.array, C = mesh.instanceColor.array;
      const net = cur.shape === "network" ? t : 0;
      const reach = face ? 0.95 : 0.85;
      const loose = still ? 0 : Math.min(0.5, Math.abs(speed) * 0.006);
      for (let i = 0; i < N; i++) {
        const j = i * 3;
        const p = smooth(clamp((t - delay[i]) / 0.55));
        const arc = Math.sin(p * Math.PI);
        let x = A.pos[j] + (B.pos[j] - A.pos[j]) * p + way[j] * arc;
        let y = A.pos[j + 1] + (B.pos[j + 1] - A.pos[j + 1]) * p + way[j + 1] * arc;
        let z = A.pos[j + 2] + (B.pos[j + 2] - A.pos[j + 2]) * p + way[j + 2] * arc;
        let s = A.size[i] + (B.size[i] - A.size[i]) * p + arc * 0.05;
        const dx = x - hit.x, dy = y - hit.y, dd = Math.sqrt(dx * dx + dy * dy);
        const want = dd < reach ? (1 - dd / reach) ** 1.4 : 0;
        push[i] += (want - push[i]) * (want > push[i] ? 0.25 : 0.045);
        const q = push[i];
        z += q * (face ? 1.1 : 0.8);
        if (!face) { x += (dx / (dd + 0.01)) * q * 0.35; y += (dy / (dd + 0.01)) * q * 0.35; }
        // Scrolling away from the photo peels blocks off it, the top row last.
        const peel = lift ? clamp(lift * 1.9 - delay[i] * 2) : 0;
        x += way[j] * (peel * 1.2 + loose); y += way[j + 1] * (peel + loose); z += way[j + 2] * (peel + loose);
        if (net && s > 0.04 && s < 0.07) s *= 1 + 1.5 * net * Math.max(0, Math.sin(x * 2.2 - T * 3.4)) ** 4;
        o.position.set(x, y, z);
        o.rotation.set(way[j + 1] * (arc * 0.8 + peel) + dy * q * 0.9, way[j] * (arc * 0.8 + peel) - dx * q * 0.9, arc * phase[i] * 0.3);
        if (cur.shape === "drift") { o.position.y += Math.sin(T * 0.6 + phase[i]) * 0.12 * p; o.rotation.x += (T * 0.2 + phase[i]) * p; o.rotation.y += phase[i] * p; }
        o.scale.setScalar(Math.max(s, 0.0001));
        o.updateMatrix();
        o.matrix.toArray(M, i * 16);
        for (let k = 0; k < 3; k++) C[j + k] = A.col[j + k] + (B.col[j + k] - A.col[j + k]) * p;
      }
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
      renderer.render(scene, camera);
    }

    if (!matchMedia("(hover: none)").matches) {
      addEventListener("pointermove", (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; mouse.on = true; }, { passive: true });
      document.documentElement.addEventListener("pointerleave", () => { mouse.on = false; mouse.x = mouse.y = 0; });
    }
    // Build the later shapes while the visitor is still reading the first screen.
    const rest = list.map((s) => s.shape);
    (function next() {
      const name = rest.shift();
      if (!name) return;
      shape(name);
      setTimeout(next, 60);
    })();
    return { frame, intro, hop, speed: (v) => (speed += (v - speed) * 0.15) };
  }

  return { start, still };
})();
