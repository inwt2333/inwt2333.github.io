import * as THREE from '../vendor/three/three.module.js';

let activeMove;
let renderer;

export function cancelMove() {
    activeMove?.();
}

function drawCover(binding, image) {
    const canvas = document.createElement('canvas');
    canvas.width = 448;
    canvas.height = 640;
    const ink = canvas.getContext('2d');
    ink.fillStyle = binding.color;
    ink.fillRect(0, 0, 448, 640);
    const light = ink.createLinearGradient(0, 0, 448, 640);
    light.addColorStop(0, '#e5bd7755');
    light.addColorStop(.45, '#29221900');
    light.addColorStop(1, '#100c0b81');
    ink.fillStyle = light;
    ink.fillRect(0, 0, 448, 640);
    ink.strokeStyle = '#d5a861';
    ink.strokeRect(20, 20, 408, 600);
    ink.strokeStyle = '#d5a86183';
    ink.strokeRect(25, 25, 398, 590);
    ink.textAlign = 'center';
    ink.fillStyle = '#ffe6b2';
    ink.font = '16px Georgia';
    ink.fillText('INWT   /   VOL. ' + String(binding.number).padStart(2, '0'), 224, 76);
    if (image?.naturalWidth) {
        const scale = Math.min(352 / image.naturalWidth, 254 / image.naturalHeight);
        const width = image.naturalWidth * scale;
        const height = image.naturalHeight * scale;
        ink.drawImage(image, (448 - width) / 2, 254 - height / 2, width, height);
    } else {
        ink.strokeStyle = '#ffe6b2b0';
        [26, 46, 76].forEach(radius => {
            ink.beginPath();
            ink.arc(224, 246, radius, 0, Math.PI * 2);
            ink.stroke();
        });
    }
    ink.font = '600 36px "Noto Serif SC", "Songti SC", serif';
    const title = Array.from(binding.title);
    for (let offset = 0; offset < title.length; offset += 9) {
        ink.fillText(title.slice(offset, offset + 9).join(''), 224, 422 + offset / 9 * 50, 355);
    }
    ink.font = '19px Georgia';
    ink.fillText(binding.date, 224, 561);
    ink.beginPath();
    ink.moveTo(148, 532);
    ink.lineTo(300, 532);
    ink.stroke();
    return canvas;
}

function makeBook(rect, binding, cover) {
    const height = rect.height;
    const width = height * .70;
    const thickness = rect.width;
    const group = new THREE.Group();
    const disposable = [];
    const makeMaterial = options => {
        const material = new THREE.MeshStandardMaterial({roughness: .93, ...options});
        disposable.push(material);
        return material;
    };
    function box(w, h, d, material, x, y, z) {
        const geometry = new THREE.BoxGeometry(w, h, d);
        disposable.push(geometry);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        group.add(mesh);
    }
    function texture(canvas) {
        const result = new THREE.CanvasTexture(canvas);
        result.colorSpace = THREE.SRGBColorSpace;
        disposable.push(result);
        return result;
    }
    const spine = document.createElement('canvas');
    spine.width = 192;
    spine.height = 720;
    const ctx = spine.getContext('2d');
    ctx.fillStyle = binding.color;
    ctx.fillRect(0, 0, 192, 720);
    const shade = ctx.createLinearGradient(0, 0, 192, 0);
    shade.addColorStop(0, '#0707049a');
    shade.addColorStop(.22, '#e3bf8569');
    shade.addColorStop(.76, '#14100900');
    shade.addColorStop(1, '#0806039c');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 192, 720);
    ctx.strokeStyle = '#e9c57b99';
    ctx.lineWidth = 2;
    ctx.strokeRect(17, 20, 158, 680);
    ctx.fillStyle = '#f6e6bf';
    ctx.textAlign = 'center';
    ctx.font = '600 44px "Noto Serif SC", "Songti SC", serif';
    const title = Array.from(binding.title);
    const line = Math.min(46, 465 / title.length);
    title.forEach((char, i) => ctx.fillText(char, 96, 365 - (title.length - 1) * line / 2 + line * i));
    ctx.font = '26px Georgia';
    ctx.fillText(String(binding.number).padStart(2, '0'), 96, 650);

    const paper = document.createElement('canvas');
    paper.width = 64;
    paper.height = 128;
    const page = paper.getContext('2d');
    page.fillStyle = '#e8dabb';
    page.fillRect(0, 0, 64, 128);
    for (let i = 1; i < 128; i += 2) {
        page.fillStyle = i % 7 < 4 ? '#9f835852' : '#fff1d775';
        page.fillRect(0, i, 64, 1);
    }
    const cloth = makeMaterial({color: binding.color});
    const printed = makeMaterial({map: texture(cover)});
    const stamped = makeMaterial({map: texture(spine)});
    const paperMaterial = makeMaterial({map: texture(paper)});
    const board = Math.max(2, thickness * .065);
    box(width - board * 2.5, height - board * 3, thickness - board * 2, paperMaterial, 0, 0, 0);
    box(width, height, board, [cloth, cloth, cloth, cloth, printed, cloth], 0, 0, (thickness - board) / 2);
    box(width, height, board, cloth, 0, 0, -(thickness - board) / 2);
    box(board, height, thickness, [cloth, stamped, cloth, cloth, cloth, cloth], -(width - board) / 2, 0, 0);
    return {group, width, dispose: () => disposable.forEach(item => item.dispose())};
}

function loadArt(markup) {
    const asset = document.createElement('template');
    asset.innerHTML = markup;
    const svg = asset.content.querySelector('svg');
    if (!svg) return Promise.resolve(null);
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svg.setAttribute('width', '320');
    svg.setAttribute('height', '232');
    const image = new Image();
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
    return image.decode().then(() => image, () => null);
}

export async function moveBook(rect, binding, reverse) {
    cancelMove();
    const viewportWidth = innerWidth;
    const viewportHeight = innerHeight;
    const shade = document.createElement('div');
    const stage = document.createElement('div');
    shade.className = 'book-extraction-shade';
    stage.className = 'book-extraction';
    stage.setAttribute('aria-hidden', 'true');
    const cover = drawCover(binding);
    let animation;
    let frame;
    let model;
    let stop;
    const finished = new Promise(resolve => { stop = resolve; });
    const end = () => {
        cancelAnimationFrame(frame);
        stage.remove();
        shade.remove();
        model?.dispose();
        if (activeMove === end) activeMove = null;
        stop();
    };
    activeMove = end;
    document.body.append(shade, stage);

    try {
        renderer ??= new THREE.WebGLRenderer({alpha: true, antialias: true});
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
        renderer.setSize(viewportWidth, viewportHeight);
        renderer.setClearColor(0, 0);
        stage.appendChild(renderer.domElement);
        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(0, viewportWidth, 0, -viewportHeight, 1, 3000);
        camera.position.z = 1150;
        scene.add(new THREE.HemisphereLight(0xffefd2, 0x695340, 2.0));
        const light = new THREE.DirectionalLight(0xffedce, 1.7);
        light.position.set(-170, 280, 330);
        scene.add(light);
        model = makeBook(rect, binding, cover);
        scene.add(model.group);
        const initialArt = await Promise.race([loadArt(binding.art), finished]);
        if (activeMove !== end) return finished;
        if (initialArt) {
            model.dispose();
            scene.remove(model.group);
            model = makeBook(rect, binding, drawCover(binding, initialArt));
            scene.add(model.group);
        }
        animation = value => {
            const turn = THREE.MathUtils.smoothstep(value, .15, .81);
            const shift = THREE.MathUtils.smoothstep(value, .1, .94);
            const tilt = Math.sin(Math.PI * value);
            const scale = THREE.MathUtils.lerp(1, Math.min(viewportHeight * .58 / rect.height, viewportWidth * .66 / model.width), shift);
            const x = THREE.MathUtils.lerp(rect.left + rect.width / 2, viewportWidth / 2, shift);
            const y = THREE.MathUtils.lerp(rect.top + rect.height / 2, viewportHeight / 2, shift);
            const angle = Math.PI / 2 * (1 - turn);
            model.group.rotation.set(tilt * -.16, angle, tilt * -.11);
            model.group.position.set(x + Math.cos(angle) * (1 - turn) * model.width / 2 * scale, -y + tilt * 20, 0);
            model.group.scale.setScalar(scale);
            renderer.render(scene, camera);
        };
    } catch (_) {
        cover.className = 'extraction-fallback';
        stage.replaceChildren(cover);
        const height = Math.min(viewportHeight * .58, viewportWidth * .93);
        const width = height * .7;
        Object.assign(cover.style, {width: width + 'px', height: height + 'px', padding: '0', left: -width / 2 + 'px', top: -height / 2 + 'px'});
        animation = value => {
            const t = value * value * (3 - 2 * value);
            const scale = rect.height / height * (1 - t) + t;
            const angle = 76 * (1 - t);
            const x = (rect.left + rect.width / 2) * (1 - t) + viewportWidth / 2 * t;
            const y = (rect.top + rect.height / 2) * (1 - t) + viewportHeight / 2 * t;
            cover.style.transform = 'translate(' + x + 'px,' + y + 'px) perspective(750px) rotateY(' + angle + 'deg) scale(' + scale + ')';
        };
    }
    const start = performance.now();
    const duration = reverse ? 490 : 670;
    function update(now) {
        if (activeMove !== end) return;
        const progress = Math.min(Math.max((now - start) / duration, 0), 1);
        const value = reverse ? 1 - progress : progress;
        shade.style.opacity = String(THREE.MathUtils.smoothstep(value, .12, .85));
        stage.style.opacity = String(1 - .9 * Math.pow(value, 9));
        try { animation(value); } catch (_) { end(); return; }
        if (progress < 1) frame = requestAnimationFrame(update);
        else end();
    }
    update(start);
    return finished;
}
