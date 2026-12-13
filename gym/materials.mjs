import * as THREE from 'three';

export function createMaterials(renderer, requestFrame) {
  const anisotropy = Math.min(6, renderer.capabilities.getMaxAnisotropy());
  const loader = new THREE.TextureLoader();
  const standard = (color, roughness, metalness = 0, scale) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    if (scale) material.userData.metricUV = scale;
    return material;
  };
  const light = color => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const m = {
    frame: standard('#293135', .37, .48),
    frameLight: standard('#a5a8a4', .32, .78),
    shell: standard('#465156', .29, .53),
    chrome: standard('#e2e6ea', .155, .96),
    steel: standard('#687073', .3, .82),
    bolt: standard('#c1c6c4', .23, .86),
    upholstery: standard('#232a2c', .63),
    upholsteryWarm: standard('#a25a31', .59),
    seam: standard('#665649', .76),
    rubber: standard('#191c1e', .74),
    plate: standard('#353c3f', .46, .37),
    plastic: standard('#182123', .47),
    cable: standard('#292a29', .39, .33),
    brass: standard('#e99c3c', .29, .53),
    floor: standard('#b1a99c', .53, .04, .46),
    floorRubber: standard('#41484a', .68, .02, .5),
    wall: standard('#d5cabc', .82, 0, .52),
    concrete: standard('#8b867f', .8, 0, .5),
    ceiling: standard('#272b2b', .77),
    timber: standard('#b38660', .52, 0, .55),
    fabric: standard('#edebdf', .92),
    soil: standard('#29201c', .98),
    leaf: standard('#4a6337', .58),
    pot: standard('#b8ac95', .83, 0, .6),
    led: light('#fff0cb'),
    ledWhite: light('#fffbee'),
    screen: standard('#142427', .19, .22),
    glass: new THREE.MeshBasicMaterial({ color: '#c5e4ed', transparent: true, opacity: .055, depthWrite: false }),
  };
  m.leaf.side = THREE.DoubleSide;
  // A diffuse map that is still downloading must not black out a surface. The
  // one-pixel defaults also keep the same shader variants once the maps arrive.
  const swatches = new Map();
  function texture(path, normal = false, repeat = 1) {
    const swatch = normal ? '#8080ff' : '#ffffff';
    if (!swatches.has(swatch)) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const context = canvas.getContext('2d');
      context.fillStyle = swatch;
      context.fillRect(0, 0, 1, 1);
      swatches.set(swatch, canvas);
    }
    const map = loader.load('textures/' + path, requestFrame);
    map.image = swatches.get(swatch);
    map.needsUpdate = true;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.setScalar(repeat);
    map.anisotropy = anisotropy;
    if (!normal) map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }
  const leather = texture('leather-nor_gl.webp', true, 2.2);
  for (const pad of [m.upholstery, m.upholsteryWarm]) {
    pad.normalMap = leather;
    pad.normalScale.setScalar(.35);
  }
  m.timber.map = texture('oak-diff.webp');
  m.timber.color.set('#ccad8b');
  m.floor.map = texture('stone.webp');
  m.floor.normalMap = texture('concrete-normal.jpg', true, 1.4);
  m.floor.normalScale.setScalar(.26);
  const plaster = texture('plaster-nor_gl.webp', true);
  for (const surface of [m.wall, m.concrete, m.pot]) {
    surface.normalMap = plaster;
    surface.normalScale.setScalar(.21);
  }
  m.floorRubber.map = texture('granules.webp');
  m.floorRubber.normalMap = texture('rubber-nor_gl.webp', true);
  m.floorRubber.normalScale.setScalar(.47);
  return m;
}
