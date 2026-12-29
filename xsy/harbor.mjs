import {pen} from './pixels.mjs';

const navy='#0c1230',gold='#ffcb70',cream='#fff4bd';
function generator(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
function glow(c,x,y,size,color){
  const gradient=c.createRadialGradient(x,y,0,x,y,size);
  gradient.addColorStop(0,color);gradient.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=gradient;c.fillRect(x-size,y-size,size*2,size*2);
}
export function harbor(c,w,h,fx,mobile,deep){
  const {r,oval:o,line:l,star}=pen(c),rng=generator(527);
  const colors=deep?['#040c27','#0e325a','#167f92','#61e3b2']:
    fx==='summer'?['#291549','#9e427b','#fa796a','#ffdc8a']:
    fx==='ice'?['#081535','#174878','#46bacd','#c9fcfa']:
    fx==='night'?['#090828','#252256','#5149a3','#b9a3ef']:
    ['#080f2e','#1e3067','#715ea8','#ff9e86'];
  const sky=c.createLinearGradient(0,0,0,h*.68);
  colors.forEach((color,i)=>sky.addColorStop([0,.45,.75,1][i],color));
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  const sea=Math.round(h*.69),road=Math.round(h*(mobile?.80:.84));
  // Star dust along an oblique band of the Milky Way
  for(let i=0;i<w*h/62;i++){
    const x=rng()*w,y=h*(.59-.64*x/w+(rng()+rng()+rng()-1.5)*.22);
    r(x,y,1,1,rng()>.93?'#e0caff84':'#aab6ff17');
  }
  for(let i=0;i<w*h/240;i++){
    const x=rng()*w,y=rng()*h*.6;
    if(i%21===0){glow(c,x,y,6,'#ffce8f65');star(x,y,cream,i%3?1:2)}
    else r(x,y,1,1,rng()>.75?'#ffe2a7':'#adcaff90');
  }
  for(let i=0;i<4;i++){
    const x=[.05,.3,.66,.89][i]*w,y=h*[.31,.12,.19,.43][i];
    for(let j=0;j<38;j++)r(x+j,y-j*.36,1,1,'#b9caff'+(150-j*3).toString(16));
    star(x,y,'#ffdfae',1);
  }
  // Horizontal ribbons of wind and cumulus, light on the top edges
  for(let i=0;i<72;i++){
    const x=rng()*w,y=h*(.42+rng()*.26);
    r(x,y,Math.floor(8+rng()*38),1,i%3?'#f9a8c339':'#ffdbc577');
  }
  for(let i=0;i<12;i++){
    const x=w*(i/10-.05),y=h*(.51+rng()*.09),b=h*(.034+rng()*.035);
    for(let k=0;k<15;k++){
      const a=rng(),px=x+a*w*.15,py=y-b*Math.sin(a*Math.PI)*rng();
      const size=Math.ceil(b*(.25+rng()*.68));
      o(px,py,size+3,size,'#e795b5');o(px-1,py+2,size+3,size,'#aa72a7');
      r(px-size,py+2,size*2+7,Math.ceil(b),'#aa72a7');
    }
    r(x-6,y,Math.floor(w*.11),1,'#ffbbaf');r(x-15,y+3,Math.floor(w*.16),1,'#ef9ea9');
  }
  if(deep){
    c.fillStyle='#062e66ad';c.fillRect(0,0,w,sea);
    for(let k=0;k<16;k++)l(k*w/14,0,k*w/14-60,sea,'#67e7ee11',4+k%9);
  }
  // Far hillside and a jumble of tiny gables and lit apartments
  for(let layer=0;layer<3;layer++){
    const wall=['#75518a','#453975','#212454'][layer],shade=['#674680','#362c62','#161838'][layer];
    for(let x=-8;x<w;){
      const bw=5+Math.floor(rng()*11);
      const y=Math.floor(h*(.55+layer*.047+rng()*.064-.075*Math.pow(Math.abs(2*x/w-1),3)));
      r(x,y,bw,sea-y,wall);r(x,y,3,sea-y,shade);
      if(rng()>.44){
        for(let k=0;k<Math.floor(bw*.4);k++)r(x+k-1,y-k,bw+2-2*k,1,shade);
        r(x+3,y-5,2,4,shade);
      }else{r(x,y-1,bw,1,'#f5a6a294');r(x+3,y-3,4,2,shade)}
      for(let j=y+2;j<sea-1;j+=4)for(let i=x+2;i<x+bw-1;i+=3){
        if(rng()<.45)r(i,j,1,2,rng()>.48?'#efae88':'#9282cb');
      }
      x+=bw+Math.ceil(rng()*2);
    }
  }
  // Observatory with a clock on the west hill
  const sx=Math.round(w*.085),sy=Math.round(h*.47);
  r(sx-6,sy,13,sea-sy,'#292455');r(sx-4,sy,2,sea-sy,'#584479');
  for(let i=0;i<9;i++)r(sx-8+i,sy-i*2,17-i*2,2,'#211d4a');
  r(sx,sy-24,1,9,navy);star(sx,sy-24,gold);
  o(sx,sy+7,5,5,navy);o(sx,sy+7,4,4,cream);l(sx,sy+7,sx,sy+4,navy);l(sx,sy+7,sx+2,sy+8,navy);
  for(let j=sy+16;j<sea-3;j+=8)for(let i=-3;i<5;i+=3)r(sx+i,j,1,4,gold);
  r(0,sea,w,road-sea,'#202851');
  r(0,sea,w,1,'#c07897');
  for(let i=0;i<w*1.5;i++){
    const x=rng()*w,y=rng()*(road-sea);
    r(x,sea+y,Math.ceil(rng()*7),1,['#474386','#353362','#9063a0','#756297'][i%4]);
  }
  for(const x of [.05,.085,.13,.21,.77,.84,.9,.96]){
    for(let j=0;j<road-sea;j++)if(rng()>.28)r(x*w+rng()*6-4,sea+j,Math.ceil(rng()*5),1,j%3?'#ffb38a99':'#ffde98');
  }
  // Bridge railing, lampposts and wet asphalt
  for(let i=0;i<w;i+=11)r(i,road-11,2,12,navy);
  r(0,road-12,w,2,navy);r(0,road-12,w,1,'#bd8a9c');r(0,road-6,w,1,navy);
  for(const side of [1,-1]){
    const x=side>0?w*.038:w*.962,y=road-h*.29;
    r(x-1,y,3,Math.ceil(h*.29),navy);r(x-3,road-7,7,7,navy);
    l(x,y+7,x+side*8,y-1,navy,2);l(x,y,x+side*14,y,navy,2);
    r(x-2,y-3,5,3,navy);r(x,y-6,1,4,navy);
    const u=x+side*13;
    glow(c,u,y+6,22,'#ffab5999');r(u-4,y+2,9,3,navy);r(u-3,y+4,7,9,navy);
    r(u-2,y+5,5,6,gold);r(u-1,y+5,3,5,cream);r(u,y+12,1,4,navy);
  }
  r(0,road,w,h-road,navy);r(0,road,w,1,'#feac9a');r(0,road+1,w,3,'#574070');r(0,road+4,w,6,'#222045');
  for(let i=0;i<w;i++)r(rng()*w,road+rng()*12,Math.ceil(rng()*8),1,'#9f82b335');
  for(const x of [w*.06,w*.94])for(let i=0;i<10;i++)r(x+rng()*8-7,road+i,Math.ceil(rng()*10),1,'#ffb2666f');
}

export function moon(c,x,y,a,deep,awake){
  const {r,oval:o,star}=pen(c);
  glow(c,x,y,a*2.5,deep?'#94ffdd9e':'#ffd68da8');
  o(x,y,a,a,deep?'#69eac6':'#ffb569');
  o(x-1,y-1,a-1,a-1,deep?'#b9fff8':'#fff3b2');
  if(awake||deep){
    o(x,y,Math.ceil(a*.49),Math.ceil(a*.74),'#395981');
    o(x,y,Math.ceil(a*.15),Math.ceil(a*.68),navy);o(x-a*.24,y-a*.34,2,2,cream);
  }else{
    const rand=generator(44);
    for(let i=0;i<24;i++){
      const u=(rand()-.5)*a*1.5,v=(rand()-.5)*a*1.45;
      o(x+u,y+v,Math.ceil(rand()*a*.13),Math.ceil(rand()*a*.1),'#ffda88');
    }
    for(const i of [-1,1]){
      r(x+i*a*.91-a*.56,y+i*a*.48,Math.round(a*1.17),1,'#ffddac');
      r(x+i*a*.99-a*.56,y+i*a*.48+2,Math.round(a*.6),1,'#efaa9d');
    }
  }
  star(x+a*.72,y-a*.68,cream);star(x-a*.89,y+a*.59,gold,1);
}

// A miniature island that breathes. The light is part of the animal.
export function whale(c,x,y,s,t){
  c.save();c.translate(Math.round(x),Math.round(y+Math.sin(t*1.4)*2));c.scale(s,s);
  const {r,line:l,oval:o,star}=pen(c);
  for(let i=0;i<6;i++)star(1+i*5,25+Math.sin(t+i)*4,i%2?gold:'#adb9ff',i%2?1:0);
  for(let i=0;i<22;i++){
    const f=i/22,cy=21+f*11+Math.sin(t*2)*(1-f)*3;
    r(15+i,cy,1,Math.ceil(2+f*5),'#519bca');
    r(15+i,cy,1,1,'#b3e8f4');
  }
  const tail=21+Math.sin(t*2)*3;
  for(let i=0;i<13;i++){
    r(16-i,tail-i*.58,1,Math.ceil((13-i)*.52),'#599fce');
    r(16+i,tail-i,1,Math.ceil((13-i)*.48),'#7cd3dd');
  }
  o(55,32,27,11,'#17366f');o(55,31,26,11,'#5ab6d5');o(56,32,26,10,'#3272ac');
  o(58,37,22,6,'#82bdd4');o(62,37,17,5,'#ffe5b1');
  for(let i=0;i<6;i++)l(56+i*3,36,59+i*3,41,'#cc9f93');
  r(53,33,26,3,'#3272ac');r(67,35,14,1,navy);r(79,34,2,1,navy);
  r(63,32,3,3,navy);r(63,32,1,1,cream);r(65,36,3,1,'#faadb4');
  for(let i=0;i<14;i++)r(51-i,36+i*.58,Math.ceil((14-i)*.46),3,'#205487');
  for(let i=0;i<13;i++)r(33+i*3,26+Math.sin(i*6+t)*2,2,1,'#87d7e9');
  for(let i=0;i<3;i++){
    const dx=41+i*5;
    r(dx,17-i,4,6,navy);r(dx+1,19,2,2,gold);r(dx+1,15-i,2,2,navy);
  }
  r(54,9,7,12,cream);r(54,12,7,4,'#ed6b61');r(53,18,9,3,'#ed6b61');
  r(52,8,11,2,navy);r(54,4,7,4,cream);r(53,3,9,2,'#e97366');r(56,1,3,2,'#ea5d5d');
  glow(c,58,6,10,'#ffb346de');star(57,6,cream,2);
  for(let i=0;i<3;i++)r(64,5+i,12+i*4,1,'#ffd39169');
  c.restore();
}
