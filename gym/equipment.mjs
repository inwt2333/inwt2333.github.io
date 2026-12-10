import * as THREE from 'three';
import { buildStrengthStations } from './strength.mjs?v=pavilion-1';
import { RoundedBoxGeometry } from '../assets/vendor/three/addons/geometries/RoundedBoxGeometry.js';
import { publishedEntries } from './data.mjs?v=journal-nov18';

export function createEquipment(scene, m) {
  const geometry = new Map();
  const get = (id, create) => { if (!geometry.has(id)) geometry.set(id, create()); return geometry.get(id); };
  function mesh(parent, shape, material, xyz = [0, 0, 0], rotation) {
    const object = new THREE.Mesh(shape, material);
    object.position.set(...xyz);
    if (rotation) object.rotation.set(...rotation);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }
  function box(parent, size, xyz, material = m.frame, radius = .025, rotation) {
    const r = Math.min(radius, ...size.map(v => v * .45));
    const worldUV = [m.wall, m.concrete, m.timber, m.floorRubber].includes(material);
    const uvScale = material === m.timber ? .56 : .5;
    const shape = get(`b${size}:${r}:${worldUV}:${uvScale}`, () => {
      const result = r ? new RoundedBoxGeometry(...size, r >= .032 ? 2 : 1, r) : new THREE.BoxGeometry(...size);
      if (worldUV) {
        const p = result.attributes.position, n = result.attributes.normal, uv = result.attributes.uv;
        const scale = uvScale;
        for (let i = 0; i < p.count; i++) {
          const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i));
          if (x > y && x > z) uv.setXY(i, p.getZ(i) * scale, p.getY(i) * scale);
          else if (y > z) uv.setXY(i, p.getX(i) * scale, p.getZ(i) * scale);
          else uv.setXY(i, p.getX(i) * scale, p.getY(i) * scale);
        }
      }
      return result;
    });
    return mesh(parent, shape, material, xyz, rotation);
  }
  function cylinder(parent, radius, height, xyz, material = m.frame, rotation, top = radius, sides = 24) {
    return mesh(parent, get(`c${radius}:${height}:${top}:${sides}`, () => new THREE.CylinderGeometry(top, radius, height, sides)), material, xyz, rotation);
  }
  function tube(parent, start, end, radius = .035, material = m.frame, sides = 16) {
    const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
    const object = cylinder(parent, radius, a.distanceTo(b), a.clone().add(b).multiplyScalar(.5).toArray(), material, null, radius, sides);
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
    return object;
  }
  function frame(parent, start, end, width = .1, depth = width, material = m.frame) {
    const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
    const object = box(parent, [width, a.distanceTo(b), depth], a.clone().add(b).multiplyScalar(.5).toArray(), material, .02);
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
    return object;
  }
  function cable(parent, points, radius = .009) {
    // A loaded cable spans straight between pulleys and bends only at a guide.
    const route = new THREE.CurvePath();
    const nodes = points.map(p => new THREE.Vector3(...p));
    let start = nodes[0];
    for (let i = 1; i < nodes.length - 1; i++) {
      const pivot = nodes[i];
      const before = nodes[i - 1].clone().sub(pivot);
      const after = nodes[i + 1].clone().sub(pivot);
      const bend = Math.min(.045, before.length() * .25, after.length() * .25);
      const entry = pivot.clone().addScaledVector(before.normalize(), bend);
      const exit = pivot.clone().addScaledVector(after.normalize(), bend);
      route.add(new THREE.LineCurve3(start, entry));
      route.add(new THREE.QuadraticBezierCurve3(entry, pivot, exit));
      start = exit;
    }
    route.add(new THREE.LineCurve3(start, nodes.at(-1)));
    return mesh(parent, new THREE.TubeGeometry(route, points.length * 10, radius, 7, false), m.cable);
  }
  function bolt(parent, xyz, axis = 'z', radius = .033) {
    return cylinder(parent, radius, .028, xyz, m.bolt, axis === 'z' ? [Math.PI / 2, 0, 0] : axis === 'x' ? [0, 0, Math.PI / 2] : null, radius, 6);
  }
  // A cushion is lofted through a welt, padded shoulder and crowned face.
  // The rings follow the seat's taper so the piping catches light around corners.
  function pad(parent, [width, height, depth], xyz, rotation = [0, 0, 0], warm = false) {
    const upright = height > depth;
    const length = upright ? height : depth, thick = upright ? depth : height;
    const group = new THREE.Group();
    group.position.set(...xyz);
    if (rotation) group.rotation.set(...rotation);
    if (upright) group.rotateX(Math.PI / 2);
    parent.add(group);
    function contour(angle, scale, lift) {
      const signed = v => Math.sign(v) * Math.pow(Math.abs(v), .55);
      const z = signed(Math.sin(angle)), x = signed(Math.cos(angle));
      const taper = upright ? .87 + .13 * Math.cos(z * 2) : .94 + .06 * z;
      return new THREE.Vector3(x * width * .5 * scale * taper, thick * lift, z * length * .5 * scale);
    }
    const key = 'cushion:' + [width, length, thick, upright];
    const rings = [[.015, -.5], [.88, -.5], [.97, -.38], [1, -.08], [.99, .22], [.95, .41], [.8, .53], [.46, .65], [.015, .69]];
    const sides = 40;
    const surface = get(key, () => {
      const vertices = [], uv = [], indices = [];
      for (const [scale, lift] of rings) {
        for (let j = 0; j < sides; j++) {
          const v = contour(j * Math.PI * 2 / sides, scale, lift);
          vertices.push(...v.toArray());
          uv.push(v.x * 2 + .5, (v.z + v.y * .25) * 2 + .5);
        }
      }
      for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sides; j++) {
        const p = i * sides + j, q = i * sides + (j + 1) % sides;
        indices.push(p, p + sides, q, q, p + sides, q + sides);
      }
      for (let j = 1; j < sides - 1; j++) {
        const top = (rings.length - 1) * sides;
        indices.push(0, j, j + 1, top, top + j + 1, top + j);
      }
      const shape = new THREE.BufferGeometry();
      shape.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      shape.setIndex(indices);
      shape.computeVertexNormals();
      return shape;
    });
    mesh(group, surface, warm ? m.upholsteryWarm : m.upholstery);
    const welt = get(key + ':welt', () => {
      const points = Array.from({length: sides}, (_, j) => contour(j * Math.PI * 2 / sides, 1, .05));
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), sides, .0035, 5, true);
    });
    mesh(group, welt, m.seam);
    return group;
  }
  function handle(parent, a, b) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const at = u => start.clone().lerp(end, u).toArray();
    tube(parent, a, b, .023, m.chrome);
    tube(parent, at(.18), at(.98), .033, m.rubber, 20);
    for (const t of [.17, .97]) tube(parent, at(t), at(t + .03), .034, m.frameLight);
  }
  function pulley(parent, xyz, axis = 'x') {
    const rotation = axis === 'x' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0];
    cylinder(parent, .115, .058, xyz, m.plastic, rotation);
    cylinder(parent, .045, .064, xyz, m.chrome, rotation);
    const offset = [...xyz]; offset[axis === 'x' ? 0 : 2] += .04;
    bolt(parent, offset, axis);
  }
  function foot(g, x, z) {
    box(g, [.24, .07, .3], [x, .055, z], m.rubber, .025);
    box(g, [.2, .045, .25], [x, .11, z], m.frame, .025);
    bolt(g, [x, .14, z], 'y');
  }
  const groups = new Map();
  const obstacles = [];
  function station(id, xyz, build, yaw = 0, bounds = [1.75, 2.15]) {
    const group = new THREE.Group();
    group.position.set(...xyz); group.rotation.y = yaw;
    group.userData.station = id;
    scene.add(group);
    build(group);
    group.traverse(object => { if (object.isMesh) object.userData.station = id; });
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(group);
    obstacles.push({ x: xyz[0], z: xyz[2], w: bounds[0] / 2, d: bounds[1] / 2 });
    return group;
  }
  buildStrengthStations(station, { box, mesh, tube, frame, cylinder, cable, pulley, foot, handle, pad, bolt }, m);

  function screen(parent, width, height, xyz, rotation) {
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 256;
    const c = canvas.getContext('2d');
    c.fillStyle = '#0c1718'; c.fillRect(0, 0, 512, 256);
    c.strokeStyle = '#29413d'; c.lineWidth = 1;
    for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(25, i * 42); c.lineTo(487, i * 42); c.stroke(); }
    c.strokeStyle = '#a5bda2'; c.lineWidth = 3; c.beginPath();
    for (let i = 0; i < 40; i++) { const y = 130 - Math.sin(i * .8) * 15 - (i % 9 === 0 ? 45 : 0); i ? c.lineTo(30 + i * 11.5, y) : c.moveTo(30, y); } c.stroke();
    c.fillStyle = '#c4d5ba'; c.font = '32px monospace'; c.fillText('20:00', 30, 53); c.font = '20px monospace'; c.fillText('5.0', 360, 54);
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
    return mesh(parent, new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: .65, roughness: .25, metalness: .2 }), xyz, rotation);
  }
  function treadmill(g) {
    box(g, [1.28, .175, 2.7], [0, .19, .24], m.frame, .078);
    box(g, [1.38, .24, .56], [0, .34, -.83], m.shell, .094, [.13, 0, 0]);
    for (let i = -4; i <= 4; i++) box(g, [.012, .009, .17], [i * .052, .463, -.82], m.frame, .002, [.13,0,0]);
    box(g, [1.09, .028, 2.37], [0, .335, .34], m.rubber, .008);
    for (const z of [-.76, 1.46]) cylinder(g, .073, 1.09, [0, .262, z], m.rubber, [0, 0, Math.PI / 2]);
    for (const s of [-1, 1]) {
      box(g, [.17, .12, 2.63], [s * .625, .291, .27], m.shell, .052);
      box(g, [.115, .023, 2.02], [s * .625, .357, .36], m.rubber, .009);
      box(g, [.18, .148, .27], [s * .625, .25, 1.5], m.frame, .052);
      frame(g, [s * .66, .3, -.81], [s * .66, 1.52, -1.05], .095, .12);
      handle(g, [s * .66, 1.38, -.92], [s * .66, 1.38, .25]);
      cylinder(g, .15, .09, [s * .65, .16, 1.47], m.rubber, [0, 0, Math.PI / 2]);
      bolt(g, [s * .65, .16, 1.53]);
    }
    frame(g, [-.66, 1.48, -1.01], [.66, 1.48, -1.01], .082);
    frame(g, [0, 1.49, -1.02], [0, 1.69, -1.12], .13);
    const console = box(g, [.89, .45, .092], [0, 1.77, -1.09], m.shell, .042, [-.31, 0, 0]);
    box(console, [.865,.425,.027], [0,0,.05], m.plastic, .013);
    screen(console, .755, .321, [0, .012, .065]);
    box(g, [1.36, .07, .3], [0, 1.44, -.8], m.plastic, .04);
    cylinder(g, .062, .017, [0, 1.49, -.72], m.brass);
    for (const s of [-1, 1]) {
      cylinder(g, .07, .03, [s * .5, 1.49, -.78], m.rubber);
      for (let i = 0; i < 3; i++) box(g, [.06, .015, .035], [s * (.2 + i * .065), 1.49, -.7], m.steel, .005);
    }
    cable(g, [[0, 1.44, -.65], [.04, 1.2, -.59], [.06, 1.23, -.49]], .005);
  }
  station('cardio', [-8, 0, -4.8], treadmill, Math.PI / 2, [3, 1.8]);
  station('cardio', [-8, 0, -.8], treadmill, Math.PI / 2, [3, 1.8]);

  station('weight', [5.3, 0, 7.4], g => {
    box(g, [.8, .07, .82], [0, .07, 0], m.frameLight, .065);
    box(g, [.76, .015, .77], [0, .117, 0], m.plastic, .05);
    for (const x of [-.2, .2]) for (const z of [-.1, .22]) box(g, [.18, .008, .21], [x, .13, z], m.chrome, .022);
    box(g, [.31, .012, .14], [0, .132, -.22], m.screen, .02);
  }, -.1, [.9, .9]);
  station('calendar', [7.9, 0, 7.6], g => {
    box(g, [1.05, .72, .92], [0, .38, 0], m.timber, .055);
    box(g, [.84, .055, .7], [0, .755, .02], m.fabric, .025);
    for (const x of [-.35, .35]) frame(g, [x, .78, -.2], [x, 1.06, -.2], .04, .04, m.chrome);
    const tablet = box(g, [.74, .98, .08], [0, 1.34, -.17], m.frameLight, .055, [-.5, 0, 0]);
    box(tablet, [.68, .92, .025], [0, 0, .046], m.rubber, .04);
    const map = document.createElement('canvas'); map.width = 640; map.height = 800;
    const c = map.getContext('2d');
    c.fillStyle = '#0b1413'; c.fillRect(0, 0, 640, 800);
    c.fillStyle = '#e7ece4'; c.font = '600 42px sans-serif';
    c.fillText(new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit' }).format(new Date()), 52, 94);
    c.fillStyle = '#798982'; c.font = '22px sans-serif';
    ['一','二','三','四','五','六','日'].forEach((d, i) => c.fillText(d, 62 + i * 77, 164));
    const shanghaiNow = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Shanghai' }));
    const year = shanghaiNow.getFullYear(), month = shanghaiNow.getMonth();
    const today = `${year}-${String(month + 1).padStart(2, '0')}-${String(shanghaiNow.getDate()).padStart(2, '0')}`;
    const trained = new Set(publishedEntries.map(e => e.date));
    try {
      const saved = JSON.parse(localStorage.getItem('inwt-gym-journal-v1') || '{"entries":[]}');
      for (const entry of saved.entries || []) if (entry.date) trained.add(entry.date);
    } catch {}
    const offset = (new Date(year, month, 1).getDay() + 6) % 7;
    const days = new Date(year, month + 1, 0).getDate();
    for (let d = 1; d <= days; d++) {
      const index = offset + d - 1, col = index % 7, row = Math.floor(index / 7);
      const x = 40 + col * 80, y = 196 + row * 82;
      const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      c.fillStyle = date === today ? '#e9b86a' : trained.has(date) ? '#77c7a5' : '#263633';
      c.beginPath(); c.roundRect(x, y, 54, 54, 10); c.fill();
      c.fillStyle = date === today || trained.has(date) ? '#10201b' : '#c4d0c9';
      c.font = '24px sans-serif'; c.textAlign = 'center'; c.fillText(String(d), x + 27, y + 35);
    }
    c.textAlign = 'left'; c.fillStyle = '#77c7a5'; c.beginPath(); c.roundRect(44, 700, 16, 16, 4); c.fill();
    c.fillStyle = '#9aa9a0'; c.font = '18px sans-serif'; c.fillText('训练日', 70, 715);
    c.fillStyle = '#e9b86a'; c.beginPath(); c.roundRect(174, 700, 16, 16, 4); c.fill();
    c.fillStyle = '#9aa9a0'; c.fillText('今天 · UTC+8', 200, 715);
    const texture = new THREE.CanvasTexture(map); texture.colorSpace = THREE.SRGBColorSpace;
    const display = new THREE.Mesh(new THREE.PlaneGeometry(.64, .8), new THREE.MeshStandardMaterial({ map: texture, emissiveMap: texture, emissive: '#fff', emissiveIntensity: .7, roughness: .22, metalness: .08 }));
    display.position.set(0, .01, .063); tablet.add(display);
  }, -.35, [1, 1]);

  // Adjustable bench and two-tier dumbbell rack in the free-weight area.
  const bench = new THREE.Group(); bench.position.set(0, 0, 5.5); bench.rotation.y = 0; scene.add(bench);
  frame(bench, [0, .2, -1], [0, .2, 1.1], .12);
  for (const z of [-.9, 1]) { frame(bench, [-.48, .12, z], [.48, .12, z], .1); foot(bench, -.48, z); foot(bench, .48, z); }
  frame(bench, [0, .2, -.7], [0, .65, -.3], .1);
  frame(bench, [0, .2, .7], [0, .66, .7], .1);
  pad(bench, [.66, .15, 1.4], [0, .73, -.25], [-.09, 0, 0]); pad(bench, [.66, .15, .53], [0, .67, .79]);
  frame(bench, [0,.2,-.76],[0,.6,.22],.073,.09,m.frameLight);
  frame(bench, [0,.66,.46],[0,.52,.25],.12);
  cylinder(bench, .075, .28, [0, .585, .38], m.chrome, [0, 0, Math.PI / 2]);
  const rack = new THREE.Group(); rack.position.set(8.55, 0, 4.2); rack.rotation.y = -Math.PI / 2; scene.add(rack);
  for (const x of [-1.4, 1.4]) { frame(rack, [x, .12, -.3], [x, 1.22, -.18], .1); frame(rack, [x, .12, -.3], [x, .12, .52], .12); foot(rack, x, .5); }
  for (const y of [.55, 1.12]) {
    box(rack, [3.1, .06, .55], [0, y, .04], m.frame, .02, [.14, 0, 0]);
    for (let i = 0; i < 7; i++) {
      const x = -1.25 + i * .42;
      tube(rack, [x - .13, y + .12, .05], [x + .13, y + .12, .05], .032, m.chrome);
      for (const s of [-1, 1]) {
        cylinder(rack, .105 + i * .006, .09, [x + s * .15, y + .13, .05], m.plate, [0, 0, Math.PI / 2], .105 + i * .006, 12);
        cylinder(rack, .05, .012, [x + s * .2, y + .13, .05], m.chrome, [0, 0, Math.PI / 2]);
      }
    }
  }
  return { groups, obstacles, box, cylinder, tube, frame, mesh, pad };
}
