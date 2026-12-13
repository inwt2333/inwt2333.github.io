// Run with the local site served at GYM_TEST_URL. Bakes the static terrace
// with the real renderer; no capture code or readbacks run on the live site.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');

async function capture() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:640,height:400}});
    await page.route('**/room.mjs*',async route => {
      const response = await route.fetch();
      const source = (await response.text()).replace('  const raycaster =',
        '  window.bake = { THREE, renderer, scene, m, mirror, equipment, probe };\n  const raycaster =');
      await route.fulfill({response,body:source});
    });
    await page.goto(process.env.GYM_TEST_URL || 'http://127.0.0.1:8198/gym/',{waitUntil:'networkidle'});
    await page.waitForFunction(()=>window.bake);
    const images = await page.evaluate(() => {
      const { THREE, renderer, scene, m, mirror, equipment, probe } = window.bake;
      const canvas = size => {
        const el = document.createElement('canvas');
        el.width=el.height=size;
        return el.getContext('2d');
      };
      // Start each capture from a neutral gray environment, even when re-baking.
      const grey=canvas(384);
      grey.canvas.height=512;
      grey.fillStyle='#434347';
      grey.fillRect(0,0,384,512);
      probe.image=grey.canvas;
      probe.needsUpdate=true;
      scene.environmentIntensity=3.2;
      mirror.visible=false;
      m.led.color.multiplyScalar(9);
      m.ledWhite.color.multiplyScalar(9);
      scene.traverse(o=>{
        if (o.material?.blending===THREE.MultiplyBlending) o.visible=false;
        if (o.geometry?.type==='CylinderGeometry' && o.geometry.parameters.radiusTop===52) o.material.color.multiplyScalar(5);
      });
      const gen=new THREE.PMREMGenerator(renderer);
      const atlas=gen.fromScene(scene,0,.08,110,{size:128,position:new THREE.Vector3(.1,1.48,.74)});
      const data=new Uint16Array(384*512*4);
      renderer.readRenderTargetPixels(atlas,0,0,384,512,data);
      const ctx=canvas(384);
      ctx.canvas.height=512;
      const pixels=ctx.createImageData(384,512);
      for (let i=0;i<data.length;i++) {
        const linear=THREE.DataUtils.fromHalfFloat(data[i])/8;
        pixels.data[i]=i%4===3 ? 255 : 255*THREE.ColorManagement.workingToColorSpace(
          new THREE.Color(linear,linear,linear), THREE.SRGBColorSpace).r;
      }
      ctx.putImageData(pixels,0,0);

      // Height above floor from below. Blur several height bands to simulate
      // larger penumbras for more distant objects while keeping feet sharp.
      const n=1024;
      const camera=new THREE.OrthographicCamera(-8.4,8.4,8.4,-8.4,.01,4);
      camera.position.set(0,-1,0);
      camera.up.set(0,0,1);
      camera.lookAt(0,0,0);
      scene.background=new THREE.Color(0xffffff);
      scene.traverse(o=>{
        if (o.isMesh) o.visible=!!o.userData.station || o.material===m.pot;
      });
      scene.overrideMaterial=new THREE.ShaderMaterial({
        side:THREE.DoubleSide,
        vertexShader:'varying float h; void main(){vec4 p=modelMatrix*vec4(position,1.);h=p.y;gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader:'varying float h; void main(){gl_FragColor=vec4(vec3(clamp(h,0.,1.)),1.);}',
      });
      const target=new THREE.WebGLRenderTarget(n,n);
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);
      const depth=new Uint8Array(n*n*4);
      renderer.readRenderTargetPixels(target,0,0,n,n,depth);
      const shade=canvas(n), band=canvas(n);
      shade.fillStyle='#fff';
      shade.fillRect(0,0,n,n);
      for(const [height,radius,opacity] of [[.95,19,.54],[.42,8,.51],[.16,3,.64],[.065,1,.74]]) {
        const layer=band.createImageData(n,n);
        for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
          const h=depth[4*((n-1-j)*n+i)]/255;
          layer.data[4*(j*n+i)+3]=h<height ? 255 : 0;
        }
        band.putImageData(layer,0,0);
        shade.filter='blur('+radius+'px)';
        shade.globalAlpha=opacity;
        shade.drawImage(band.canvas,0,0);
      }
      return {
        radiance:ctx.canvas.toDataURL('image/webp',.94),
        contact:shade.canvas.toDataURL('image/webp',.94),
        positions:equipment.obstacles,
      };
    });
    for(const name of ['radiance','contact']) {
      const bytes=Buffer.from(images[name].split(',')[1],'base64');
      fs.writeFileSync(path.join(__dirname,'../gym/textures',name+'.webp'),bytes);
      console.log(name,bytes.length);
    }
    console.table(images.positions);
  } finally { await browser.close(); }
}
capture().catch(error=>{console.error(error);process.exitCode=1;});
