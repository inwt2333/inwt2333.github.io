import * as THREE from 'three';
import { batchStaticGroup } from './optimize.mjs?v=terrace-1';

const halfPi = Math.PI / 2;

export function buildTerrace(scene, equipment, m, requestFrame) {
  const { box, tube, cylinder, mesh, pad } = equipment;
  const shell = new THREE.Group(), props = new THREE.Group();
  scene.add(shell, props);
  const obstacles = [];
  const tile = (size, pos, mat, radius = 0, rotation) => box(shell, size, pos, mat, radius, rotation);
  const loader = new THREE.TextureLoader();
  const bronze = m.brass.clone();
  bronze.color.set('#a8875a');
  const trim = m.frame.clone();
  trim.color.set('#393531');
  const olive = m.leaf.clone();
  olive.color.set('#7e9344');

  // Full cylinder with a mirrored repeat at the back: no edges even at the glass.
  const panorama = new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false });
  const horizon = new THREE.Mesh(new THREE.CylinderGeometry(52, 52, 66, 96, 1, true), panorama);
  horizon.position.y = -3.4;
  horizon.visible = false;
  scene.add(horizon);
  loader.load('textures/lake.webp', map => {
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.MirroredRepeatWrapping;
    map.repeat.x = -2;
    map.offset.x = 1.3;
    panorama.map = map;
    horizon.visible = true;
    requestFrame();
  });

  // Honed stone, flush expansion joints, bevelled individual training platforms.
  tile([16.8,.18,15.4], [0,-.09,0], m.floor).castShadow = false;
  for (let i=-5; i<=5; i++) {
    tile([.006,.001,15.2],[i*1.55,.0001,0],m.concrete);
    tile([16.6,.001,.006],[0,.0001,i*1.45],m.concrete);
  }
  const contactPatches = new THREE.Group();
  contactPatches.visible = false;
  scene.add(contactPatches);
  const contactMaterial = new THREE.MeshBasicMaterial({
    blending: THREE.MultiplyBlending, transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: false,
  });
  function projectContact(x,z,y,width,depth,yaw = 0) {
    const shape = new THREE.PlaneGeometry(width,depth);
    shape.rotateX(-halfPi);
    shape.rotateY(yaw);
    shape.translate(x,y,z);
    const {position,uv} = shape.attributes;
    for (let i=0; i<position.count; i++) uv.setXY(i,position.getX(i)/16.8+.5,position.getZ(i)/16.8+.5);
    mesh(contactPatches,shape,contactMaterial).castShadow = false;
  }
  projectContact(0,0,.0015,16.8,15.4);
  for (const { x,z,w,d,yaw,onMat } of equipment.obstacles) {
    if (!onMat) continue;
    const width = Math.max(1.68,w*2+.36), depth = d*2+.38;
    tile([width,.032,depth],[x,.016,z],m.floorRubber,.014,[0,yaw,0]);
    for (const end of [-1,1]) {
      const dz = end*(depth/2-.07);
      tile([width-.15,.001,.008],[x+Math.sin(yaw)*dz,.0325,z+Math.cos(yaw)*dz],bronze,0,[0,yaw,0]);
    }
    projectContact(x,z,.0327,width-.028,depth-.028,yaw);
  }
  loader.load('textures/contact.webp', map => {
    map.colorSpace = THREE.SRGBColorSpace;
    contactMaterial.map = map;
    contactPatches.visible = true;
    requestFrame();
  });

  // Glazing faces the lake, with deep reveals, fine mullions and a balcony.
  tile([16.8,.22,.34],[0,.11,-7.55],m.wall);
  tile([16.7,.046,.4],[0,.236,-7.51],m.timber,.007);
  tile([16.8,.35,.61],[0,3.98,-7.46],m.timber);
  for (let i=-4;i<=4;i++) {
    const x=i*2.06;
    tile([.079,3.62,.18],[x,2.03,-7.56],trim,.006);
    tile([.019,3.58,.02],[x,2.03,-7.465],bronze);
    tile([.045,1.12,.045],[x,.51,-9.45],m.steel);
  }
  for (const y of [.29,3.35,3.76]) tile([16.7,.058,.14],[0,y,-7.57],trim);
  tile([16.6,3.53,.008],[0,2.03,-7.61],m.glass).castShadow=false;
  tile([17,.14,2.1],[0,-.1,-8.51],m.timber);
  tile([17,.055,.088],[0,1.08,-9.45],m.frame,.006);
  tile([17,.96,.012],[0,.55,-9.45],m.glass).castShadow=false;
  for (let j=0;j<5;j++) tile([17,.058,.17],[0,3.9,-7.95-j*.35],m.timber);
  for (const side of [-1,1]) {
    tile([.24,4.18,15.6],[side*8.42,2.09,0],m.wall);
    tile([.12,.16,15.2],[side*8.26,.08,0],trim);
    tile([.09,.019,15.17],[side*8.24,.174,0],m.led);
    for (let i=-4;i<5;i++) tile([.009,3.6,.009],[side*8.295,1.96,i*1.73],m.concrete);
    for (const z of [-7.19,-.25,6.91]) {
      tile([.32,3.96,.35],[side*8.15,1.98,z],m.timber,.018);
      tile([.022,3.75,.034],[side*7.985,1.92,z-.09],m.led);
    }
  }
  tile([16.8,4.2,.2],[0,2.1,7.7],m.ceiling);
  for (const side of [-1,1]) {
    for (let i=0;i<45;i++) tile([.094,4,.123],[side*(1.27+i*.157),2,7.49],m.timber);
    tile([1.07,2.72,.09],[side*.55,1.36,7.5],trim,.01);
    tile([.89,2.5,.05],[side*.55,1.39,7.437],m.screen,.008);
    tube(shell,[side*.21,.86,7.36],[side*.21,1.63,7.36],.023,bronze);
    for(const y of [.89,1.6]) tube(shell,[side*.21,y,7.36],[side*.21,y,7.45],.018,bronze);
  }
  tile([2.42,.18,.24],[0,2.8,7.43],m.timber,.015);
  tile([2.24,.025,.04],[0,2.705,7.33],m.led);

  // Continuous oak baffles flank a dark spine with floating oval luminaires.
  tile([17,.18,15.6],[0,4.19,0],m.ceiling);
  for (const side of [-1,1]) {
    for (let i=0;i<33;i++) {
      const x=side*(1.85+i*.198);
      tile([.109,.169,15.1],[x,4.012,0],m.timber);
    }
    for (const x of [1.69,4.72,7.28]) {
      tile([.095,.12,15.1],[side*x,3.956,0],trim);
      tile([.042,.016,14.92],[side*x,3.89,0],m.led);
    }
    tile([.56,.28,15.3],[side*8.03,3.93,0],m.wall,.028);
    for (let j=-4;j<=4;j++) {
      cylinder(shell,.104,.025,[side*7.98,3.78,j*1.54],trim,null,.104,16);
      cylinder(shell,.074,.012,[side*7.98,3.766,j*1.54],m.led,null,.074,16);
    }
  }
  for (const z of [-4.76,0,4.76]) {
    for (const sign of [-1,1]) for(const x of [-.81,.81])
      tube(shell,[x,3.56,z+sign*1.28],[x,4.1,z+sign*1.28],.008,m.steel,6);
    const points = [];
    for (const sign of [-1,1]) for(let i=0;i<=24;i++) {
      const a = i*Math.PI/24;
      points.push(new THREE.Vector3(sign*.81*Math.cos(a),0,sign*(1.28+.81*Math.sin(a))));
    }
    const path = new THREE.CurvePath();
    for (let i=0;i<points.length;i++) path.add(new THREE.LineCurve3(points[i],points[(i+1)%points.length]));
    for (const [y,r,mat] of [[3.56,.048,bronze],[3.52,.036,m.ledWhite]]) {
      mesh(shell,new THREE.TubeGeometry(path,128,r,8,true),mat,[0,y,z]);
    }
  }

  // Recessed print gallery on the west wall; the opposite wall holds a mirror.
  tile([.18,3.3,6.06],[-8.18,1.87,-3.69],trim,.02);
  ['miku','firefly','robin'].forEach((name,i) => {
    const z=-5.59+i*1.9;
    tile([.092,2.24,1.58],[-8.044,1.94,z],bronze,.009);
    tile([.021,2.19,1.53],[-7.99,1.94,z],m.fabric);
    const map=loader.load('art/'+name+'.webp',requestFrame);
    map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=4;
    const print=new THREE.MeshBasicMaterial({map,toneMapped:false});
    mesh(shell,new THREE.PlaneGeometry(1.414,2.02),print,[-7.972,1.94,z],[0,halfPi,0]);
    tile([.28,.038,.024],[-7.96,3.24,z],bronze);
    tile([.07,.046,.77],[-7.82,3.24,z],bronze,.008);
    tile([.06,.012,.72],[-7.82,3.214,z],m.led);
  });
  const mirrorPos = [8.146,1.96,-3.69];
  tile([.12,3.16,6.12],[8.218,1.96,-3.69],trim,.014);
  for (const y of [.394,3.526]) tile([.025,.02,6.08],[8.149,y,-3.69],m.led);
  for (const z of [-4.69,-2.69]) tile([.04,3.06,.016],[8.124,1.96,z],trim);
  tile([.31,.074,6.13],[8.14,.33,-3.69],m.timber,.009);

  // A two-level dumbbell rack with graduated heads, and a stitched flat bench.
  for (const z of [1.04,4.32]) {
    for (const x of [-7.95,-7.46]) {
      tube(props,[x,.06,z],[-7.83,1.04,z],.041,m.frame,10);
      box(props,[.18,.071,.19],[x,.038,z],m.rubber,.01);
    }
    box(props,[.69,.071,.095],[-7.73,.091,z],m.frame,.01);
  }
  for (let row=0;row<2;row++) {
    const y=.52+.46*row, x=-7.67-row*.14;
    for (const sign of [-1,1]) box(props,[.09,.068,3.59],[x+sign*.14,y,2.68],m.frame,.009);
    for(let i=0;i<12;i++) {
      const z=1.15+i*.278, r=.126-row*.025-Math.floor(i/2)*.005;
      tube(props,[x-.234,y+r+.032,z],[x+.234,y+r+.032,z],.018,m.chrome,10);
      for(const sign of [-1,1]) {
        const pos=[x+sign*.149,y+r+.032,z];
        cylinder(props,r,.125,pos,m.rubber,[0,0,halfPi],r,10);
        cylinder(props,r*.59,.128,pos,m.plate,[0,0,halfPi],r*.59,10);
        cylinder(props,.017,.131,pos,bronze,[0,0,halfPi],.017,8);
      }
    }
  }
  obstacles.push({x:-7.74,z:2.68,w:.42,d:1.86});
  const bench = new THREE.Group();
  bench.position.set(-3.42,0,5.89);
  props.add(bench);
  for (const x of [-.54,.54]) {
    box(bench,[.084,.071,.55],[x,.062,0],m.frame,.012);
    for(const z of [-.22,.22]) box(bench,[.13,.055,.12],[x,.032,z],m.rubber,.008);
    box(bench,[.076,.31,.092],[x,.21,0],m.steel,.011);
  }
  box(bench,[1.36,.079,.097],[0,.32,0],trim,.011);
  pad(bench,[.39,.105,1.47],[0,.417,0],[0,halfPi,0],true);
  obstacles.push({x:-3.42,z:5.89,w:.78,d:.32});

  for (const [x,z] of [[-7.33,-6.53],[7.19,-6.44],[7.43,6.71],[-7.25,6.46]]) {
    obstacles.push({x,z,w:.425,d:.425});
    cylinder(props, .34, .69, [x, .385, z], m.pot, null, .425, 40);
    cylinder(props, .425, .04, [x, .735, z], m.pot, null, .425, 40);
    cylinder(props, .405, .02, [x, .754, z], m.soil);
    for (let i=0;i<21;i++) {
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
      mesh(props,blade,i%3 ? m.leaf : olive);
    }
  }

  for (const g of [shell,props,contactPatches]) batchStaticGroup(g);
  return { obstacles, occluders:[...shell.children,...props.children], mirrorPos };
}
