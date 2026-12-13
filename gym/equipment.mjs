import * as THREE from 'three';
import { buildStrengthStations } from './strength.mjs?v=terrace-1';
import { buildAmenities } from './amenities.mjs?v=terrace-1';
import { RoundedBoxGeometry } from '../assets/vendor/three/addons/geometries/RoundedBoxGeometry.js';
import { batchStaticGroup } from './optimize.mjs?v=terrace-1';

// The entrance looks diagonally along the central aisle. The glass wall is at -Z.
const placement = {
  row: [-1.9, 1.16, .12],
  fly: [-4.35, -3.05, .58],
  abs: [1.12, -.97, -.37],
  pull: [-1.16, -3.99, .19],
  chest: [4.47, -1.4, -.68],
  shoulder: [6.6, 1.08, -1.08],
  legs: [-5.44, .16, .95],
  'leg-curl': [-4.77, 3.26, 1.36],
  calendar: [6.75, 3.67, -1.16],
  weight: [6.72, 5.21, -1.58],
};
const cardio = [[2.54, -4.94, -.06], [4.44, -4.94, -.06]];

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
    const worldUV = material.userData.metricUV;
    const uvScale = worldUV || 1;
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
    return mesh(parent, new THREE.TubeGeometry(route, points.length * 6, radius, 6, false), m.cable);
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
      const taper = upright ? .92 - .11 * Math.cos(z * 3 + .5) : .95 - .055 * z;
      return new THREE.Vector3(x * width * .5 * scale * taper, thick * lift + (upright ? .026 * x * x : .013 * x * x), z * length * .5 * scale);
    }
    const key = 'cushion:' + [width, length, thick, upright];
    const rings = [[.015, -.5], [.88, -.5], [.97, -.38], [1, -.08], [.99, .22], [.95, .41], [.8, .53], [.46, .65], [.015, .69]];
    const sides = 32;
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
    box(g, [.24, .07, .3], [x, .036, z], m.rubber, .025);
    box(g, [.2, .045, .25], [x, .085, z], m.frame, .025);
    bolt(g, [x, .115, z], 'y');
  }

  const groups = new Map();
  const obstacles = [];
  function station(id, position, build) {
    const [x,z,yaw] = id === 'cardio' ? cardio[groups.get(id)?.length || 0] : placement[id];
    const group = new THREE.Group();
    group.userData.station = id;
    build(group);
    batchStaticGroup(group, id);
    const bounds = new THREE.Box3().setFromObject(group,true);
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const onMat = !['calendar','weight','cardio'].includes(id);
    group.position.set(x,(onMat ? .033 : .003) - bounds.min.y,z);
    group.rotation.y = yaw;
    scene.add(group);
    const worldCenter = group.localToWorld(center);
    obstacles.push({ x: worldCenter.x, z: worldCenter.z, w: size.x / 2, d: size.z / 2, yaw, onMat });
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(group);
    return group;
  }
  const helpers = { mesh, box, frame, cylinder, tube, cable, bolt, pad, handle, pulley, foot };
  buildStrengthStations(station, helpers, m);
  const refreshCalendar = buildAmenities(station, helpers, m);
  return { groups, obstacles, refreshCalendar, ...helpers };
}
