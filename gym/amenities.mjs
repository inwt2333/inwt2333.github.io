import * as THREE from 'three';
import { publishedEntries } from './data.mjs?v=journal-nov18';

const halfPi = Math.PI / 2;
const sides = [-1, 1];
const alongX = [0, 0, halfPi];
const digits = value => String(value).padStart(2, '0');

function print(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  function redraw(data) {
    ctx.save();
    paint(ctx, data);
    ctx.restore();
    map.needsUpdate = true;
  }
  redraw();
  return { material, redraw };
}

function label(ctx, text, x, y, font, color, align = 'center') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function arc(ctx, x, y, radius, color, width, start = 0, end = 2 * Math.PI) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, radius, start, end);
  ctx.stroke();
}

function runDisplay(ctx) {
  ctx.fillStyle = '#0a161d';
  ctx.fillRect(0, 0, 640, 320);
  const white = '#f2f9f6', mint = '#6ee3c6', gold = '#ffbb64';
  label(ctx, 'QUICK START', 22, 26, 'bold 17px sans-serif', mint, 'left');
  label(ctx, '00:00', 618, 26, 'bold 24px monospace', white, 'right');
  ctx.fillStyle = '#30424b';
  ctx.fillRect(22, 47, 596, 2);
  ctx.lineCap = 'round';
  for (const [x, title, value, unit, color] of [
    [117, 'DISTANCE', '0.00', 'km', mint],
    [320, 'SPEED', '0.0', 'km/h', gold],
    [523, 'ENERGY', '0', 'kcal', mint],
  ]) {
    arc(ctx, x, 163, 82, '#24404a', 9, Math.PI * .76, Math.PI * 2.24);
    arc(ctx, x, 163, 82, color, 9, Math.PI * .76, Math.PI * .9);
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI * (.76 + i * 1.48 / 24);
      ctx.fillStyle = i % 4 ? '#4a646e' : white;
      ctx.fillRect(x + 70 * Math.cos(a) - 1, 162 + 70 * Math.sin(a), 2, 3);
    }
    label(ctx, title, x, 133, 'bold 15px sans-serif', color);
    label(ctx, value, x, 170, 'bold 49px sans-serif', white);
    label(ctx, unit, x, 208, '18px sans-serif', '#a1b6bd');
  }
  for (let i = 0; i < 60; i++) {
    const height = 7 + (i % 15) * 2.5;
    ctx.fillStyle = i % 15 < 10 ? '#477e81' : gold;
    ctx.fillRect(22 + i * 10, 298 - height, 7, height);
  }
}

function scaleDisplay(ctx) {
  ctx.fillStyle = '#0b1921';
  ctx.fillRect(0, 0, 384, 240);
  label(ctx, 'BODY MASS', 192, 32, 'bold 19px sans-serif', '#98b3c0');
  label(ctx, '0.0', 178, 112, 'bold 104px sans-serif', '#f0fffd');
  label(ctx, 'kg', 266, 132, 'bold 27px sans-serif', '#8fe7d1', 'left');
  for (let i = -15; i <= 15; i++) {
    ctx.fillStyle = i ? '#7596a2' : '#fdb65b';
    ctx.fillRect(190 + 10 * i, 174, 4, i % 5 ? 6 : 13);
  }
  label(ctx, 'READY', 192, 213, 'bold 18px sans-serif', '#8fe7d1');
}

function calendarPage(ctx, entries = publishedEntries) {
  // Shift the clock once, then use UTC for both weekday and month boundaries.
  const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  const [year, month] = today.split('-').map(Number);
  const first = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const rows = Math.ceil((first + days) / 7);
  const trained = new Set(entries.map(entry => entry.date));
  const paper = '#f5f0e2', ink = '#202e30', green = '#236d5b', red = '#b44931';
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 800, 900);
  ctx.fillStyle = red;
  ctx.fillRect(0, 0, 800, 225);
  label(ctx, digits(month), 47, 138, 'bold 166px Georgia, serif', paper, 'left');
  label(ctx, '训练日历', 754, 103, 'bold 42px sans-serif', paper, 'right');
  label(ctx, 'TRAINING LOG   /   ' + year, 754, 168, 'bold 24px sans-serif', paper, 'right');
  ['一', '二', '三', '四', '五', '六', '日'].forEach((day, i) => {
    label(ctx, day, 100 + i * 100, 272, 'bold 28px sans-serif', i < 5 ? ink : red);
  });
  ctx.fillStyle = '#bcb6a9';
  for (const y of [310, 806]) ctx.fillRect(50, y, 700, 2);
  for (let day = 1; day <= days; day++) {
    const index = first + day - 1;
    const date = today.slice(0, 8) + digits(day);
    const x = 100 + (index % 7) * 100, y = 558 + (Math.floor(index / 7) - (rows - 1) / 2) * (480 / rows);
    const active = trained.has(date);
    if (active) arc(ctx, x, y, 15, green, 30);
    if (today === date) arc(ctx, x, y, 35, red, 6);
    label(ctx, day, x, y + 2, 'bold 35px sans-serif', active ? paper : ink);
  }
  arc(ctx, 66, 852, 6, green, 12);
  label(ctx, '训练日', 94, 853, 'bold 25px sans-serif', ink, 'left');
  arc(ctx, 236, 852, 11, red, 4);
  label(ctx, '今天', 264, 853, 'bold 25px sans-serif', ink, 'left');
  label(ctx, 'UTC+8', 750, 853, 'bold 22px sans-serif', ink, 'right');
}

// A section in (z, y) swept across the machine. Keep the same position,
// normal and UV attributes as the standard primitives for static batching.
function sidePanel(points, width, bevel) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(-z, y)));
  return new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2,
  }).translate(0, 0, bevel - width / 2).rotateY(halfPi);
}

export function buildAmenities(station, helpers, m) {
  const { box, mesh, tube, frame, cylinder, bolt, cable } = helpers;
  const monitor = print(640, 320, runDisplay);
  const scale = print(384, 240, scaleDisplay);
  const page = print(800, 900, calendarPage);
  const paper = new THREE.MeshStandardMaterial({ color: '#eee7d2', roughness: .92 });
  const stop = new THREE.MeshStandardMaterial({ color: '#d93822', roughness: .36 });
  function face(group, width, height, z, print) {
    const display = mesh(group, new THREE.PlaneGeometry(width, height), print.material, [0, 0, z]);
    display.castShadow = display.receiveShadow = false;
  }

  const height = z => .216 + .151 * (z - .18) ** 2;
  const sweep = (offset, length = 1) => Array.from({ length: 17 }, (_, i) => {
    const z = (i / 8 - 1) * length;
    return [z, height(z) + offset];
  });
  const bed = sidePanel([...sweep(-.023, .98), [.98, .09], [-.98, .09]], .655, .006);
  const casing = sidePanel([
    ...sweep(.008), [1.058, .292], [1.084, .241], [1.084, .153], [1.047, .101],
    [.96, .061], [-.943, .061], [-1.051, .112], [-1.084, .198], [-1.084, .33], [-1.059, .397],
  ], .134, .012);
  const step = sidePanel([...sweep(.031, .96), ...sweep(.016, .96).reverse()], .095, .003);
  const trim = sidePanel([...sweep(-.033), ...sweep(-.043).reverse()], .007, .001);
  const mast = sidePanel([
    [-.965, .247], [-.9, .74], [-.817, 1.138], [-.786, 1.243], [-.733, 1.278],
    [-.639, 1.278], [-.689, 1.148], [-.717, .932], [-.715, .72], [-.667, .491],
    [-.555, .254], [-.604, .18], [-.826, .147],
  ], .072, .013);
  const accent = sidePanel([
    [-.891, .357], [-.825, .82], [-.752, 1.158], [-.759, .895], [-.772, .698], [-.76, .426],
  ], .008, .003);

  function treadmill(g) {
    mesh(g, bed, m.frame);
    for (let i = 0; i < 56; i++) {
      const z = (i - 27.5) / 28;
      const slope = Math.atan(.302 * (z - .18));
      box(g, [.65, .028, .033 / Math.cos(slope)], [0, height(z) - .014, z], m.rubber, 0, [-slope, 0, 0]);
    }
    for (const s of sides) {
      const x = s * .398;
      mesh(g, casing, m.shell, [x, 0, 0]);
      mesh(g, step, m.rubber, [x, 0, 0]);
      mesh(g, trim, m.brass, [s * .467, 0, 0]);
      cylinder(g, .083, .66, [0, height(s) - .084, s * .982], m.rubber, alongX);
      for (const end of sides) {
        const z = end * .86;
        cylinder(g, .058, .044, [x, .022, z], m.rubber, null, .054, 16);
        cylinder(g, .036, .035, [x, .052, z], m.steel, null, .036, 12);
        const y = height(end) - .084;
        cylinder(g, .053, .009, [s * .466, y, end * .982], m.frame, alongX);
        bolt(g, [s * .469, y, end * .982], 'x', .018);
      }
      const post = s * .47;
      mesh(g, mast, m.frame, [post, 0, 0]);
      mesh(g, accent, m.frameLight, [s * .507, 0, 0]);
      for (const z of [-.64, -.86]) bolt(g, [s * .503, .241, z], 'x', .016);
      const rail = new THREE.CatmullRomCurve3([
        [post, 1.228, -.729], [post, 1.297, -.688], [post, 1.313, -.56],
        [post, 1.28, -.18], [post, 1.232, .134], [post, 1.197, .218], [post, 1.158, .249],
      ].map(p => new THREE.Vector3(...p)));
      mesh(g, new THREE.TubeGeometry(rail, 20, .033, 12), m.rubber);
      tube(g, rail.getPoint(.92).toArray(), rail.getPoint(.96).toArray(), .034, m.brass);
      tube(g, rail.getPoint(.96).toArray(), rail.getPoint(1).toArray(), .033, m.frame);
      tube(g, [post, 1.27, -.675], [s * .346, 1.27, -.675], .034, m.frameLight);
      tube(g, [s * .33, 1.238, -.616], [s * .22, 1.212, -.442], .024, m.rubber);
      tube(g, [s * .301, 1.231, -.57], [s * .258, 1.221, -.502], .025, m.chrome);
    }
    box(g, [.84, .085, .205], [0, 1.259, -.674], m.shell, .04);
    for (const x of [-.331, .331]) {
      cylinder(g, .069, .014, [x, 1.304, -.674], m.frameLight);
      cylinder(g, .059, .012, [x, 1.308, -.674], m.rubber);
    }
    frame(g, [0, 1.261, -.714], [0, 1.51, -.874], .124, .07, m.frame);
    const panel = box(g, [.55, .303, .064], [0, 1.501, -.823], m.shell, .029, [-.4, 0, 0]);
    box(panel, [.527, .276, .012], [0, 0, .033], m.plastic, .005);
    face(panel, .484, .242, .04, monitor);
    for (let i = -6; i <= 6; i++) {
      box(panel, [.012, .055, .004], [i * .025, .077, -.032], m.frame, 0);
    }
    const controls = box(g, [.379, .062, .125], [0, 1.271, -.562], m.frame, .023, [-.26, 0, 0]);
    for (const s of sides) {
      for (const x of [.081, .139]) {
        cylinder(controls, .02, .01, [x * s, .034, 0], m.frameLight, null, .018, 16);
        box(controls, [.018, .002, .003], [x * s, .039, 0], m.plastic, 0);
      }
      box(controls, [.003, .002, .018], [.139 * s, .039, 0], m.plastic, 0);
    }
    cylinder(controls, .046, .009, [0, .033, 0], m.brass);
    cylinder(controls, .035, .022, [0, .045, 0], stop, null, .039);
    cable(g, [[0, 1.295, -.489], [.006, 1.235, -.451], [.012, 1.072, -.458]], .0035);
    box(g, [.025, .044, .013], [.012, 1.065, -.458], stop, .005);
  }

  function calendar(g) {
    // Fluted oak pedestal, with a recessed toe and a brass lip under the top.
    cylinder(g, .313, .064, [0, .032, 0], m.frame, null, .304, 40);
    cylinder(g, .301, .016, [0, .072, 0], m.brass, null, .297, 40);
    cylinder(g, .262, .764, [0, .458, 0], m.timber, null, .262, 40);
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 16;
      cylinder(g, .023, .75, [.266 * Math.sin(a), .455, .266 * Math.cos(a)], m.timber, null, .023, 10);
    }
    cylinder(g, .294, .032, [0, .842, 0], m.frame, null, .3, 40);
    box(g, [.848, .016, .665], [0, .865, 0], m.brass, .007);
    box(g, [.86, .052, .68], [0, .895, 0], m.timber, .024);
    box(g, [.751, .012, .5], [0, .925, 0], m.upholsteryWarm, .005);

    for (const x of [-.23, .23]) {
      frame(g, [x, .934, .166], [x, 1.568, -.103], .024, .024, m.brass);
      frame(g, [x, .934, -.216], [x, 1.568, -.103], .024, .024, m.brass);
      frame(g, [x, .94, -.216], [x, .94, .166], .024, .024, m.brass);
    }
    const board = box(g, [.716, .778, .025], [0, 1.303, .035], m.upholsteryWarm, .011, [-.32, 0, 0]);
    box(board, [.682, .739, .009], [0, -.005, .016], m.brass, .004);
    for (let i = 0; i < 3; i++) {
      box(board, [.65, .729, .006], [0, -.008 + i * .004, .024 + i * .006], paper, .002);
    }
    face(board, .644, .7245, .04, page);
    const ring = new THREE.TorusGeometry(.046, .005, 6, 20);
    for (const x of [-.239, -.184, -.129, .129, .184, .239]) {
      cylinder(board, .011, .003, [x, .334, .04], m.frame, [halfPi, 0, 0], .011, 12);
      mesh(board, ring, m.brass, [x, .37, .013], [0, halfPi, 0]);
    }
  }

  function weighIn(g) {
    box(g, [.574, .061, .717], [0, .048, 0], m.frameLight, .028);
    box(g, [.548, .023, .683], [0, .087, 0], m.plastic, .011);
    box(g, [.523, .008, .656], [0, .1, 0], m.frame, .003);
    for (const s of sides) {
      for (const z of [-.268, .268]) {
        cylinder(g, .038, .025, [s * .224, .0125, z], m.rubber, null, .038, 14);
      }
      const foot = new THREE.Group();
      foot.position.set(.127 * s, .105, .068);
      foot.rotation.y = -.092 * s;
      g.add(foot);
      box(foot, [.155, .006, .384], [0, 0, 0], m.rubber, .002);
      for (const [z, xSize, zSize] of [[-.096, .126, .154], [.113, .101, .117]]) {
        const electrode = cylinder(foot, 1, .005, [0, .005, z], m.chrome);
        electrode.scale.set(xSize / 2, 1, zSize / 2);
      }
      for (let i = 0; i < 4; i++) {
        box(foot, [.082, .003, .004], [0, .004, -.003 + i * .013], m.frameLight, 0);
      }
    }
    box(g, [.203, .101, .143], [0, .137, -.27], m.shell, .027);
    frame(g, [0, .162, -.277], [0, 1.251, -.34], .116, .083, m.shell);
    frame(g, [0, .17, -.233], [0, 1.22, -.295], .052, .011, m.frameLight);
    box(g, [.295, .076, .118], [0, 1.029, -.316], m.frame, .031);
    for (const s of sides) {
      const x = s * .249;
      tube(g, [s * .122, 1.029, -.318], [x, 1.031, -.258], .02, m.frameLight);
      frame(g, [x, 1.031, -.276], [x, 1.031, -.199], .056, .04, m.shell);
      const grip = t => [x, 1.031 + t, -.204 - .22 * t];
      tube(g, grip(-.131), grip(.131), .023, m.rubber);
      for (const end of sides) {
        tube(g, grip(.009 * end), grip(.093 * end), .024, m.chrome);
        tube(g, grip(.099 * end), grip(.106 * end), .025, m.brass);
      }
      cable(g, [grip(-.126), [x, .779, -.17], [s * .191, .707, -.202], [s * .058, .844, -.317]], .004);
    }
    const panel = box(g, [.361, .247, .061], [0, 1.291, -.292], m.frameLight, .029, [-.618, 0, 0]);
    box(panel, [.347, .233, .02], [0, 0, .032], m.plastic, .009);
    face(panel, .303, .1894, .043, scale);
    box(panel, [.045, .003, .002], [0, -.105, .043], m.ledWhite, 0);
  }

  station('cardio', [0, 0, 0], treadmill);
  station('cardio', [0, 0, 0], treadmill);
  station('calendar', [0, 0, 0], calendar);
  station('weight', [0, 0, 0], weighIn);
  return page.redraw;
}
