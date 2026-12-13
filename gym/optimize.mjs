import * as THREE from 'three';

// Write vertices directly into their final buffers, preserving indices and UVs.
// Each material is drawn once per station and a single ray still identifies it.
export function batchStaticGroup(group, station = null) {
  group.updateWorldMatrix(true, true);
  const inverse = group.matrixWorld.clone().invert();
  const buckets = new Map();
  group.traverse(object => {
    if (!object.isMesh || object.isReflector || Array.isArray(object.material)) return;
    const key = object.material.uuid + ':' + object.castShadow;
    if (!buckets.has(key)) buckets.set(key, { material: object.material, cast: object.castShadow, pieces: [], vertices: 0, indices: 0 });
    const bucket = buckets.get(key);
    const transform = new THREE.Matrix4().multiplyMatrices(inverse, object.matrixWorld);
    const shape = object.geometry;
    bucket.vertices += shape.attributes.position.count;
    bucket.indices += shape.index?.count ?? shape.attributes.position.count;
    bucket.pieces.push({ shape, transform });
  });
  group.clear();
  const vector = new THREE.Vector3(), normalMatrix = new THREE.Matrix3();
  for (const { material, cast, pieces, vertices, indices } of buckets.values()) {
    const position = new THREE.BufferAttribute(new Float32Array(vertices*3), 3);
    const normal = new THREE.BufferAttribute(new Float32Array(vertices*3), 3);
    const uv = new THREE.BufferAttribute(new Float32Array(vertices*2), 2);
    const index = new THREE.BufferAttribute(vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices), 1);
    let offset = 0, cursor = 0;
    for (const { shape, transform } of pieces) {
      normalMatrix.getNormalMatrix(transform);
      const attr = shape.attributes;
      for (let i = 0; i < attr.position.count; i++) {
        vector.fromBufferAttribute(attr.position, i).applyMatrix4(transform);
        position.setXYZ(offset+i, vector.x, vector.y, vector.z);
        if (attr.normal) {
          vector.fromBufferAttribute(attr.normal, i).applyNormalMatrix(normalMatrix);
          normal.setXYZ(offset+i, vector.x, vector.y, vector.z);
        }
        if (attr.uv) uv.setXY(offset+i, attr.uv.getX(i), attr.uv.getY(i));
      }
      const count = shape.index?.count ?? attr.position.count;
      const flip = transform.determinant() < 0;
      for (let i = 0; i < count; i++) {
        const j = flip ? i + 2 - 2*(i%3) : i;
        index.array[cursor++] = offset + (shape.index ? shape.index.getX(j) : j);
      }
      offset += attr.position.count;
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute('position',position);
    result.setAttribute('normal',normal);
    result.setAttribute('uv',uv);
    result.setIndex(index);
    result.computeBoundingSphere();
    result.computeBoundingBox();
    const object = new THREE.Mesh(result, material);
    object.castShadow = cast;
    object.receiveShadow = true;
    if (station) object.userData.station = station;
    group.add(object);
  }
}
