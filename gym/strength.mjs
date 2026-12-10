import * as THREE from 'three';
import { mergeGeometries } from '../assets/vendor/three/addons/utils/BufferGeometryUtils.js';

// Each station is built in metres. Local +Z faces the aisle.
export function buildStrengthStations(
  station,
  { mesh, box, tube, frame, cylinder, cable, pulley, foot, handle, pad, bolt },
  m,
) {
  const across = [0, 0, Math.PI / 2];
  const front = [Math.PI / 2, 0, 0];
  function group(parent, x, y, z) {
    const part = new THREE.Group();
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }
  // Oval-section bent steel. A transported frame keeps the profile continuous at bends.
  function spar(g, points, width = 0.105, depth = width, finish = m.frameLight) {
    const curve = new THREE.CatmullRomCurve3(points.map((v) => new THREE.Vector3(...v)));
    const steps = (points.length - 1) * 6;
    const sides = 16;
    const frames = curve.computeFrenetFrames(steps, false);
    const positions = [],
      normals = [],
      uvs = [],
      indices = [];
    for (let i = 0; i <= steps; i++) {
      const p = curve.getPointAt(i / steps);
      for (let j = 0; j <= sides; j++) {
        const angle = (2 * Math.PI * j) / sides,
          a = Math.cos(angle),
          b = Math.sin(angle);
        const vertex = p
          .clone()
          .addScaledVector(frames.normals[i], (a * width) / 2)
          .addScaledVector(frames.binormals[i], (b * depth) / 2);
        const normal = frames.normals[i]
          .clone()
          .multiplyScalar(a / width)
          .addScaledVector(frames.binormals[i], b / depth)
          .normalize();
        positions.push(...vertex.toArray());
        normals.push(...normal.toArray());
        uvs.push(i / steps, j / sides);
        if (i < steps && j < sides) {
          const k = i * (sides + 1) + j;
          indices.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1);
        }
      }
    }
    for (let j = 1; j < sides - 1; j++) {
      const end = steps * (sides + 1);
      indices.push(0, j + 1, j, end, end + j, end + j + 1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(indices);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    mesh(g, geometry, finish);
  }
  // A single atlas carries the small physical setting markers on every stack.
  const decalSheet = document.createElement('canvas');
  decalSheet.width = 512;
  decalSheet.height = 512;
  const ctx = decalSheet.getContext('2d');
  ctx.fillStyle = '#253033';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#d1b583';
  ctx.fillRect(18, 9, 8, 41);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#eceae2';
  ctx.fillText('LOAD SELECTOR', 43, 29);
  ctx.font = '13px monospace';
  ctx.fillText('13 POSITIONS', 44, 48);
  for (let j = 0; j < 13; j++) {
    const y = 64 + j * 34;
    ctx.fillStyle = j % 2 ? '#313b3b' : '#273233';
    ctx.fillRect(0, y, 88, 33);
    ctx.fillStyle = '#e4ded0';
    ctx.font = 'bold 25px monospace';
    ctx.fillText(String(j + 1).padStart(2, '0'), 10, y + 26);
    ctx.fillStyle = '#ad9670';
    ctx.fillRect(63, y + 15, 14, 3);
  }
  const atlas = new THREE.CanvasTexture(decalSheet);
  atlas.colorSpace = THREE.SRGBColorSpace;
  const ink = new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.61 });
  function decal(w, h, x, y, sw, sh) {
    const shape = new THREE.PlaneGeometry(w, h);
    const uv = shape.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (x + uv.getX(i) * sw) / 512, 1 - (y + (1 - uv.getY(i)) * sh) / 512);
    }
    return shape;
  }
  const strips = Array.from({ length: 13 }, (_, index) => {
    const strip = decal(0.071, 0.037, 0, 64 + 34 * (12 - index), 88, 33);
    return strip.translate(0, 0.277 + index * 0.052, 0);
  });
  const stackScale = mergeGeometries(strips);
  strips.forEach((strip) => strip.dispose());
  const coverMark = decal(0.27, 0.063, 0, 0, 264, 58);

  // Formed rear shroud: the rounded skin wraps the back and sides, leaving a real
  // opening at the front for the plates, guide rods and selector to be visible.
  function tower(g, x, z, height = 1.64, yaw = 0) {
    const t = group(g, x, 0, z);
    t.rotation.y = yaw;
    for (const side of [-1, 1]) foot(t, side * 0.245, 0);
    const cross = [
      [-0.32, 0.15],
      [-0.34, 0.06],
      [-0.33, -0.15],
      [-0.29, -0.22],
      [-0.2, -0.25],
      [0.2, -0.25],
      [0.29, -0.22],
      [0.33, -0.15],
      [0.34, 0.06],
      [0.32, 0.15],
    ];
    const wall = new THREE.Shape();
    cross.forEach(([u, v], i) => (i ? wall.lineTo(u, -v) : wall.moveTo(u, -v)));
    for (const [u, v] of [...cross].reverse()) wall.lineTo(u * 0.9, -v * 0.9);
    wall.closePath();
    const body = new THREE.ExtrudeGeometry(wall, {
      depth: height - 0.34,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.015,
      bevelSegments: 2,
    });
    body.rotateX(-Math.PI / 2);
    mesh(t, body, m.shell, [0, 0.19, 0]);
    box(t, [0.67, 0.105, 0.43], [0, 0.18, -0.025], m.frame, 0.049);
    box(t, [0.66, 0.12, 0.43], [0, height - 0.13, -0.025], m.frame, 0.055);
    for (const side of [-1, 1]) {
      tube(t, [side * 0.305, 0.24, 0.148], [side * 0.305, height - 0.19, 0.148], 0.012, m.frameLight);
      tube(t, [side * 0.155, 0.22, 0.02], [side * 0.155, height - 0.18, 0.02], 0.015, m.chrome);
    }
    for (let i = 0; i < 13; i++) {
      const y = 0.277 + i * 0.052;
      box(t, [0.48, 0.045, 0.25], [0, y, 0.025], m.plate, 0.011);
      cylinder(t, 0.012, 0.006, [0.04, y, 0.153], m.rubber, front, 0.012, 10);
    }
    tube(t, [0, 0.9, 0.02], [0, height - 0.18, 0.02], 0.008, m.cable);
    // The back of the guard is trimmed in graphite, with a raised central rib.
    box(t, [0.46, height - 0.54, 0.036], [0, height / 2 - 0.008, -0.262], m.frame, 0.017);
    box(t, [0.063, height - 0.61, 0.022], [0, height / 2 - 0.01, -0.285], m.shell, 0.01);
    cylinder(t, 0.036, 0.081, [0.04, 0.277 + 5 * 0.052, 0.185], m.brass, front);
    cable(
      t,
      [
        [0.04, 0.54, 0.225],
        [0.21, 0.48, 0.238],
        [0.24, 0.58, 0.198],
        [0.23, 0.83, 0.15],
      ],
      0.004,
    );
    mesh(t, stackScale, ink, [-0.12, 0, 0.152]);
    mesh(t, coverMark, ink, [0, height - 0.13, 0.191]);
    // Narrow stamped vents in the rear cover.
    for (let i = 0; i < 5; i++) box(t, [0.25, 0.013, 0.006], [0, height - 0.32 - i * 0.046, -0.299], m.frame, 0.003);
    return t;
  }
  function hub(g, [x, y, z], r = 0.105) {
    cylinder(g, r, 0.105, [x, y, z], m.frame, across, r, 32);
    for (const s of [-1, 1]) {
      cylinder(g, r * 0.7, 0.018, [x + s * 0.058, y, z], m.frameLight, across);
      bolt(g, [x + s * 0.073, y, z], 'x', r * 0.28);
    }
  }
  function axlePad(g, x, y, z, length, radius, warm = false) {
    const mat = warm ? m.upholsteryWarm : m.upholstery;
    tube(g, [x - length / 2 - 0.023, y, z], [x + length / 2 + 0.023, y, z], radius * 0.46, m.chrome);
    // The revolved profile rolls the upholstery into the end cap.
    const p = [
      [-0.5, 0.71],
      [-0.49, 0.89],
      [-0.45, 0.98],
      [-0.37, 1],
      [0.37, 1],
      [0.45, 0.98],
      [0.49, 0.89],
      [0.5, 0.71],
    ];
    const shape = new THREE.LatheGeometry(
      p.map(([u, v]) => new THREE.Vector2(v * radius, u * length)),
      28,
    );
    mesh(g, shape, mat, [x, y, z], across);
    for (const s of [-1, 1]) cylinder(g, radius * 0.73, 0.012, [x + s * length * 0.5, y, z], m.seam, across);
  }
  function saddle(g, { z = 0.22, seat = 0.7, back = true, warm = false, recline = 0.18 } = {}) {
    frame(g, [0, 0.17, z - 0.22], [0, seat - 0.19, z], 0.14, 0.14);
    frame(g, [0, seat - 0.28, z], [0, seat - 0.09, z], 0.09, 0.09, m.chrome);
    box(g, [0.43, 0.045, 0.48], [0, seat - 0.08, z], m.frame, 0.02);
    pad(g, [0.58, 0.13, 0.6], [0, seat, z], [-0.045, 0, 0], warm);
    cylinder(g, 0.039, 0.092, [0.096, seat - 0.19, z], m.brass, across);
    if (back) {
      spar(
        g,
        [
          [0, 0.22, z - 0.29],
          [0, 0.53, z - 0.34],
          [0, 1.1, z - 0.43],
          [0, seat + 0.64, z - 0.49],
        ],
        0.108,
        0.135,
      );
      pad(g, [0.54, 0.79, 0.155], [0, seat + 0.43, z - 0.37], [-recline, 0, 0], warm);
    }
  }
  function base(g, back = -0.62, end = 0.84, half = 0.48) {
    for (const s of [-1, 1]) {
      foot(g, s * half, back);
      foot(g, s * half, end);
      spar(
        g,
        [
          [s * half, 0.145, back],
          [s * half, 0.16, back + 0.23],
          [s * half * 0.91, 0.17, end - 0.24],
          [s * half, 0.14, end],
        ],
        0.108,
        0.135,
        m.frame,
      );
    }
    frame(g, [-half, 0.17, back], [half, 0.17, back], 0.12, 0.11);
    frame(g, [-half, 0.17, 0.05], [half, 0.17, 0.05], 0.1, 0.11);
  }
  function footplate(g, x, y, z, w, h, angle) {
    const plate = group(g, x, y, z);
    plate.rotation.x = angle;
    box(plate, [w, h, 0.055], [0, 0, 0], m.frameLight, 0.023);
    box(plate, [w - 0.032, h - 0.032, 0.024], [0, 0, 0.034], m.rubber, 0.012);
    for (let i = -2; i <= 2; i++) box(plate, [w * 0.8, 0.012, 0.014], [0, i * h * 0.14, 0.05], m.plate, 0.003);
  }

  station('pull', [-4.5, 0, -5.6], (g) => {
    base(g, -0.7, 0.75);
    tower(g, 0, -0.72, 2.03);
    saddle(g, { seat: 0.66, back: false });
    for (const s of [-1, 1]) {
      spar(
        g,
        [
          [s * 0.43, 0.16, -0.65],
          [s * 0.44, 1.65, -0.72],
          [s * 0.39, 2.13, -0.67],
          [s * 0.27, 2.3, -0.34],
          [s * 0.12, 2.35, 0.37],
        ],
        0.105,
        0.14,
      );
      axlePad(g, s * 0.22, 0.88, 0.32, 0.37, 0.09);
    }
    frame(g, [-0.46, 0.88, 0.32], [0.46, 0.88, 0.32], 0.044, 0.045, m.chrome);
    frame(g, [0, 0.24, 0.31], [0, 0.88, 0.32], 0.064, 0.07);
    frame(g, [-0.13, 2.35, 0.37], [0.13, 2.35, 0.37], 0.09);
    pulley(g, [0, 2.34, 0.35]);
    pulley(g, [0, 2.23, -0.57]);
    cable(g, [
      [0, 1.87, -0.64],
      [0, 2.29, -0.59],
      [0, 2.4, 0.29],
      [0, 2.35, 0.46],
      [0, 1.99, 0.46],
    ]);
    spar(
      g,
      [
        [-0.78, 1.85, 0.49],
        [-0.49, 1.96, 0.46],
        [0, 1.97, 0.46],
        [0.49, 1.96, 0.46],
        [0.78, 1.85, 0.49],
      ],
      0.039,
      0.039,
      m.chrome,
    );
    for (const s of [-1, 1]) handle(g, [s * 0.48, 1.96, 0.46], [s * 0.8, 1.84, 0.49]);
  });

  station(
    'fly',
    [-0.8, 0, -5.6],
    (g) => {
      // Two independent adjustable carriages, a bridging arch and freely hanging D-grips.
      for (const s of [-1, 1]) {
        const x = s * 0.93;
        tower(g, x, -0.51, 2.13, s * -0.23);
        foot(g, x, 0.53);
        spar(
          g,
          [
            [x, 0.16, -0.55],
            [x, 0.14, 0.5],
            [x, 0.28, 0.56],
            [x, 1.91, 0.3],
            [x, 2.15, 0.16],
            [x, 2.2, -0.45],
          ],
          0.11,
          0.12,
        );
        tube(g, [x, 0.32, 0.535], [x, 2.06, 0.285], 0.023, m.chrome);
        const carriage = group(g, x, 1.53, 0.383);
        box(carriage, [0.15, 0.19, 0.11], [0, 0, 0], m.frameLight, 0.026);
        cylinder(carriage, 0.033, 0.055, [s * 0.085, 0.025, 0], m.brass, across);
        pulley(carriage, [-s * 0.048, -0.008, 0.067]);
        for (let i = 0; i < 11; i++)
          cylinder(g, 0.009, 0.012, [x, 0.52 + i * 0.12, 0.533 - i * 0.017], m.frame, front, 0.009, 8);
        const tip = [x - s * 0.12, 1.35, 0.55];
        cable(g, [[x, 1.91, -0.41], [x, 2.14, -0.32], [x, 2.16, 0.2], [x, 1.54, 0.46], tip], 0.008);
        const grip = group(g, ...tip);
        grip.rotation.y = -s * 0.3;
        for (const sign of [-1, 1])
          spar(
            grip,
            [
              [0, 0, 0],
              [sign * 0.055, -0.052, 0.008],
              [sign * 0.113, -0.13, 0.012],
              [sign * 0.11, -0.165, 0.018],
            ],
            0.016,
            0.022,
            m.frame,
          );
        handle(grip, [-0.12, -0.164, 0.018], [0.12, -0.164, 0.018]);
      }
      spar(
        g,
        [
          [-0.96, 2.2, -0.44],
          [-0.72, 2.3, -0.46],
          [-0.32, 2.32, -0.48],
          [0.32, 2.32, -0.48],
          [0.72, 2.3, -0.46],
          [0.96, 2.2, -0.44],
        ],
        0.11,
        0.15,
      );
      frame(g, [-0.93, 0.17, -0.49], [0.93, 0.17, -0.49], 0.115);
      base(g, -0.36, 0.65, 0.32);
      saddle(g, { seat: 0.49, z: 0.2, warm: true });
    },
    0,
    [2.7, 2.25],
  );

  function press(g, overhead) {
    base(g, -0.68, 0.79);
    tower(g, 0, -0.77, 1.62);
    saddle(g, { seat: 0.68, warm: true, recline: overhead ? 0.21 : 0.13 });
    for (const s of [-1, 1]) {
      const x = s * 0.46,
        pivot = [x, overhead ? 1.34 : 1.64, -0.42];
      spar(g, [[s * 0.47, 0.17, 0.54], [s * 0.46, 0.25, -0.22], [x, 0.72, -0.55], pivot], 0.1, 0.15);
      hub(g, pivot);
      const tip = overhead ? [s * 0.64, 1.59, 0.16] : [s * 0.58, 1.13, 0.42];
      const path = overhead
        ? [pivot, [s * 0.57, 1.42, -0.48], [s * 0.72, 1.58, -0.27], tip]
        : [pivot, [s * 0.56, 1.64, -0.29], [s * 0.64, 1.43, 0.16], tip];
      spar(g, path, 0.094, 0.115, m.shell);
      handle(g, tip, [s * 0.3, tip[1] + 0.025, tip[2] + 0.095]);
      const cam = [s * 0.43, overhead ? 1.19 : 1.42, -0.57];
      frame(g, pivot, cam, 0.068);
      tube(g, cam, [s * 0.28, 0.38, -0.58], 0.021, m.chrome);
    }
  }
  station('shoulder', [2.9, 0, -5.6], (g) => press(g, true));
  station('chest', [6.6, 0, -5.6], (g) => press(g, false));

  station(
    'row',
    [-4.5, 0, -0.2],
    (g) => {
      base(g, -0.77, 0.92, 0.48);
      tower(g, -0.73, -0.37, 1.55, 0.26);
      saddle(g, { seat: 0.59, z: 0.5, back: false });
      spar(
        g,
        [
          [0, 0.17, -0.64],
          [0, 0.35, -0.53],
          [0, 0.83, -0.17],
          [0, 1.06, 0.04],
        ],
        0.093,
        0.125,
      );
      pad(g, [0.4, 0.45, 0.15], [0, 1.09, 0.065], [0.22, 0, 0], true);
      // Chest-supported diverging row. The arms swing independently about low forward pivots.
      for (const s of [-1, 1]) {
        const pivot = [s * 0.46, 0.42, -0.6];
        frame(g, [s * 0.47, 0.15, -0.6], pivot, 0.1);
        hub(g, pivot);
        spar(
          g,
          [pivot, [s * 0.5, 0.6, -0.58], [s * 0.56, 0.98, -0.3], [s * 0.55, 1.18, -0.02], [s * 0.49, 1.2, 0.16]],
          0.09,
          0.12,
          m.shell,
        );
        handle(g, [s * 0.49, 1.2, 0.16], [s * 0.47, 0.97, 0.22]);
        footplate(g, s * 0.225, 0.34, -0.17, 0.25, 0.38, -0.58);
        frame(g, [s * 0.43, 0.18, -0.3], [s * 0.22, 0.31, -0.17], 0.07);
      }
      tube(g, [-0.73, 0.19, -0.42], [-0.47, 0.19, -0.58], 0.056, m.frame);
      cable(g, [
        [-0.73, 0.98, -0.32],
        [-0.73, 1.39, -0.34],
        [-0.8, 1.41, -0.36],
        [-0.81, 0.32, -0.4],
        [-0.52, 0.27, -0.62],
        [-0.45, 0.42, -0.6],
      ]);
    },
    0,
    [2.25, 2.2],
  );

  station(
    'abs',
    [-0.8, 0, -0.2],
    (g) => {
      base(g, -0.59, 0.91);
      tower(g, -0.66, -0.43, 1.7, 0.22);
      saddle(g, { seat: 0.64, z: 0.19, recline: 0.2 });
      for (const s of [-1, 1]) {
        const pivot = [s * 0.43, 1.05, -0.18];
        spar(g, [[s * 0.47, 0.17, -0.46], [s * 0.47, 0.42, -0.4], pivot], 0.1, 0.115);
        hub(g, pivot);
        spar(g, [pivot, [s * 0.445, 1.35, -0.2], [s * 0.4, 1.61, -0.03], [s * 0.29, 1.64, 0.21]], 0.085, 0.099, m.shell);
        handle(g, [s * 0.39, 1.58, 0.1], [s * 0.42, 1.4, 0.32]);
        axlePad(g, s * 0.145, 1.6, 0.225, 0.275, 0.118, true);
        footplate(g, s * 0.19, 0.21, 0.75, 0.27, 0.33, -0.93);
        frame(g, [s * 0.47, 0.16, 0.72], [s * 0.19, 0.18, 0.75], 0.065);
      }
      tube(g, [-0.31, 1.6, 0.225], [0.31, 1.6, 0.225], 0.033, m.chrome);
      frame(g, [-0.66, 0.18, -0.44], [-0.45, 0.18, -0.45], 0.105);
      frame(g, [-0.43, 1.05, -0.18], [-0.48, 0.79, -0.31], 0.061);
      cable(g, [
        [-0.48, 0.79, -0.31],
        [-0.57, 0.41, -0.33],
        [-0.66, 0.31, -0.33],
        [-0.67, 1.48, -0.35],
      ]);
    },
    0,
    [2.16, 2.24],
  );

  // Both lower-body stations have a driven knee pivot. The dual machine adds a
  // lockable range disc, telescoping ankle lever and adjustable thigh restraint.
  function legStation(g, dual) {
    base(g, -0.66, 1.01, 0.46);
    const x = dual ? 0.77 : -0.74;
    tower(g, x, -0.48, dual ? 1.67 : 1.48, dual ? -0.19 : 0.19);
    frame(g, [x, 0.18, -0.48], [Math.sign(x) * 0.46, 0.18, -0.48], 0.11);
    saddle(g, { seat: 0.73, z: 0.08, warm: true, recline: 0.21 });
    for (const s of [-1, 1]) {
      spar(
        g,
        [
          [s * 0.46, 0.17, 0.08],
          [s * 0.43, 0.31, -0.08],
          [s * 0.4, 0.61, -0.09],
          [s * 0.39, 0.78, 0.04],
        ],
        0.062,
        0.076,
      );
      handle(g, [s * 0.39, 0.78, 0.04], [s * 0.39, 0.8, 0.36]);
    }
    const axis = dual ? 0.47 : -0.47;
    const pivot = [axis, 0.7, 0.415];
    spar(g, [[axis, 0.17, -0.3], [axis, 0.22, 0.18], [axis, 0.48, 0.38], pivot], 0.1, 0.132);
    const direction = Math.sign(axis);
    cylinder(g, dual ? 0.239 : 0.17, 0.07, pivot, m.shell, across, dual ? 0.239 : 0.17, 40);
    hub(g, [axis + direction * 0.051, 0.7, 0.415], 0.099);
    if (dual) {
      for (let i = 0; i < 9; i++) {
        const a = -1.03 + i * 0.28;
        cylinder(
          g,
          0.013,
          0.008,
          [axis + 0.039, 0.7 + Math.cos(a) * 0.182, 0.415 + Math.sin(a) * 0.182],
          m.rubber,
          across,
          0.013,
          10,
        );
      }
      cylinder(g, 0.033, 0.081, [axis + 0.071, 0.82, 0.55], m.brass, across);
    }
    spar(g, [pivot, [axis, 0.63, 0.53], [axis, 0.44, 0.66], [axis, 0.32, 0.76]], 0.074, 0.099, m.frameLight);
    tube(g, [axis, 0.38, 0.71], [axis, 0.275, 0.845], 0.025, m.chrome);
    const ankleZ = 0.85;
    tube(g, [-0.5, 0.275, ankleZ], [0.5, 0.275, ankleZ], 0.032, m.chrome);
    for (const s of [-1, 1]) axlePad(g, s * 0.19, 0.275, ankleZ, 0.36, 0.106, true);
    if (dual) {
      spar(
        g,
        [
          [-0.46, 0.16, 0.32],
          [-0.46, 0.39, 0.37],
          [-0.46, 0.8, 0.37],
          [-0.44, 0.94, 0.36],
        ],
        0.069,
        0.078,
      );
      tube(g, [-0.445, 0.94, 0.36], [0.4, 0.94, 0.36], 0.029, m.chrome);
      for (const s of [-1, 1]) axlePad(g, s * 0.18, 0.94, 0.36, 0.33, 0.085);
      cylinder(g, 0.038, 0.073, [-0.497, 0.8, 0.37], m.brass, across);
    }
    pulley(g, [x, 0.28, -0.25]);
    cable(
      g,
      [
        [x, 1.29, -0.35],
        [x, 0.29, -0.35],
        [x, 0.22, -0.23],
        [axis, 0.23, 0.2],
        [axis, 0.61, 0.51],
      ],
      0.007,
    );
  }
  station('legs', [2.9, 0, -0.2], (g) => legStation(g, false), 0, [2.24, 2.45]);
  station('leg-curl', [6.6, 0, -0.2], (g) => legStation(g, true), 0, [2.55, 2.55]);
}
