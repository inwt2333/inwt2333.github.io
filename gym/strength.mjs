import * as THREE from 'three';

// All dimensions in metres. +Z points down the machine towards the aisle.
export function buildStrengthStations(station, { mesh, box, tube, frame, cylinder, handle, pad, bolt }, m) {
  const across = [0, 0, Math.PI / 2], front = [Math.PI / 2, 0, 0];
  const sides = [-1, 1];
  function part(parent, x, y, z, pitch = 0, yaw = 0) {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    p.rotation.set(pitch, yaw, 0, 'YXZ');
    parent.add(p);
    return p;
  }

  // Formed oval steel: sample only the elbows. The long straight runs between
  // bends need just two rings, including on the smaller cable and trim profiles.
  function rail(g, points, w, d = w, finish = m.frame, bend = .115) {
    const path = points.map(p => new THREE.Vector3(...p));
    const rings = [path[0]];
    for (let i = 1; i < path.length - 1; i++) {
      const p = path[i], a = path[i - 1], b = path[i + 1];
      const r = Math.min(bend, a.distanceTo(p) * .48, b.distanceTo(p) * .48);
      const curve = new THREE.QuadraticBezierCurve3(
        p.clone().lerp(a, r / a.distanceTo(p)), p, p.clone().lerp(b, r / b.distanceTo(p)),
      );
      rings.push(...curve.getPoints(w > .05 ? 4 : 3));
    }
    rings.push(path.at(-1));
    const n = w < .024 ? 6 : 12;
    const positions = [], normals = [], uv = [], faces = [];
    const signed = v => Math.sign(v) * Math.pow(Math.abs(v), w < .024 ? 1 : .7);
    let axis = new THREE.Vector3(1, 0, 0);
    for (let i = 0; i < rings.length; i++) {
      const p = rings[i];
      const dir = rings[Math.min(rings.length - 1, i + 1)].clone().sub(rings[Math.max(i - 1, 0)]).normalize();
      if (Math.abs(axis.dot(dir)) > .99) axis.set(0, 1, 0);
      const other = dir.clone().cross(axis).normalize();
      axis = other.clone().cross(dir).normalize();
      for (let j = 0; j < n; j++) {
        const a = j * Math.PI * 2 / n, u = Math.cos(a), v = Math.sin(a);
        const pos = p.clone().addScaledVector(axis, signed(u) * w / 2).addScaledVector(other, signed(v) * d / 2);
        const normal = axis.clone().multiplyScalar(u / w).addScaledVector(other, v / d).normalize();
        positions.push(pos.x, pos.y, pos.z);
        normals.push(normal.x, normal.y, normal.z);
        uv.push(j / n, i / rings.length);
        const k = i * n + j, next = i * n + (j + 1) % n;
        if (i) faces.push(k - n, next - n, k, k, next - n, next);
      }
    }
    const last = (rings.length - 1) * n;
    for (let j = 1; j < n - 1; j++) faces.push(0, j + 1, j, last, last + j, last + j + 1);
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(faces);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return mesh(g, geometry, finish);
  }

  // The small printed parts share one local texture, including the load scales.
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#11181c';
  ctx.fillRect(0, 0, 1024, 512);
  const names = ['SEATED ROW', 'DUAL PULLEY', 'LAT PULLDOWN', 'CHEST PRESS',
    'SHOULDER PRESS', 'AB CRUNCH', 'LEG PRESS', 'LEG EXT / CURL'];
  for (let i = 0; i < names.length; i++) {
    const y = i * 64;
    ctx.fillStyle = '#e5a453';
    ctx.font = 'bold 32px monospace';
    ctx.fillText('0' + (i + 1), 15, y + 43);
    ctx.fillRect(73, y + 12, 3, 40);
    ctx.font = 'bold 28px sans-serif';
    ctx.fillStyle = '#f2f3f1';
    ctx.fillText(names[i], 94, y + 42);
    ctx.fillStyle = '#586669';
    for (let j = 0; j < 4; j++) ctx.fillRect(355 + j * 9, y + 20, 5, 24);
  }
  for (let i = 0; i < 14; i++) {
    const y = i * 36;
    ctx.fillStyle = '#263137';
    ctx.fillRect(414, y, 154, 35);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(String(5 * (i + 1)).padStart(2), 420, y + 26);
    ctx.fillStyle = '#a2afb5';
    ctx.font = '19px monospace';
    ctx.fillText('kg', 456, y + 25);
    ctx.fillText(String(11 * (i + 1)).padStart(3) + ' lb', 490, y + 25);
  }
  ctx.fillStyle = '#303b43';
  ctx.fillRect(600, 0, 420, 420);
  ctx.translate(810, 210);
  for (let j = 0; j < 40; j++) {
    ctx.fillStyle = j % 5 ? '#a5b0b3' : '#ffc162';
    ctx.fillRect(-2, -202, 4, j % 5 ? 15 : 25);
    if (!(j % 5)) {
      ctx.font = 'bold 23px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(j / 5 + 1), 0, -145);
    }
    ctx.rotate(Math.PI / 20);
  }
  const atlas = new THREE.CanvasTexture(canvas);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 4;
  const ink = new THREE.MeshStandardMaterial({ map: atlas, roughness: .55 });
  function label(geometry, x, y, w, h) {
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (x + uv.getX(i) * w) / 1024, 1 - (y + (1 - uv.getY(i)) * h) / 512);
    }
    return geometry;
  }

  function disc(g, xyz, r, depth, mat, n = 20) {
    return cylinder(g, r, depth, xyz, mat, across, r, n);
  }
  function stud(g, xyz, r = .015) {
    return cylinder(g, r, .005, xyz, m.rubber, front, r, 8);
  }
  function pin(g, [x, y, z], s = 1) {
    disc(g, [x, y, z], .018, .066, m.chrome, 12);
    disc(g, [x + s * .04, y, z], .035, .038, m.brass, 16);
    disc(g, [x + s * .062, y, z], .021, .008, m.plastic, 12);
  }
  function hub(g, [x, y, z], s, r = .082) {
    disc(g, [x, y, z], r, .105, m.shell);
    disc(g, [x + s * .053, y, z], r * .78, .018, m.chrome);
    disc(g, [x + s * .064, y, z], r * .55, .014, m.steel);
    bolt(g, [x + s * .073, y, z], 'x', r * .3);
  }
  function wheel(g, [x, y, z], r = .075) {
    disc(g, [x, y, z], r - .004, .028, m.steel);
    for (const s of sides) {
      disc(g, [x + s * .016, y, z], r + .004, .008, m.plastic);
      disc(g, [x + s * .024, y, z], r * .48, .016, m.frameLight, 12);
      bolt(g, [x + s * .038, y, z], 'x', .019);
    }
  }
  const wire = (g, points) => rail(g, points, .011, .011, m.cable, .115);
  function shoe(g, x, z) {
    box(g, [.168, .058, .215], [x, .029, z], m.rubber, .018);
    box(g, [.151, .044, .19], [x, .072, z], m.steel, .012);
    bolt(g, [x, .095, z + .067], 'y', .016);
  }

  // A folded back guard leaves the stack, guide rods and selector exposed.
  const guard = new THREE.Shape();
  guard.moveTo(-.285, -.09);
  guard.lineTo(-.293, .09);
  guard.quadraticCurveTo(-.293, .19, -.18, .195);
  guard.lineTo(.18, .195);
  guard.quadraticCurveTo(.293, .19, .293, .09);
  guard.lineTo(.285, -.09);
  guard.lineTo(.26, -.09);
  guard.lineTo(.267, .09);
  guard.quadraticCurveTo(.267, .167, .18, .17);
  guard.lineTo(-.18, .17);
  guard.quadraticCurveTo(-.267, .167, -.267, .09);
  guard.lineTo(-.26, -.09);
  guard.closePath();
  const skin = new THREE.ExtrudeGeometry(guard, { depth: 1, bevelEnabled: false, curveSegments: 5 });
  skin.rotateX(-Math.PI / 2);
  const labels = Array.from({ length: 14 }, (_, i) =>
    label(new THREE.PlaneGeometry(.112, .026), 414, (13 - i) * 36 + 1, 154, 34));
  function tower(g, model, x, z, h, through = false) {
    const t = part(g, x, 0, z);
    mesh(t, skin, m.shell, [0, .145, 0]).scale.y = h - .23;
    box(t, [.6, .135, .39], [0, .147, -.004], m.frame, .031);
    box(t, [.604, .14, .41], [0, h - .087, -.002], m.shell, .055);
    box(t, [.568, .036, .364], [0, h - .018, -.009], m.frameLight, .017);
    box(t, [.426, .089, .018], [0, h - .092, .202], m.plastic, .008);
    mesh(t, label(new THREE.PlaneGeometry(.391, .062), 0, model * 64, 400, 64), ink, [0, h - .092, .212]);
    box(t, [.39, h - .46, .023], [0, h / 2 + .012, -.197], m.frame, .011);
    for (let j = 0; j < 6; j++) {
      box(t, [.205, .011, .003], [0, h - .305 - j * .035, -.21], m.rubber, 0);
    }
    for (const s of sides) {
      shoe(t, s * .203, -.031);
      rail(t, [[s * .244, .132, .132], [s * .278, .34, .106],
        [s * .278, h - .29, .106], [s * .228, h - .079, .147]], .065, .131, m.frameLight, .15);
      tube(t, [s * .13, .18, 0], [s * .13, h - .12, 0], .0145, m.chrome, 12);
      cylinder(t, .028, .044, [s * .13, .814, 0], m.steel, null, .024, 12);
      bolt(t, [s * .245, .173, .199], 'z', .016);
    }
    for (let i = 0; i < labels.length; i++) {
      const y = .233 + i * .042;
      box(t, [.442, .039, .21], [0, y, 0], m.plate, .006);
      stud(t, [.019, y, .106], .011);
      mesh(t, labels[i], ink, [-.109, y, .106]);
    }
    cylinder(t, .025, .072, [0, .825, 0], m.chrome, null, .021, 12);
    cylinder(t, .013, .076, [.019, .485, .134], m.chrome, front, .013, 12);
    cylinder(t, .031, .049, [.019, .485, .178], m.brass, front, .028, 16);
    wire(t, [[.019, .485, .159], [.083, .405, .174], [.181, .398, .165],
      [.202, .504, .149], [.196, .775, .104]]);
    if (through) return;
    wheel(t, [0, h - .103, .075]);
    wire(t, [[0, .838, 0], [0, h - .028, 0], [0, h - .028, .15], [0, h - .206, .15]]);
  }

  function base(g, rear, end, width = .365) {
    for (const z of [rear, end]) {
      for (const s of sides) shoe(g, s * width, z);
      frame(g, [-width - .034, .12, z], [width + .034, .12, z], .093, .127);
    }
    frame(g, [0, .12, rear], [0, .12, end], .139, .115);
  }
  function seat(g, y, z, back = 0, warm = false) {
    frame(g, [0, .125, z - .136], [0, y - .168, z], .125, .125);
    frame(g, [0, y - .249, z], [0, y - .046, z], .08, .08, m.chrome);
    box(g, [.145, .09, .152], [0, y - .2, z], m.shell, .017);
    pin(g, [.099, y - .2, z]);
    box(g, [.341, .041, .375], [0, y - .062, z], m.steel, .019);
    pad(g, [.458, .098, .47], [0, y, z], [-.057, 0, 0], warm);
    if (back) {
      const spine = part(g, 0, y, z - .236, -back);
      frame(g, [0, y - .103, z], [0, y - .103, z - .333], .091, .074);
      frame(spine, [0, -.128, -.11], [0, .687, -.11], .102, .086, m.frameLight);
      box(spine, [.265, .594, .045], [0, .378, -.067], m.shell, .02);
      pad(spine, [.407, .69, .119], [0, .391, 0], [0, 0, 0], warm);
    }
  }
  function roller(g, x, y, z, length, r, warm = false) {
    const profile = [[-.5, .74], [-.48, .95], [-.4, 1], [.4, 1], [.48, .95], [.5, .74]];
    const shape = new THREE.LatheGeometry(profile.map(([u, v]) => new THREE.Vector2(r * v, length * u)), 20);
    mesh(g, shape, warm ? m.upholsteryWarm : m.upholstery, [x, y, z], across);
    for (const s of sides) {
      disc(g, [x + s * length / 2, y, z], .775 * r, .008, m.seam, 16);
      disc(g, [x + s * (length / 2 + .006), y, z], .44 * r, .008, m.plastic, 12);
    }
  }
  function tread(g, x, y, z, w, h, angle, yaw = 0) {
    const t = part(g, x, y, z, angle, yaw);
    box(t, [w, h, .043], [0, 0, 0], m.frameLight, .02);
    box(t, [w - .025, h - .029, .023], [0, 0, .026], m.rubber, .011);
    for (let i = -4; i <= 4; i++) {
      box(t, [w * .76, .011, .009], [0, i * h / 11, .04], m.plate, 0);
    }
    for (const s of sides) for (const k of sides) bolt(t, [s * w * .35, k * h * .429, .028], 'z', .009);
  }
  function stop(g, y, z, hanging = true) {
    const t = part(g, 0, y, z, hanging ? 0 : -Math.PI / 2);
    cylinder(t, .03, .045, [0, .021, 0], m.rubber, null, .05, 16);
    cylinder(t, .016, .054, [0, -.017, 0], m.chrome, null, .017, 12);
    mesh(t, new THREE.TorusGeometry(.026, .0065, 6, 14), m.chrome, [0, -.063, 0]);
    mesh(t, new THREE.TorusGeometry(.026, .0065, 6, 14), m.chrome, [0, -.103, 0], [0, Math.PI / 2, 0]);
  }

  station('row', [-4.5, 0, -.2], g => {
    tower(g, 0, 0, -.914, 1.78);
    base(g, -.884, .975, .347);
    // Two side gussets support the exit sheave between the independent footrests.
    const outlet = [0, .786, -.689];
    wheel(g, outlet);
    wire(g, [[0, 1.574, -.764], [0, .711, -.764], [0, .711, -.393]]);
    stop(g, .711, -.393, false);
    for (const s of sides) {
      rail(g, [[s * .046, .124, -.492], [s * .046, .342, -.618],
        [s * .046, .775, -.683], [s * .046, .811, -.729]], .038, .117, m.frameLight);
      bolt(g, [s * .071, .786, -.689], 'x', .023);
      // A fork catches the bar and end stop between pulls.
      rail(g, [[s * .048, .57, -.66], [s * .048, .62, -.495],
        [s * .077, .649, -.275], [s * .077, .693, -.226]], .035, .049, m.steel, .041);
      disc(g, [s * .077, .68, -.226], .02, .047, m.rubber, 14);
      bolt(g, [s * .073, .574, -.66], 'x', .014);
      const x = s * .223;
      rail(g, [[s * .332, .12, -.885], [s * .345, .114, -.518], [s * .268, .188, -.146],
        [s * .154, .325, .133], [s * .154, .325, .85], [s * .269, .125, .965]], .086, .104);
      frame(g, [s * .338, .14, -.622], [x, .43, -.512], .072, .083, m.frameLight);
      frame(g, [s * .278, .17, -.227], [x, .383, -.483], .069, .081);
      hub(g, [s * .294, .401, -.502], s, .053);
      tread(g, x, .416, -.455, .256, .43, -.69, -s * .08);
      tube(g, [s * .155, .381, .079], [s * .155, .381, .86], .021, m.chrome);
      for (const z of [.097, .844]) {
        box(g, [.084, .081, .056], [s * .155, .36, z], m.shell, .011);
        bolt(g, [s * .203, .361, z], 'x', .013);
      }
      for (const z of [.262, .702]) {
        box(g, [.079, .068, .11], [s * .155, .387, z], m.steel, .014);
        bolt(g, [s * .199, .388, z], 'x', .015);
      }
      // A closed triangular swivel bar with parallel knurled grips.
      rail(g, [[0, .711, -.27], [s * .132, .711, -.202], [s * .132, .711, -.025],
        [s * .089, .711, -.009], [0, .711, -.009]], .026, .026, m.chrome, .027);
      handle(g, [s * .132, .711, -.213], [s * .132, .711, -.036]);
    }
    box(g, [.385, .033, .68], [0, .426, .469], m.frame, .016);
    pad(g, [.455, .108, .816], [0, .491, .482], [0, 0, 0], true);
    pin(g, [.221, .392, .535]);
    box(g, [.39, .083, .078], [0, .377, .535], m.shell, .015);
  }, 0, [1.16, 2.36]);

  // Adjustable crossover. Both cable exits hang clear of the slide columns.
  station('fly', [-.8, 0, -5.6], g => {
    for (const s of sides) {
      const t = part(g, s * .887, 0, -.377, 0, -s * .24);
      tower(t, 1, 0, 0, 2.115, true);
      shoe(t, 0, 1.031);
      rail(t, [[0, .137, -.05], [0, .118, .964], [0, .118, 1.087]], .141, .11);
      rail(t, [[0, .134, .187], [0, .208, .603], [0, 2.099, .603], [0, 2.139, -.067]], .085, .126, m.frameLight);
      for (const y of [.235, 2.03]) frame(t, [0, y, .59], [0, y, .769], .095, .092);
      frame(t, [0, .22, .72], [0, 2.04, .72], .068, .072, m.chrome);
      for (let j = 0; j < 21; j++) stud(t, [0, .34 + j * .079, .756], .011);
      wheel(t, [0, 2.13, .075]);
      wheel(t, [0, 2.13, .732]);
      for (const k of sides) {
        frame(t, [k * .038, 2.126, .554], [k * .038, 2.13, .752], .02, .088, m.shell);
        bolt(t, [k * .054, 2.13, .732], 'x', .016);
      }
      const y = 1.722;
      box(t, [.137, .173, .143], [0, y, .724], m.shell, .024);
      pin(t, [s * .093, y, .714], s);
      for (const k of sides) {
        frame(t, [k * .04, y, .739], [k * .04, y, .92], .019, .099, m.frameLight);
        bolt(t, [k * .057, y, .882], 'x', .018);
      }
      wheel(t, [0, y, .882]);
      wire(t, [[0, .84, 0], [0, 2.205, 0], [0, 2.205, .807], [0, y + .075, .807],
        [0, y + .075, .957], [0, 1.575, .957]]);
      stop(t, 1.575, .957);
      const grip = part(t, 0, 1.448, .957, 0, -s * .23);
      for (const k of sides) {
        rail(grip, [[0, 0, 0], [k * .073, -.06, .009], [k * .107, -.146, .02],
          [k * .107, -.19, .02]], .017, .032, m.rubber, .036);
        bolt(grip, [k * .105, -.189, .02], 'x', .017);
      }
      handle(grip, [-.111, -.19, .02], [.112, -.19, .02]);
    }
    frame(g, [-.914, .135, -.392], [.914, .135, -.392], .111, .121);
    rail(g, [[-.93, 2.053, -.435], [-.74, 2.257, -.435], [.74, 2.257, -.435],
      [.93, 2.053, -.435]], .108, .139, m.frameLight);
    for (const s of sides) {
      rail(g, [[s * .668, 2.238, -.423], [s * .622, 2.211, -.136],
        [s * .344, 2.272, -.136], [s * .252, 2.272, -.417]], .043);
      handle(g, [s * .34, 2.272, -.136], [s * .625, 2.21, -.136]);
      handle(g, [s * .252, 2.272, -.408], [s * .335, 2.272, -.159]);
    }
  }, 0, [2.56, 1.78]);

  station('pull', [-4.5, 0, -5.6], g => {
    tower(g, 2, 0, -.623, 1.984, true);
    base(g, -.62, .582, .368);
    seat(g, .521, .099);
    for (const s of sides) {
      rail(g, [[s * .358, .124, -.625], [s * .349, 1.734, -.64],
        [s * .282, 2.101, -.628], [s * .065, 2.211, -.398], [s * .065, 2.211, .406]],
        .094, .131, m.frameLight, .246);
      frame(g, [s * .34, .405, -.621], [s * .34, .12, -.261], .077);
      roller(g, s * .18, .767, .345, .267, .083, true);
      handle(g, [s * .384, 1.866, .434], [s * .693, 1.743, .434]);
    }
    frame(g, [0, .148, .439], [0, .604, .38], .091);
    frame(g, [0, .505, .385], [0, .766, .345], .058, .065, m.chrome);
    pin(g, [.07, .561, .38]);
    disc(g, [0, .767, .345], .027, .674, m.chrome);
    frame(g, [-.274, 2.174, -.547], [.274, 2.174, -.547], .101);
    wheel(g, [0, 2.2, -.548]);
    wheel(g, [0, 2.2, .359]);
    wire(g, [[0, .851, -.623], [0, 2.275, -.623], [0, 2.275, .434], [0, 2.013, .434]]);
    stop(g, 2.013, .434);
    rail(g, [[-.701, 1.74, .434], [-.365, 1.88, .434], [.365, 1.88, .434],
      [.701, 1.74, .434]], .033, .033, m.chrome, .062);
  }, 0, [1.55, 1.78]);

  // The side-mounted machines transfer load to a single cam on a through axle.
  // The first sheave turns down the front of the stack, the second turns inwards.
  function sideStack(g, model, pivotY, pivotZ, rear, end, radius = .133) {
    const x = -.823, z = rear + .031, y = .244;
    tower(g, model, x, z, 1.673);
    base(g, rear, end, .38);
    frame(g, [x, .123, rear], [-.34, .123, rear], .096, .108);
    frame(g, [x, .13, rear], [x, .13, z + .244], .076, .102);
    frame(g, [x, .13, z + .224], [-.38, .13, z + .224], .094);
    frame(g, [-.38, .126, rear], [-.38, .126, z + .23], .097);
    const pivotX = model === 7 ? .431 : -.472;
    const corner = part(g, x + .075, y + .075, z + .15, 0, Math.PI / 2);
    wheel(corner, [0, 0, 0]);
    frame(g, [x + .075, .135, z + .15], [x + .075, y + .075, z + .15], .061);
    const turn = part(g, pivotX - .075, y, z + .225);
    turn.rotation.z = Math.PI / 2;
    wheel(turn, [0, 0, 0]);
    frame(g, [pivotX - .075, .127, z + .225], [pivotX - .075, y, z + .225], .051);
    const exit = pivotZ + radius;
    frame(g, [pivotX, .121, rear], [pivotX, .121, exit - .075], .074, .094);
    frame(g, [pivotX, .13, exit - .075], [pivotX, y + .075, exit - .075], .067);
    wheel(g, [pivotX, y + .075, exit - .075]);
    wire(g, [[x, 1.467, z + .15], [x, y, z + .15], [pivotX, y, z + .15],
      [pivotX, y, exit], [pivotX, pivotY, exit]]);
    disc(g, [pivotX, pivotY, pivotZ], radius, .047, m.steel, 32);
    disc(g, [pivotX - .026, pivotY, pivotZ], radius * .76, .014, m.frame, 24);
    if (model !== 7) disc(g, [-.046, pivotY, pivotZ], .037, .929, m.chrome);
    bolt(g, [pivotX - .04, pivotY, pivotZ], 'x', .03);
  }

  function press(parent, overhead) {
    const g = part(parent, .175, 0, 0);
    const y = overhead ? 1.146 : 1.719, z = overhead ? -.449 : -.244;
    sideStack(g, overhead ? 4 : 3, y, z, -.701, .535);
    seat(g, .532, .087, overhead ? .303 : .154, !overhead);
    for (const s of sides) {
      const pivot = [s * .368, y, z];
      rail(g, [[s * .38, .126, .533], [s * .38, .126, -.43],
        [s * .368, .305, -.615], pivot], .093, .117, m.frameLight, .242);
      frame(g, [s * .368, .13, -.694], [s * .368, .456, -.565], .087);
      hub(g, pivot, s);
      const x = s * (overhead ? .563 : .502);
      const tip = [x, overhead ? 1.358 : 1.067, .282];
      const path = overhead
        ? [pivot, [s * .567, y, z], [s * .629, 1.289, -.269], tip]
        : [pivot, [x, 1.707, -.133], [s * .544, 1.578, .138], tip];
      rail(g, path, .085, .112, m.shell, .149);
      hub(g, tip, s, .056);
      handle(g, tip, [s * .201, tip[1] + (overhead ? .05 : .018), .307]);
      if (overhead) {
        handle(g, [s * .295, 1.398, .299], [s * .295, 1.379, .485]);
      } else {
        handle(g, [s * .214, 1.086, .299], [s * .214, 1.276, .29]);
        frame(g, [s * .38, .126, .528], [s * .18, .21, .536], .059);
      }
    }
    if (!overhead) {
      tube(g, [-.22, .206, .53], [.22, .206, .53], .033, m.rubber);
    }
  }
  station('shoulder', [2.9, 0, -5.6], g => press(g, true), 0, [1.99, 1.91]);
  station('chest', [6.6, 0, -5.6], g => press(g, false), 0, [1.99, 1.91]);

  station('abs', [-.8, 0, -.2], parent => {
    const g = part(parent, .213, 0, 0);
    sideStack(g, 5, .922, -.169, -.596, .669);
    seat(g, .569, .194, .17);
    for (const s of sides) {
      const x = s * .364;
      const pivot = [x, .922, -.169];
      rail(g, [[s * .38, .114, -.593], [x, .224, -.352], pivot], .088, .104, m.frameLight);
      hub(g, pivot, s);
      rail(g, [pivot, [x, 1.331, -.215], [x, 1.526, -.062], [s * .291, 1.516, .221],
        [s * .291, 1.416, .285]], .071, .089, m.shell);
      handle(g, [s * .292, 1.423, .287], [s * .305, 1.219, .418]);
      roller(g, s * .15, 1.416, .285, .251, .102, true);
      roller(g, s * .159, .321, .606, .247, .072);
      frame(g, [s * .37, .117, .67], [s * .19, .181, .716], .066);
      tread(g, s * .171, .177, .726, .226, .259, -1.16);
    }
    disc(g, [0, 1.416, .285], .026, .604, m.chrome);
    frame(g, [0, .12, .468], [0, .321, .606], .061);
    disc(g, [0, .321, .606], .024, .592, m.chrome);
  }, 0, [1.92, 1.93]);

  function grips(g, y, z) {
    for (const s of sides) {
      const x = s * .296;
      rail(g, [[s * .124, y - .151, z], [x, y - .151, z],
        [x, y, z], [x, y + .019, z + .118]], .045, .045, m.frameLight, .072);
      handle(g, [x, y, z + .043], [x, y + .047, z + .279]);
    }
  }

  station('legs', [2.9, 0, -.2], parent => {
    const g = part(parent, .215, 0, 0);
    tower(g, 6, -.801, -.576, 1.616);
    base(g, -.911, .886);
    frame(g, [-.8, .133, -.572], [0, .133, -.572], .098);
    frame(g, [-.801, .13, -.58], [-.801, .13, -.281], .088);
    // A pair of linear guides carries the entire seat above the fixed footboard.
    for (const s of sides) {
      const x = s * .215;
      frame(g, [x, .13, -.906], [x, .13, .885], .097, .098);
      tube(g, [x, .279, -.863], [x, .279, .672], .029, m.chrome);
      for (const z of [-.818, .632]) {
        box(g, [.118, .184, .102], [x, .214, z], m.shell, .017);
        bolt(g, [x + s * .064, .261, z], 'x', .013);
      }
      for (const z of [-.441, -.057]) {
        box(g, [.119, .089, .151], [x, .285, z], m.steel, .016);
        bolt(g, [x + s * .064, .285, z], 'x', .017);
      }
      rail(g, [[x, .118, .382], [x, .132, .83], [x, .327, .971],
        [x, .803, .946]], .087, .12, m.frameLight);
      frame(g, [x, .196, .564], [x, .684, .919], .079);
    }
    box(g, [.51, .074, .529], [0, .344, -.246], m.frame, .021);
    const carriage = part(g, 0, .206, 0);
    seat(carriage, .305, -.237, .462, true);
    grips(g, .538, -.394);
    tread(g, 0, .585, .887, .722, .58, -.097, Math.PI);
    const drive = part(g, -.726, .337, -.426, 0, Math.PI / 2);
    wheel(drive, [0, 0, 0]);
    frame(g, [-.726, .13, -.427], [-.726, .337, -.427], .073);
    const elbow = part(g, -.39, .262, -.351);
    elbow.rotation.z = Math.PI / 2;
    wheel(elbow, [0, 0, 0]);
    frame(g, [-.39, .135, -.571], [-.39, .262, -.351], .069);
    frame(g, [-.315, .131, -.539], [-.315, .131, .649], .071);
    frame(g, [-.315, .128, .649], [-.24, .262, .649], .072);
    const returnWheel = part(g, -.24, .262, .649);
    returnWheel.rotation.z = Math.PI / 2;
    wheel(returnWheel, [0, 0, 0]);
    wire(g, [[-.801, 1.41, -.426], [-.801, .262, -.426], [-.315, .262, -.426],
      [-.315, .262, .724], [-.165, .262, .724], [-.165, .262, -.043]]);
    box(g, [.058, .12, .066], [-.165, .28, -.044], m.shell, .013);
  }, 0, [1.91, 2.19]);

  station('leg-curl', [6.6, 0, -.2], parent => {
    const g = part(parent, .194, 0, 0);
    sideStack(g, 7, .689, .268, -.594, .658, .165);
    seat(g, .612, -.024, .278, true);
    grips(g, .637, -.145);
    const knee = part(g, .449, .689, .268);
    rail(g, [[.381, .124, .16], [.38, .203, .287], [.38, .689, .268]], .092, .115, m.frameLight);
    frame(g, [.38, .12, .646], [.38, .489, .283], .076);
    // A perforated stainless indexing plate, with a second calibrated dial.
    const plate = new THREE.Shape();
    for (let j = 0; j < 56; j++) {
      const a = j * Math.PI / 28;
      if (j === 0) plate.moveTo(.229, 0);
      else plate.lineTo(.229 * Math.cos(a), .229 * Math.sin(a));
    }
    plate.closePath();
    for (let j = 0; j < 18; j++) {
      const a = j * Math.PI / 9, bore = new THREE.Path();
      bore.absarc(Math.cos(a) * .196, Math.sin(a) * .196, .013, 0, Math.PI * 2, true);
      plate.holes.push(bore);
    }
    const dial = new THREE.ExtrudeGeometry(plate, { depth: .021, curveSegments: 5, bevelEnabled: false });
    mesh(knee, dial, m.frameLight, [0, 0, 0], [0, Math.PI / 2, 0]);
    mesh(knee, new THREE.TorusGeometry(.221, .004, 6, 56), m.chrome, [.021, 0, 0], [0, Math.PI / 2, 0]);
    disc(knee, [.029, 0, 0], .166, .021, m.shell, 32);
    mesh(knee, label(new THREE.CircleGeometry(.156, 40), 600, 0, 420, 420), ink, [.04, 0, 0], [0, Math.PI / 2, 0]);
    hub(knee, [.066, 0, 0], 1, .089);
    frame(knee, [.075, 0, 0], [.075, .14, .115], .042, .047, m.shell);
    pin(knee, [.111, .149, .126]);
    rail(knee, [[.075, 0, 0], [.075, -.125, .127], [.075, -.279, .268]], .078, .094, m.shell);
    frame(knee, [.075, -.222, .217], [.075, -.407, .394], .051, .058, m.chrome);
    pin(knee, [.141, -.241, .229]);
    disc(g, [.079, .282, .662], .032, .919, m.chrome);
    hub(g, [.524, .282, .662], 1, .058);
    rail(g, [[-.379, .123, .657], [-.374, .231, .214], [-.374, .68, .2]], .08, .082, m.frameLight);
    frame(g, [-.374, .587, .2], [-.374, .879, .2], .046, .047, m.chrome);
    pin(g, [-.435, .653, .2], -1);
    disc(g, [-.016, .879, .2], .027, .742, m.chrome);
    for (const s of sides) {
      roller(g, s * .17, .282, .662, .314, .101);
      roller(g, s * .165, .879, .2, .296, .078);
    }
  }, 0, [1.98, 1.77]);
}
