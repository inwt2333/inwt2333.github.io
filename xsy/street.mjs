import {character, pen, numbers} from './pixels.mjs';
import {harbor,moon,whale} from './harbor.mjs';

const ink='#0e102a', light='#ffedb1', amber='#ffc058', mint='#70fad3';
function sprite(c,art,x,y,scale,blink=false){
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);character(c,art,blink);c.restore();
}

export function paintBus(c,group,votes,t,active,fx,age,photo){
  c.clearRect(0,0,360,116);
  const {r,oval:o,line:l,star}=pen(c);
  const glass=fx==='ice'?'#386e96':'#423268', body='#138b91', hl='#7de8ca', low='#154c68';
  o(177,106,174,8,'#08081eb8');
  c.save();
  c.translate(0,age<1&&fx==='float'?-Math.round(Math.sin(age*Math.PI)*7):Math.round(Math.sin(t*5)*.64));
  // Roof, vents, metal shell
  r(63,4,76,8,ink);r(66,5,69,5,'#9aa4b1');r(72,3,56,2,'#c3bfd1');
  for(let x=73;x<126;x+=4)r(x,6,2,3,glass);
  r(244,6,35,6,ink);r(247,5,30,3,'#adbaca');
  r(10,9,328,89,ink);r(5,14,338,81,ink);r(2,21,348,71,ink);
  r(6,19,338,68,body);r(9,14,330,36,light);r(13,12,320,8,'#fff8d3');
  r(6,18,334,6,'#e69a62');r(7,17,332,3,light);
  r(6,22,338,44,ink);r(7,65,339,5,light);r(7,70,339,2,'#ea6356');
  r(7,73,340,2,hl);r(7,88,338,6,low);r(5,91,342,4,ink);
  r(7,94,335,1,'#536886');
  for(const x of [15,47,164,238,318]){r(x,12,9,4,'#b96d4a');r(x+1,12,7,2,light)}
  for(let i=0;i<5;i++)r(8,83+i,337,1,['#168693','#177b89','#1d7182','#19687c','#135474'][i]);
  for(let i=10;i<340;i+=12)r(i,89,1,1,'#8ebace');
  for(const x of [13,154,312]){r(x,15,12,2,'#f3bd83');r(x+1,15,10,1,'#fff9ce')}
  r(210,5,1,6,ink);l(210,6,225,1,ink);r(224,0,3,2,'#ff7770');
  for(let i=0;i<5;i++){
    const x=13+52*i, p=group[i];
    r(x-3,23,51,41,low);r(x-2,24,50,41,ink);
    r(x,25,47,37,glass);r(x,25,47,8,'#a36372');r(x,25,47,4,'#ea9a68');
    r(x+4,25,36,2,light);r(x,34,47,1,'#68496c');
    r(x+4,37,12,24,'#22234e');r(x+6,36,10,2,'#202149');
    r(x+37,27,2,8,light);r(x+35,34,6,4,amber);r(x+36,35,4,2,ink);
    if(photo&&(!p||fx==='copies')){
      const y=36+Math.round(Math.sin(t*3+i)*2);
      r(x+10,y-2,28,26,ink);
      photo.forEach((on,k)=>{
        if(on)r(x+12+(k%12)*2,y+Math.floor(k/12)*2,2,2,i%2?mint:amber);
      });
    }else if(p){
      c.save();c.beginPath();c.rect(x,25,47,37);c.clip();
      const peek=active===p.id;
      sprite(c,fx==='twins'&&i===1?'cat':p.art,x+2,peek?20:23+Math.round(Math.sin(t*2+i*4)*1.4),1,!peek&&(t+.69*i)%4<.16);
      c.restore();
      if(votes[p.id]!=null){r(x+38,51,9,10,ink);l(x+39,55,x+41,57,mint,2);l(x+41,57,x+45,53,mint,2)}
    }else{star(x+22,43,amber,4);star(x+29,49,light)}
    r(x,60,47,2,'#9287ab');l(x+1,47,x+15,26,'#ffe6c42b',3);l(x+1,54,x+19,27,'#fff5f01c',1);
    r(x+48,25,1,37,'#54728a');r(x,25,1,35,'#ffd69461');
    for(let j=0;j<4;j++){r(x+j,29,1,17-j*3,'#be595c');r(x+46-j,29,1,17-j*3,'#d16a5d')}
    r(x,43,4,2,amber);r(x+43,43,4,2,amber);
  }
  // Double folding doors and front cabin
  r(272,22,35,73,ink);
  for(let x of [274,290]){
    r(x,25,14,65,low);r(x+2,27,10,34,glass);r(x+2,27,10,4,amber);
    r(x+2,63,10,23,'#1d2850');l(x+3,47,x+10,37,'#948597',2);r(x+1,87,12,2,amber);
  }
  r(308,24,30,39,glass);r(308,24,30,5,amber);r(341,25,4,38,glass);
  sprite(c,'driver',307,31,.76);l(329,61,338,54,ink,3);
  r(346,29,9,3,ink);r(351,31,5,10,ink);r(352,32,2,7,'#9091a5');
  r(175,77,57,11,ink);numbers(c,'527',180,78,amber,2);
  for(let x of [206,211,216,221]){l(x,79,x+3,82,light);l(x,85,x+3,82,light)}
  for(let x=14;x<=29;x+=4)r(x,77,2,10,low);
  for(let x of [84,153,237,317]){r(x,76,1,14,low);r(x+1,76,1,14,hl)}
  for(let i=0;i<72;i++)r(79+i,82+Math.sin(i/8+t)*2,1,1,'#90e1d2');
  for(let x of [88,112,135,163,325])star(x,81,x===112?amber:light,x===112?4:2);
  r(175,76,57,1,hl);r(175,88,57,1,low);
  r(7,76,4,12,'#ff5568');r(7,78,4,5,'#ffe789');
  r(339,76,9,10,amber);r(341,77,7,7,'#fffcd7');r(334,87,16,5,'#829ab6');
  r(333,87,16,2,light);r(2,89,12,3,'#abacc1');
  for(let x of [54,256]){
    o(x,93,18,15,ink);o(x,95,15,15,'#080925');o(x,95,11,11,'#38365a');o(x,95,8,8,'#959ab3');o(x,95,6,6,'#38385a');o(x,95,3,3,'#c8b9a8');
    for(let j=0;j<4;j++){let a=t*4+j*Math.PI/2;r(x-1+5*Math.cos(a),94+5*Math.sin(a),2,2,ink)}
  }
  c.restore();
}
export function scene(onMoon,onDive){
  const sky=document.querySelector('#landscape'),bus=document.querySelector('#bus');
  const ctx=sky.getContext('2d'),bc=bus.getContext('2d');
  const background=document.createElement('canvas'), bg=background.getContext('2d');
  const {r,star,line}=pen(ctx);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const view={group:[],votes:[],active:-1,fx:'',start:0};
  let w,h,mobile,frame,previous=0,awake=false,deep=false,drag=null;
  const orb=document.querySelector('#moon'), creature=document.querySelector('#whale');
  const redraw=()=>harbor(bg,w,h,view.fx,mobile,deep);
  let island,orbX,orbY;
  function resize(){
    mobile=innerWidth<=640;
    const scale=Math.max(1.4,Math.min(3,sky.clientWidth/580));
    w=sky.width=background.width=Math.round(sky.clientWidth/scale);
    h=sky.height=background.height=Math.round(sky.clientHeight/scale);
    const rect=sky.getBoundingClientRect(),a=creature.getBoundingClientRect(),b=orb.getBoundingClientRect();
    island={x:(a.left-rect.left)/scale,y:(a.top-rect.top)/scale,s:a.width/(scale*86)};
    orbX=(b.left-rect.left+b.width/2)/scale;
    orbY=(b.top-rect.top+b.height/2)/scale;
    redraw();paint(performance.now());
  }
  function paint(now){
    const still=motion.matches;
    const {group,votes,active,fx,start}=view;
    const t=still?0:(fx==='rewind'?-now:now)/1000,age=still?2:(now-start)/1000;
    ctx.drawImage(background,0,0);
    if(deep){
      ctx.save();ctx.translate(0,h*.77);ctx.scale(1,-1);
      ctx.globalAlpha=.5;ctx.drawImage(background,0,h*.45,w,h*.28,0,h*.37,w,h*.28);ctx.restore();
      for(let i=0;i<52;i++){
        const y=h-((t*11+5270+i*53)%h),x=i*119%w+Math.sin(t+i)*4;
        ctx.strokeStyle='#98f4ed85';ctx.beginPath();ctx.arc(x,y,1+i%4,0,2*Math.PI);ctx.stroke();
      }
    }
    const rad=Math.max(6,Math.round(Math.min(w*(mobile?.061:.051),h*.085)));
    moon(ctx,drag?.x??orbX,drag?.y??orbY,rad,deep,awake);
    whale(ctx,island.x,island.y,island.s,t);
    if(fx==='whales'||deep)for(let i=0;i<3;i++)whale(ctx,((w+90+i*190+t*18)%(w+90))-65,h*(.34+i*.06),.38+i*.1,t+i);
    const road=h*(mobile?.80:.84);
    const speed=fx==='rush'?145:28;
    for(let i=0;i<w+60;i+=57)r(i-(t*speed)%57,road+12,25,2,'#ebaf95');
    for(let i=0;i<17;i++)star(i*79%w,((i*41+8)%(h*.55)),Math.sin(t*2+i)>.45?light:'#ce9ced77',1);
    const q=(t*61)%(w+320)-75;
    line(q,17,q-31,6,'#d2c7ff70');star(q,17,light);
    const fxArt={bugs:'beetle',potatoes:'potato',fleet:'bus',float:'moon'}[fx];
    if(fxArt)for(let i=0;i<9;i++){
      sprite(ctx,fxArt,((i*79+speed*t)%(w+30))-25,h*(.24+(i%4)*.12)+Math.sin(t+i)*7,.32+i%3*.12);
    }
    if(['rain','ice','stars','rush','summer','boom'].includes(fx)){
      for(let i=0;i<78;i++){
        const x=(w*2+i*113-t*speed%(w*2))%w,y=(i*57+t*(fx==='rain'?103:17))%h;
        if(fx==='rain')line(x,y,x-2,y+7,'#b1deff99');
        else if(fx==='rush')r(x,y,17,1,'#eeeaff9a');
        else if(fx==='ice')r(x,y,2,2,'#efffff');
        else if(fx==='stars')star(x,y,light);
        else r(x,y,2,2,i%2?amber:'#ffa1cf');
      }
    }
    if(fx==='boom'&&age<1.3)for(let i=0;i<40;i++){
      star(w*.5+Math.cos(i*7)*age*w*.42,h*.58+Math.sin(i*7)*age*h*.5,i%2?amber:mint,3);
    }
    paintBus(bc,group,votes,t,active,fx,age,view.photo);
  }
  function tick(now){
    if(document.hidden||motion.matches)return;
    if(now-previous>60){paint(now);previous=now}
    frame=requestAnimationFrame(tick);
  }
  function restart(){cancelAnimationFrame(frame);paint(performance.now());tick(performance.now())}
  new ResizeObserver(resize).observe(sky);
  document.addEventListener('visibilitychange',restart);
  motion.addEventListener('change',restart);
  function dive(){
    deep=!deep;awake=false;
    document.querySelector('main').classList.toggle('deep',deep);
    redraw();onDive(deep);
  }
  let startY,swallow=false;
  orb.onpointerdown=e=>{
    if(!e.isPrimary)return;
    startY=e.clientY;swallow=false;
    orb.setPointerCapture(e.pointerId);
  };
  orb.onpointermove=e=>{
    if(!orb.hasPointerCapture(e.pointerId))return;
    const box=sky.getBoundingClientRect();
    drag={x:(e.clientX-box.left)*w/box.width,y:(e.clientY-box.top)*h/box.height};
    if(motion.matches)paint(performance.now());
  };
  orb.onpointercancel=()=>{drag=null;paint(performance.now())};
  orb.onpointerup=e=>{
    if(!e.isPrimary)return;
    drag=null;
    if(e.clientY-startY>sky.clientHeight*.16){swallow=true;dive()}
    else paint(performance.now());
  };
  orb.onclick=e=>{
    if(e.detail&&swallow){swallow=false;return}
    awake=!awake;onMoon(awake);
  };
  orb.onkeydown=e=>{
    if(e.key==='ArrowDown'){e.preventDefault();dive()}
  };
  resize();restart();
  return (group,votes,active,fx,photo=view.photo)=>{
    Object.assign(view,{group,votes,active,photo});
    if(fx!==undefined){
      view.fx=fx;view.start=performance.now();
      bus.dataset.effect=fx;redraw();
    }
    paint(performance.now());
  };
}
