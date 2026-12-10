import * as THREE from 'three';
import { EffectComposer } from '../assets/vendor/three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../assets/vendor/three/addons/postprocessing/RenderPass.js';
import { OutlinePass } from '../assets/vendor/three/addons/postprocessing/OutlinePass.js';
import { SSAOPass } from '../assets/vendor/three/addons/postprocessing/SSAOPass.js';
import { OutputPass } from '../assets/vendor/three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from '../assets/vendor/three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from '../assets/vendor/three/addons/shaders/FXAAShader.js';
import { Reflector } from '../assets/vendor/three/addons/objects/Reflector.js';
import { HDRLoader } from '../assets/vendor/three/addons/loaders/HDRLoader.js';
import { RoomEnvironment } from '../assets/vendor/three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from '../assets/vendor/three/addons/lights/RectAreaLightUniformsLib.js';
import { createMaterials } from './materials.mjs?v=pavilion-1';
import { createEquipment } from './equipment.mjs?v=pavilion-1';
import { batchStaticGroup } from './optimize.mjs';

export async function createRoom({ container, onHover, onSelect, onMenu, onUnavailable, isPaused }) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  // Software WebGL backends can expose full WebGL2 while rasterizing every
  // mirror and depth pass on the CPU. Keep the physical materials and input.
  const gl = renderer.getContext();
  const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
  const software = debugInfo && /swiftshader|llvmpipe|software rasterizer|basic render driver|warp/i.test(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL));
  const pixelRatio = Math.min(devicePixelRatio, software ? .8 : coarse ? 1.35 : 1.6);
  renderer.setPixelRatio(pixelRatio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-label', '训练馆三维空间。拖动环顾，滚轮移动，WASD 行走。Tab 可选择器材，Esc 打开选项。');
  container.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#8e9f9c');
  scene.fog = new THREE.FogExp2('#aebeb6', .004);
  const camera = new THREE.PerspectiveCamera(65, 1, .08, 180);
  camera.rotation.order = 'YXZ';
  const startPosition = new THREE.Vector3(5.65, 1.67, 6.47);
  const startLook = new THREE.Vector3(.25, 1.18, -2.55);
  const direction = startLook.clone().sub(startPosition).normalize();
  const initialYaw = Math.atan2(-direction.x, -direction.z);
  const initialPitch = Math.asin(direction.y);
  let yaw = initialYaw, pitch = initialPitch;
  camera.position.copy(startPosition);
  camera.rotation.set(pitch, yaw, 0);

  // Use the baked, world-aligned interior probe for the finished room. A small
  // studio provides specular highlights immediately, even with HDR requests held.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  const initialEnvironment = pmrem.fromScene(studio, .04, .1, 100, { size: 32 });
  scene.environment = initialEnvironment.texture;
  scene.environmentIntensity = .73;
  studio.dispose();
  new HDRLoader().load('room-light.hdr', hdr => {
    const interior = pmrem.fromEquirectangular(hdr);
    scene.environment = interior.texture;
    scene.environmentIntensity = .9;
    initialEnvironment.dispose();
    hdr.dispose();
    pmrem.dispose();
    requestFrame();
  }, undefined, () => pmrem.dispose());
  // The wallpaper wraps around the whole horizon at infinity. Unlike a finite
  // plane, its sides cannot become visible when walking up to or along the glass.
  const scenery = new THREE.TextureLoader().load('scenery.webp', () => {
    scene.background = scenery;
    requestFrame();
  });
  scenery.colorSpace = THREE.SRGBColorSpace;
  scenery.mapping = THREE.EquirectangularReflectionMapping;
  scene.backgroundIntensity = .88;
  scene.backgroundRotation.y = .6;
  const m = createMaterials(renderer, requestFrame);
  const equipment = createEquipment(scene, m);
  const { box, cylinder, tube, mesh } = equipment;
  const architecture = new THREE.Group(); scene.add(architecture);
  const glazing = new THREE.Group(); scene.add(glazing);

  // Continuous, human-scale architecture: the viewer stands inside the room.
  box(architecture, [20, .2, 21], [0, -.12, 0], m.floor, .01);
  box(architecture, [14.7, .045, 12.2], [1.9, .012, -3], m.floorRubber, .008);
  for (let x = -9.8; x <= 10; x += 2.5) box(architecture, [.009, .003, 20.7], [x, -.011, 0], m.concrete, 0);
  for (let z = -10; z <= 10; z += 2.5) box(architecture, [19.8, .003, .009], [0, -.01, z], m.concrete, 0);
  box(architecture, [20, 5.8, .28], [0, 2.9, -9.5], m.wall, 0);
  box(architecture, [.28, 5.8, 20.5], [10, 2.9, .6], m.wall, 0);
  box(architecture, [20, 5.8, .28], [0, 2.9, 10.5], m.wall, 0);
  box(architecture, [20, .2, 21], [0, 5.7, .3], m.ceiling, 0);
  // Suspended acoustic islands: slim suspension rods, oak soffits and a
  // recessed luminous blade. Dark gaps reveal the continuous structure above.
  for (const z of [-7.3,-2.5,2.3,7.1]) {
    box(architecture,[19.8,.2,.23],[0,5.46,z],m.ceiling,.012);
    for (const x of [-6.7,-.6,5.5]) {
      const length=4.1;
      for (const dx of [-1.45,1.45]) tube(architecture,[x+dx,5.55,z],[x+dx,5.12,z],.015,m.steel,8);
      box(architecture,[length,.15,1.46],[x,5.09,z],m.frame,.035);
      for(let j=-3;j<=3;j++) box(architecture,[length-.08,.075,.15],[x,4.99,z+j*.195],m.timber,.01);
      box(architecture,[length-.24,.018,.045],[x,4.95,z+.195],m.led,.005);
    }
  }
  box(architecture, [19.6, .94, .05], [0,.54,-9.34], m.frame, .009);
  for (let x = -9.7; x < 9.9; x += .18) box(architecture, [.085, .9, .13], [x, .54, -9.31], m.timber, .006);
  for (let z = -8.8; z < 9.8; z += .24) box(architecture, [.13, 5.3, .14], [9.82, 2.72, z], m.timber, .006);
  box(architecture, [19.6, .018, .05], [0, 1.08, -9.2], m.led, .002);
  box(architecture, [.05, .025, 20.1], [9.66, .12, .45], m.led, .002);
  box(architecture, [19.8, .19, .1], [0, .1, -9.27], m.frame, .01);

  for (let z = -9.5; z < 10.4; z += 3.3) {
    box(architecture, [.24, 5.64, .145], [-9.98, 2.82, z], m.frameLight, .012);
    box(architecture, [.06, 5.6, .058], [-9.837, 2.82, z], m.frame, .005);
    box(glazing, [.06, 5.36, 3.14], [-10.02, 2.86, z + 1.65], m.glass, 0).castShadow = false;
  }
  for (const y of [.18, 4.95, 5.55]) box(architecture, [.16, .085, 20.8], [-10, y, .5], m.frame, .006);
  box(architecture, [.52, .28, 20.8], [-9.82, .13, .5], m.wall, .015);
  box(architecture, [.58, .06, 20.8], [-9.8, .29, .5], m.timber, .018);
  for (const y of [3.98,4.36,4.74,5.12]) {
    box(architecture, [.29,.048,20.4],[-10.15,y,.48],m.timber,.012,[0,0,-.19]);
  }
  // A plaster reveal frames the artwork bay and gives the mirror a deep sill.
  box(architecture,[6.65,.14,.34],[6.35,4.82,-9.14],m.timber,.018);
  box(architecture,[6.38,.018,.037],[6.35,4.757,-8.99],m.led,.004);
  box(architecture,[12.06,.088,.26],[-3.1,1.115,-9.18],m.timber,.018);
  for (const x of [3.1,5.22,7.27,9.47]) box(architecture,[.014,3.41,.018],[x,2.93,-9.345],m.steel,0);

  const mirror = new Reflector(new THREE.PlaneGeometry(11.8, 3.5), {
    clipBias: .003, textureWidth: coarse || software ? 512 : 1024, textureHeight: coarse || software ? 384 : 512,
    color: 0xc1c8c3, multisample: 0,
  });
  mirror.position.set(-3.1, 2.95, -9.33); scene.add(mirror);
  for (const x of [-9.04, 2.84]) box(architecture, [.065, 3.6, .08], [x, 2.95, -9.24], m.frameLight, .01);
  for (const y of [1.17, 4.72]) box(architecture, [12, .065, .08], [-3.1, y, -9.24], m.frameLight, .01);
  for (const x of [-5.07, -1.13]) box(architecture, [.014, 3.5, .02], [x, 2.95, -9.3], m.steel, .001);

  // Layered architectural lighting: diffuse window, soft sun, warm ceiling.
  RectAreaLightUniformsLib.init();
  scene.add(new THREE.HemisphereLight('#deebf2', '#9f8775', .46));
  const sunlight = new THREE.DirectionalLight('#ffe6cc', 2.55);
  sunlight.position.set(-26, 12, 5); sunlight.target.position.set(2, 0, 2);
  sunlight.castShadow = true;
  const shadowSize = coarse || software ? 1024 : 2048;
  sunlight.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sunlight.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 54 });
  sunlight.shadow.normalBias = .018; sunlight.shadow.bias = -.00012; sunlight.shadow.radius = 4;
  scene.add(sunlight, sunlight.target);
  const windowLight = new THREE.RectAreaLight('#d7e8fa', 2.6, 18.5, 4.1);
  windowLight.position.set(-9.7, 3.1, .3); windowLight.lookAt(2, 1.2, .3); scene.add(windowLight);
  const warmFill = new THREE.DirectionalLight('#f4e4cd', .4); warmFill.position.set(5, 4.5, 8); scene.add(warmFill);
  for (const x of [-3, 3.5]) {
    const light = new THREE.RectAreaLight('#ffe4bf', 1.08, 3.5, 14);
    light.position.set(x, 5.1, -.3); light.lookAt(x, 0, -.3); scene.add(light);
  }

  // Matte prints sit in real frames; their small picture lights belong to the room.
  const art = new THREE.Group(); scene.add(art);
  const artLoader = new THREE.TextureLoader();
  ['miku', 'firefly', 'robin'].forEach((name, i) => {
    const texture = artLoader.load(`art/${name}.webp`, () => requestFrame(), undefined, () => {});
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const x = 4.2 + i * 2.05;
    const print = new THREE.MeshStandardMaterial({ map: texture, roughness: .95, metalness: 0 });
    box(art, [1.68, 2.38, .09], [x, 3.35, -9.15], m.frame, .012);
    box(art, [1.6, 2.3, .015], [x, 3.35, -9.094], m.fabric, .001);
    mesh(art, new THREE.PlaneGeometry(1.49, 2.13), print, [x, 3.35, -9.08]);
    tube(art, [x, 4.62, -9.2], [x, 4.62, -8.88], .019, m.brass);
    box(art, [.65, .045, .08], [x, 4.62, -8.87], m.brass, .012);
    box(art, [.58, .009, .06], [x, 4.59, -8.87], m.led, .003);
    const light = new THREE.SpotLight('#ffedcb', 9, 4, .55, .9, 2);
    light.position.set(x, 4.58, -8.7); light.target.position.set(x, 3.3, -9.08); scene.add(light, light.target);
  });

  const props = new THREE.Group(); scene.add(props);
  for (const [x, z] of [[-9, -7.8], [9, 8.9]]) {
    cylinder(props, .34, .69, [x, .385, z], m.pot, null, .425, 40);
    cylinder(props, .425, .04, [x, .735, z], m.pot, null, .425, 40);
    cylinder(props, .405, .02, [x, .754, z], m.soil);
    for (let i=0;i<14;i++) {
      const a=i*2.4, spread=.37+(i%4)*.115, tall=1.36+(i%5)*.19;
      const start=new THREE.Vector3(x+Math.sin(a)*.09,.75,z+Math.cos(a)*.09);
      const root=new THREE.Vector3(x+Math.sin(a)*spread*.52,tall,z+Math.cos(a)*spread*.52);
      tube(props,start.toArray(),root.toArray(),.012,m.leaf,8);
      const positions=[], uvs=[], indices=[];
      for(let j=0;j<=12;j++) {
        const t=j/12, w=.132*Math.pow(Math.sin(t*Math.PI),.78)+.002;
        const reach=spread*(.52+.98*t), y=tall+.48*t-.34*t*t;
        for(const rib of [-1,0,1]) {
          positions.push(x+Math.sin(a)*reach+Math.cos(a)*w*rib, y+w*(.24*Math.abs(rib)-.13*rib), z+Math.cos(a)*reach-Math.sin(a)*w*rib);
          uvs.push(t,(rib+1)*.5);
        }
        if(j<12) for(let k=0;k<2;k++){const n=j*3+k; indices.push(n,n+1,n+3,n+1,n+4,n+3);}
      }
      const blade=new THREE.BufferGeometry();
      blade.setIndex(indices);blade.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));blade.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));blade.computeVertexNormals();
      mesh(props,blade,m.leaf);
    }
  }
  for (let i = 0; i < 3; i++) cylinder(props, .28 - i * .035, .055, [8.9, .12 + i * .07, 1.9], m.plate);
  const clock = new THREE.Group();
  clock.position.set(-3.1, 5.14, -9.22);
  props.add(clock);
  cylinder(clock, .29, .06, [0, 0, 0], m.frameLight, [Math.PI / 2, 0, 0]);
  cylinder(clock, .268, .05, [0, 0, .021], m.plastic, [Math.PI / 2, 0, 0]);
  tube(clock, [0, 0, .052], [-.13, .075, .052], .01, m.fabric);
  tube(clock, [0, 0, .052], [.034, .202, .052], .007, m.fabric);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    cylinder(clock, .009, .008, [Math.sin(a) * .224, Math.cos(a) * .224, .052], m.fabric, [Math.PI / 2, 0, 0], .009, 8);
  }

  const contactCanvas = document.createElement('canvas'); contactCanvas.width = contactCanvas.height = 128;
  const ctx = contactCanvas.getContext('2d'); const gradient = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(0,0,0,.5)'); gradient.addColorStop(.5, 'rgba(0,0,0,.2)'); gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 128, 128);
  const contactTexture = new THREE.CanvasTexture(contactCanvas);
  const contactMaterial = new THREE.MeshBasicMaterial({ map: contactTexture, transparent: true, depthWrite: false, opacity: .65 });
  const contacts = new THREE.Group(); scene.add(contacts);
  for (const o of equipment.obstacles) {
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(o.w * 3.2, o.d * 2.6), contactMaterial);
    shadow.rotation.x = -Math.PI / 2; shadow.position.set(o.x, .043, o.z); contacts.add(shadow);
  }

  for (const [id, groups] of equipment.groups) for (const group of groups) batchStaticGroup(group, id);
  batchStaticGroup(architecture);
  batchStaticGroup(props);
  // Noninteractive equipment (bench and dumbbell rack) uses the same batching.
  for (const group of scene.children) if (group.isGroup && ![architecture, props, glazing, contacts].includes(group) && !group.userData.station) batchStaticGroup(group);

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: coarse || software ? 0 : 2 }));
  composer.addPass(new RenderPass(scene, camera));
  const ao = new SSAOPass(scene, camera, 1, 1, coarse ? 8 : 12);
  ao.kernelRadius = .105; ao.minDistance = .001; ao.maxDistance = .035;
  ao.enabled = !software;
  composer.addPass(ao);
  const outline = new OutlinePass(new THREE.Vector2(1, 1), scene, camera);
  outline.edgeStrength = 2.5; outline.edgeGlow = .15; outline.edgeThickness = 1;
  outline.visibleEdgeColor.set('#cbb785'); outline.hiddenEdgeColor.set('#000000');
  composer.addPass(outline);
  composer.addPass(new OutputPass());
  const fxaa = new ShaderPass(FXAAShader); composer.addPass(fxaa);
  mirror.onBeforeRender = ((original) => function(...args) {
    if (scene.overrideMaterial) return;
    original.apply(this, args);
  })(mirror.onBeforeRender);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const selectable = [], occluders = [];
  for (const list of equipment.groups.values()) for (const group of list) group.traverse(o => { if (o.isMesh) selectable.push(o); });
  architecture.traverse(o => { if (o.isMesh && o.material !== m.glass) occluders.push(o); });
  let selected = null, paused = false, queued = false, moving = false;
  let turnTarget = null, lastTime = 0;
  const keys = new Set(), touches = new Map();
  let drag = null, pinchDistance = null, dead = false, holdTimer = null;
  const targetPosition = camera.position.clone();
  const collisionBounds = [...equipment.obstacles,
    { x: 0, z: 5.5, w: .65, d: 1.35 },
    { x: 8.55, z: 4.2, w: .65, d: 1.65 },
    { x: -9, z: -7.8, w: .45, d: .45 },
    { x: 9, z: 8.9, w: .45, d: .45 },
  ];
  function highlight(id) {
    if (id === selected) return;
    selected = id;
    outline.selectedObjects = id ? equipment.groups.get(id) || [] : [];
    renderer.domElement.style.cursor = id ? 'pointer' : 'grab';
    onHover(id); requestFrame();
  }
  function hit(event) {
    const bounds = renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2);
    raycaster.setFromCamera(pointer, camera);
    const result = raycaster.intersectObjects(selectable, false)[0];
    if (!result) return null;
    const wall = raycaster.intersectObjects(occluders, false)[0];
    return wall && wall.distance + .02 < result.distance ? null : result.object.userData.station;
  }
  function canWalk(x, z) {
    if (x < -9.35 || x > 9.35 || z < -8.85 || z > 9.5) return false;
    return !collisionBounds.some(o => Math.abs(x - o.x) < o.w + .28 && Math.abs(z - o.z) < o.d + .28);
  }
  function walk(dx, dz) {
    const x = targetPosition.x + dx, z = targetPosition.z + dz;
    if (canWalk(x, targetPosition.z)) targetPosition.x = x;
    if (canWalk(targetPosition.x, z)) targetPosition.z = z;
  }
  function requestFrame() {
    if (queued || dead || document.hidden) return;
    queued = true; requestAnimationFrame(frame);
  }
  function render() { composer.render(); }
  function frame(now) {
    queued = false;
    if (dead || document.hidden) return;
    const delta = Math.min((now - lastTime) / 1000 || .016, .05); lastTime = now;
    moving = false;
    if (!paused && !isPaused()) {
      const f = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'));
      const side = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
      if (f || side) {
        const scale = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 8 : 5) * delta / Math.max(1, Math.hypot(f, side));
        walk((-Math.sin(yaw) * f + Math.cos(yaw) * side) * scale, (-Math.cos(yaw) * f - Math.sin(yaw) * side) * scale);
        moving = true; if (selected) highlight(null);
      }
      if (turnTarget) {
        const factor = reduced ? 1 : 1 - Math.exp(-delta * 7);
        yaw += (turnTarget.yaw - yaw) * factor; pitch += (turnTarget.pitch - pitch) * factor;
        if (Math.abs(yaw - turnTarget.yaw) + Math.abs(pitch - turnTarget.pitch) < .001) turnTarget = null;
        else moving = true;
      }
    }
    if (camera.position.distanceTo(targetPosition) > .001) {
      camera.position.lerp(targetPosition, reduced ? 1 : 1 - Math.exp(-delta * 13)); moving = true;
    }
    camera.rotation.set(pitch, yaw, 0);
    render();
    if (moving || keys.size) requestFrame();
  }
  function resize() {
    const width = container.clientWidth, height = container.clientHeight;
    renderer.setSize(width, height); camera.aspect = width / height;
    camera.fov = width < 600 ? 77 : 62; camera.updateProjectionMatrix(); composer.setSize(width, height);
    ao.setSize(Math.ceil(width * pixelRatio * .65), Math.ceil(height * pixelRatio * .65));
    fxaa.uniforms.resolution.value.set(1 / (width * pixelRatio), 1 / (height * pixelRatio)); requestFrame();
  }
  renderer.domElement.addEventListener('pointerdown', event => {
    if (paused || isPaused() || event.button > 0) return;
    touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    try { renderer.domElement.setPointerCapture(event.pointerId); } catch { /* Safari can reject capture during a fast tab switch. */ }
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, moved: false, multi: touches.size > 1 };
    turnTarget = null; renderer.domElement.style.cursor = 'grabbing';
    clearTimeout(holdTimer);
    if (event.pointerType === 'touch' && touches.size === 1 && !hit(event)) holdTimer = setTimeout(() => {
      if (drag && !drag.moved) { drag.moved = true; onMenu(); }
    }, 700);
  });
  renderer.domElement.addEventListener('pointermove', event => {
    if (paused || isPaused()) return;
    if (touches.has(event.pointerId)) touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (touches.size >= 2) {
      clearTimeout(holdTimer);
      const [a, b] = [...touches.values()]; const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDistance) { const amount = (dist - pinchDistance) * .015; walk(-Math.sin(yaw) * amount, -Math.cos(yaw) * amount); }
      pinchDistance = dist; if (drag) { drag.multi = true; drag.moved = true; }
      highlight(null); requestFrame(); return;
    }
    if (drag && drag.id === event.pointerId) {
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 5) { drag.moved = true; clearTimeout(holdTimer); }
      if (drag.moved) { yaw -= dx * .003; pitch = THREE.MathUtils.clamp(pitch - dy * .0027, -.65, .8); highlight(null); requestFrame(); }
      drag.x = event.clientX; drag.y = event.clientY;
    } else if (event.pointerType !== 'touch') highlight(hit(event));
  });
  renderer.domElement.addEventListener('pointerup', event => {
    clearTimeout(holdTimer);
    touches.delete(event.pointerId);
    if (!paused && !isPaused() && drag && !drag.moved && !drag.multi) {
      const id = hit(event);
      if (event.pointerType === 'touch' && selected !== id) highlight(id);
      else if (id) { highlight(null); onSelect(id); }
      else highlight(null);
    }
    if (!touches.size) { drag = null; pinchDistance = null; }
    renderer.domElement.style.cursor = selected ? 'pointer' : 'grab';
  });
  renderer.domElement.addEventListener('pointercancel', event => { clearTimeout(holdTimer); touches.delete(event.pointerId); drag = null; pinchDistance = null; });
  // Safari may dispatch the final move/up on the window when pointer capture is
  // unavailable. Keep the same drag alive outside the canvas in that case.
  addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId || event.target === renderer.domElement || paused || isPaused()) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 5) { drag.moved = true; clearTimeout(holdTimer); }
    if (drag.moved) { yaw -= dx * .003; pitch = THREE.MathUtils.clamp(pitch - dy * .0027, -.65, .8); highlight(null); requestFrame(); }
    drag.x = event.clientX; drag.y = event.clientY;
  });
  addEventListener('pointerup', event => {
    if (!drag || drag.id !== event.pointerId || event.target === renderer.domElement) return;
    clearTimeout(holdTimer); touches.delete(event.pointerId); drag = null; pinchDistance = null;
    renderer.domElement.style.cursor = selected ? 'pointer' : 'grab';
  });
  renderer.domElement.addEventListener('contextmenu', event => { event.preventDefault(); clearTimeout(holdTimer); if (!paused && !isPaused()) onMenu(); });
  renderer.domElement.addEventListener('pointerleave', event => { if (event.pointerType !== 'touch' && !drag) highlight(null); });
  renderer.domElement.addEventListener('wheel', event => {
    if (paused || isPaused()) return;
    event.preventDefault(); const amount = THREE.MathUtils.clamp(event.deltaY * .009, -1, 1);
    walk(Math.sin(yaw) * amount, Math.cos(yaw) * amount); highlight(null); requestFrame();
  }, { passive: false });
  const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight']);
  const safariKeys = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', arrowup: 'ArrowUp', arrowdown: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight', shift: 'ShiftLeft' };
  addEventListener('keydown', event => {
    const code = movementKeys.has(event.code) ? event.code : safariKeys[String(event.key || '').toLowerCase()];
    if (paused || isPaused() || !code || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault(); keys.add(code); turnTarget = null; requestFrame();
  });
  addEventListener('keyup', event => {
    const code = movementKeys.has(event.code) ? event.code : safariKeys[String(event.key || '').toLowerCase()];
    if (code) keys.delete(code);
  });
  addEventListener('blur', () => { keys.clear(); touches.clear(); drag = null; highlight(null); });
  document.addEventListener('visibilitychange', () => {
    keys.clear();
    if (!document.hidden) { queued = false; lastTime = performance.now(); requestFrame(); }
  });
  addEventListener('pageshow', () => { queued = false; lastTime = performance.now(); requestFrame(); });
  renderer.domElement.addEventListener('webglcontextlost', event => { event.preventDefault(); dead = true; onHover(null); onUnavailable(); });
  renderer.domElement.addEventListener('webglcontextrestored', () => location.reload());
  new ResizeObserver(resize).observe(container);
  scene.updateMatrixWorld(true); renderer.shadowMap.needsUpdate = true; resize();
  render();

  return {
    reset() {
      yaw = initialYaw; pitch = initialPitch; turnTarget = null;
      camera.position.copy(startPosition); targetPosition.copy(startPosition);
      keys.clear(); highlight(null); requestFrame();
    },
    setPaused(value) {
      paused = value;
      if (paused) { clearTimeout(holdTimer); keys.clear(); drag = null; turnTarget = null; touches.clear(); highlight(null); }
      else requestFrame();
    },
    focus(id) {
      if (paused || isPaused()) return;
      const groups = equipment.groups.get(id); if (!groups?.length) return;
      const point = new THREE.Vector3(); groups[0].getWorldPosition(point); point.y += id === 'weight' ? .1 : 1.2;
      const delta = point.sub(camera.position).normalize(); let targetYaw = Math.atan2(-delta.x, -delta.z);
      while (targetYaw - yaw > Math.PI) targetYaw -= Math.PI * 2;
      while (targetYaw - yaw < -Math.PI) targetYaw += Math.PI * 2;
      turnTarget = { yaw: targetYaw, pitch: Math.asin(delta.y) };
      highlight(id); requestFrame();
    },
  };
}
