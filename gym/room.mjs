import * as THREE from 'three';
import { Reflector } from '../assets/vendor/three/addons/objects/Reflector.js';
import { createMaterials } from './materials.mjs?v=terrace-1';
import { createEquipment } from './equipment.mjs?v=terrace-1';
import { buildTerrace } from './terrace.mjs?v=terrace-1';

export function createRoom({ container, onHover, onSelect, onMenu, onUnavailable, isPaused, entries }) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  // Software WebGL backends can expose full WebGL2 while rasterizing every
  // mirror and depth pass on the CPU. Keep the physical materials and input.
  const gl = renderer.getContext();
  const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
  const software = debugInfo && /swiftshader|llvmpipe|software rasterizer|basic render driver|warp/i.test(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL));
  const pixelRatio = Math.min(devicePixelRatio, software ? 1 : coarse ? 1.5 : 1.75);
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
  scene.background = new THREE.Color('#a7c5d8');
  scene.fog = new THREE.Fog('#d5e1ea', 16, 135);
  const camera = new THREE.PerspectiveCamera(65, 1, .08, 180);
  camera.rotation.order = 'YXZ';
  const startPosition = new THREE.Vector3(1.47, 1.55, 5.31);
  const startLook = new THREE.Vector3(-1.35, 1.04, -1.7);
  const direction = startLook.clone().sub(startPosition).normalize();
  const initialYaw = Math.atan2(-direction.x, -direction.z);
  const initialPitch = Math.asin(direction.y);
  let yaw = initialYaw, pitch = initialPitch;
  camera.position.copy(startPosition);
  camera.rotation.set(pitch, yaw, 0);


  let selected = null, paused = false, queued = false, moving = false;
  let turnTarget = null, lastTime = 0;
  const keys = new Set(), touches = new Map();
  let drag = null, pinchDistance = null, dead = false, holdTimer = null;
  const targetPosition = camera.position.clone();
  const m = createMaterials(renderer, requestFrame);
  const equipment = createEquipment(scene, m);
  const { obstacles, occluders, mirrorPos } = buildTerrace(scene, equipment, m, requestFrame);
  const mirror = new Reflector(new THREE.PlaneGeometry(6,3.06), {
    textureWidth: coarse || software ? 512 : 1024, textureHeight: coarse || software ? 320 : 640,
    color: 0xb5babd, clipBias: .003, multisample: 0,
  });
  mirror.position.fromArray(mirrorPos);
  mirror.rotation.y = -Math.PI / 2;
  scene.add(mirror);

  const daylight = new THREE.HemisphereLight('#ddeafc','#d6b79b',.81);
  const sun = new THREE.DirectionalLight('#ffe1b7',2.65);
  sun.position.set(-12,10.6,-23);
  sun.castShadow = true;
  const size = coarse || software ? 1536 : 3072;
  sun.shadow.mapSize.set(size,size);
  Object.assign(sun.shadow.camera,{ left:-11.2,right:11.2,top:7,bottom:-5,near:1,far:45 });
  sun.shadow.normalBias = .014;
  sun.shadow.bias = -.00012;
  const fill = new THREE.DirectionalLight('#ffe8cc',.56);
  fill.position.set(7,9,4);
  scene.add(daylight,sun,sun.target,fill);

  // Pre-filtered CubeUV radiance: the same shader runs before the atlas arrives.
  const neutral = document.createElement('canvas');
  neutral.width = 384;
  neutral.height = 512;
  const ctx = neutral.getContext('2d');
  ctx.fillStyle = '#303033';
  ctx.fillRect(0,0,384,512);
  const probe = new THREE.CanvasTexture(neutral,THREE.CubeUVReflectionMapping);
  probe.minFilter = THREE.LinearFilter;
  probe.generateMipmaps = false;
  probe.flipY = false;
  probe.colorSpace = THREE.SRGBColorSpace;
  scene.environment = probe;
  scene.environmentIntensity = 3.2;
  new THREE.ImageLoader().load('textures/radiance.webp', image => {
    probe.image = image;
    probe.needsUpdate = true;
    scene.environmentIntensity = 6.1;
    requestFrame();
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const selectable = [];
  for (const list of equipment.groups.values()) for (const group of list) selectable.push(...group.children);
  const collisionBounds = [...equipment.obstacles, ...obstacles].map(o => ({
    ...o, cos: Math.cos(o.yaw || 0), sin: Math.sin(o.yaw || 0),
  }));
  const highlights = new Map();
  function tint(id, enabled) {
    for (const group of equipment.groups.get(id) || []) for (const part of group.children) {
      const base = part.userData.base || part.material;
      if (!base.emissive) continue;
      if (!highlights.has(base)) {
        const lit = base.clone();
        lit.emissive.set('#926637');
        lit.emissiveIntensity = .44;
        highlights.set(base,lit);
      }
      part.userData.base = base;
      part.material = enabled ? highlights.get(base) : base;
    }
  }
  function highlight(id) {
    if (id === selected) return;
    tint(selected,false);
    selected = id;
    tint(id,true);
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
    if (x < -7.67 || x > 7.67 || z < -7.02 || z > 7.02) return false;
    return !collisionBounds.some(o => {
      const u = x-o.x, v = z-o.z;
      return Math.abs(u*o.cos-v*o.sin) < o.w+.22 && Math.abs(u*o.sin+v*o.cos) < o.d+.22;
    });
  }
  function walk(dx, dz) {
    const steps = Math.ceil(Math.hypot(dx,dz)/.12);
    for (let i=0; i<steps; i++) {
      const x = targetPosition.x + dx/steps, z = targetPosition.z + dz/steps;
      if (canWalk(x, targetPosition.z)) targetPosition.x = x;
      if (canWalk(targetPosition.x, z)) targetPosition.z = z;
    }
  }
  function requestFrame() {
    if (queued || dead || document.hidden) return;
    queued = true; requestAnimationFrame(frame);
  }
  const frustum = new THREE.Frustum(), projection = new THREE.Matrix4();
  const mirrorBounds = new THREE.Box3().setFromObject(mirror);
  function render() {
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    mirror.visible = frustum.intersectsBox(mirrorBounds);
    renderer.render(scene, camera);
  }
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
    if (moving) requestFrame();
  }
  let previousWidth = 0, previousHeight = 0;
  function resize() {
    const width = container.clientWidth, height = container.clientHeight;
    if (!width || !height || (width === previousWidth && height === previousHeight)) return;
    previousWidth = width;
    previousHeight = height;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.fov = width < 600 ? 88 : 60;
    camera.updateProjectionMatrix();
    if (lastTime) requestFrame();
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
      if (drag.moved) { yaw -= dx * .003; pitch = THREE.MathUtils.clamp(pitch - dy * .0027, -1.18, .8); highlight(null); requestFrame(); }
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
    if (drag.moved) { yaw -= dx * .003; pitch = THREE.MathUtils.clamp(pitch - dy * .0027, -1.18, .8); highlight(null); requestFrame(); }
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
    if (!document.hidden) { lastTime = performance.now(); updateCalendar(); }
  });
  addEventListener('pageshow', event => { if (event.persisted) updateCalendar(); });
  renderer.domElement.addEventListener('webglcontextlost', event => { event.preventDefault(); dead = true; onHover(null); onUnavailable(); });
  renderer.domElement.addEventListener('webglcontextrestored', () => location.reload());
  let rollover;
  function updateCalendar(redraw = true) {
    equipment.refreshCalendar(entries());
    clearTimeout(rollover);
    const day = 86400000;
    rollover = setTimeout(updateCalendar, day - (Date.now() + 8*3600000) % day + 100);
    if (redraw) requestFrame();
  }
  updateCalendar(false);
  new ResizeObserver(resize).observe(container);
  scene.updateMatrixWorld(true); renderer.shadowMap.needsUpdate = true; resize();
  lastTime = performance.now();
  render();

  return {
    reset() {
      yaw = initialYaw; pitch = initialPitch; turnTarget = null;
      camera.position.copy(startPosition); targetPosition.copy(startPosition);
      keys.clear(); highlight(null); requestFrame();
    },
    updateCalendar,
    setPaused(value) {
      if (paused === value) return;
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
