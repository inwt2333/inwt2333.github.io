import {character} from './pixels.mjs';
import {scene} from './street.mjs';
import {lost,discover,collection} from './lost.mjs';

const $ = s=>document.querySelector(s);
const num = n=>String(n).padStart(2,'0');
const key='xsy-527-tickets';
const button=(label,click,style='secondary')=>{
  const b=document.createElement('button');
  b.type='button';b.textContent=label;b.className=style;b.onclick=click;
  return b;
};
const note=text=>{
  const p=document.createElement('p');p.textContent=text;return p;
};
function portrait(canvas,art){
  const c=canvas.getContext('2d');
  c.clearRect(0,0,canvas.width,canvas.height);
  c.save();c.scale(canvas.width/44,canvas.height/44);character(c,art);c.restore();
}
function speaker(){
  let audio;
  const sound=$('#sound');
  function beep(freq=510,duration=.075,type='sine'){
    if(!audio||sound.getAttribute('aria-pressed')!=='true')return;
    const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
    osc.frequency.value=freq;osc.type=type;
    gain.gain.setValueAtTime(.045,now);gain.gain.exponentialRampToValueAtTime(.001,now+duration);
    osc.connect(gain).connect(audio.destination);osc.start();osc.stop(now+duration);
  }
  if(!window.AudioContext)sound.hidden=true;
  sound.onclick=()=>{
    audio??=new AudioContext();
    audio.resume();
    const on=sound.getAttribute('aria-pressed')==='false';
    sound.setAttribute('aria-pressed',String(on));
    $('#waves').setAttribute('d',on?'M15 8Q19 12 15 16 M18 5Q25 12 18 19':'M15 9L21 15M21 9L15 15');
    beep();
  };
  return beep;
}

export function start(items,{restore,checked,route}){
  const people=items.map((p,id)=>({...p,id}));
  const total=people.length, size=5, pages=Math.ceil(total/size);
  const dialog=$('dialog'), content=$('#content'), coach=$('#coach'), windows=$('[data-favorites]');
  const beep=speaker();
  let votes=[],page=0,active=-1,group=[],horn=0,photo=null;
  try{if(!location.search.includes('test-ride'))votes=restore(localStorage.getItem(key))}catch{}
  function save(){
    try{if(!location.search.includes('test-ride'))localStorage.setItem(key,JSON.stringify(votes))}catch{}
  }
  $('[data-favorite-count]').textContent=total;
  $('#ticket i').textContent=total+1;
  document.title='开往 527 的末班车 · xsy 最喜欢的'+total+'样东西';
  portrait($('#logo canvas'),'bus');
  const lostKey='xsy-527-lost';
  let found=new Set(),history=[];
  try{if(!location.search.includes('test-ride'))found=collection(localStorage.getItem(lostKey))}catch{}
  const paint=scene(open=>{
    beep(820);
    aside('moon','车窗外的月亮',open?'小点声。我今天替太阳值夜班。你帮我看看，最后一排那扇门是不是也在盯着我？':'月亮闭上了眼睛。全车的影子偷偷换了个座位。',open?'stars':'night');
    trace('luna');
  },under=>{
    aside('moon',under?'海底站  /  水深 527 米':'水面站  /  失重结束',under?'车潜下去了。鱼群在等红灯。再把月亮往下拉一次，就能浮回去。':'你从水里捞起了天空。鲸把你刚才呼出的气泡一颗颗粘回星座上。',under?'bubbles':'');
    trace(under?'dive':'surface');
  });
  function trace(token){
    history=[...history.slice(-2),token];
    const [id]=discover(history);
    if(!id)return;
    const item=lost.find(it=>it.id===id);
    const fresh=!found.has(id);
    found.add(id);
    try{if(!location.search.includes('test-ride'))localStorage.setItem(lostKey,JSON.stringify([...found]))}catch{}
    const find=$('#find');
    find.textContent=(fresh?'✦ 拾到失物':'✧ 再次遇见')+' · '+item.name+'  ›';
    find.hidden=false;
    find.onclick=()=>showItem(item);
    $('#lost b').textContent=found.size;
    paint(group,votes,active,item.fx);
    beep(965,.32,'triangle');
  }
  function showItem(item){
    const ix=lost.indexOf(item),seen=found.has(item.id);
    const file=document.createElement('article');file.className='profile-card';
    const icon=document.createElement('canvas');icon.width=icon.height=44;
    portrait(icon,seen?item.art:'moon');
    const title=document.createElement('h3');title.textContent=seen?item.name:'失主不详';
    const tag=document.createElement('small');tag.textContent='LOST  /  '+num(ix+1)+'  ·  05:27';
    const caption=document.createElement('b');caption.textContent=seen?'夹在标签背面的字条':'最后目击记录';
    file.append(icon,title,tag,caption,note(seen?item.story:item.hint));
    if(seen)file.append(note('拾取线索 · '+item.hint));
    modal('失物招领 · '+num(ix+1),file,button('查看失物柜',locker),button('回到车上',()=>dialog.close(),'primary'));
  }
  function locker(){
    const cabinet=document.createElement('div');cabinet.className='cabinet';
    lost.forEach((item,i)=>{
      const seen=found.has(item.id);
      const slot=button('',()=>showItem(item),'slot'+(seen?' found':''));
      const tag=document.createElement('span');tag.textContent=num(i+1);
      const icon=document.createElement('canvas');icon.width=icon.height=44;
      if(seen)portrait(icon,item.art);
      else{
        const ink=icon.getContext('2d');
        ink.fillStyle='#807ca3';ink.font='bold 22px monospace';ink.fillText('?',16,31);
      }
      slot.setAttribute('aria-label',tag.textContent+' '+(seen?item.name:'查看线索'));
      slot.append(tag,icon);cabinet.append(slot);
    });
    const final=found.size===lost.length;
    const extra=button(final?'认领最后一件':'回到车上',()=>{
      if(!final){dialog.close();return}
      modal('第 20 格  /  招领启事',note('寻找一位总是替别人留座的人。\n\n他把十九样东西一件一件搬上了车，又来回数了十九次。最后说，人齐了，开车吧。\n\n车没动。\n十九扇窗同时摇下来。\n\n“肖世屹，上车啊。你在等谁？”'),
        button('给他让个座',()=>{dialog.close();aside('bus','第 20 格  /  已签收','他刚坐好，十九位乘客又开始点名。多出来的那个，是正在往回读的你。','whales')},'primary'));
    },'primary');
    modal('失物招领 · '+found.size+' / '+lost.length,note(final?'所有失物都找到了。柜子后面还藏着一格。':'点问号看线索。找到的东西会留在这里，重乘也不会丢。'),cabinet,extra);
  }
  function update(){
    const done=checked(votes);
    $('#count').textContent=num(done)+'/'+total;
    $('#ticket b').textContent=done===total?'终点已到':done>=5?'可以验票':'还差 '+(5-done)+' 位';
    $('#tip').textContent=innerWidth<=640?'滑动车厢 · 点窗交谈':'← → 换排   ·   1 – 5 敲窗';
    $('#portrait').setAttribute('aria-label',active>=0?'再问一次':'询问售票员');
    $('#profile').hidden=active<0;
  }
  function say(art,title,text,buttons){
    $('#find').hidden=true;
    const focused=$('#choices').contains(document.activeElement);
    portrait($('#portrait canvas'),art);
    $('#speaker').textContent=title;
    $('#story').textContent=text;
    $('#choices').replaceChildren(...buttons);
    const el=$('.dialogue');
    el.classList.remove('speak');void el.offsetWidth;el.classList.add('speak');
    if(focused)buttons[0]?.focus({preventScroll:true});
    update();
  }
  function row(n,fx){
    const focused=windows.contains(document.activeElement);
    page=(n+pages)%pages;
    group=people.slice(page*size,page*size+size);
    windows.replaceChildren(...group.map(p=>{
      const b=button('',()=>talk(p.id),'window');
      b.setAttribute('aria-label',p.name);
      b.setAttribute('aria-pressed',p.id===active);
      b.classList.toggle('chosen',p.id===active);
      return b;
    }));
    if(group.length<size){
      const empty=button('',booth,'window empty');
      empty.setAttribute('aria-label',photo?'你的座位':'空座');
      windows.append(empty);
    }
    if(focused)windows.querySelector('.chosen')?.focus({preventScroll:true});
    [...$('#pages').children].forEach((b,i)=>b.setAttribute('aria-current',i===page));
    paint(group,votes,active,fx,photo);
  }
  function booth(){
    const grid=document.createElement('div'), hint=note('请在格子里画一张脸。');
    hint.id='booth-note';hint.setAttribute('role','status');
    grid.id='photo';grid.tabIndex=0;
    grid.setAttribute('role','application');
    grid.setAttribute('aria-label','像素画板，方向键移动，空格绘制或擦除');
    const pixels=photo?.slice()||Array(144).fill(false);
    const cells=pixels.map(()=>document.createElement('i'));
    grid.append(...cells);
    const render=()=>cells.forEach((cell,i)=>cell.classList.toggle('ink',pixels[i]));
    render();
    let brush,cursor=65;
    grid.onkeydown=e=>{
      const moves={ArrowLeft:-1,ArrowRight:1,ArrowUp:-12,ArrowDown:12};
      if(e.key===' '||e.key==='Enter')pixels[cursor]=!pixels[cursor];
      else if(Object.hasOwn(moves,e.key))cursor=(cursor+moves[e.key]+144)%144;
      else return;
      e.preventDefault();
      render();
      cells.forEach((cell,i)=>cell.classList.toggle('cursor',i===cursor));
      hint.textContent='第 '+(Math.floor(cursor/12)+1)+' 行，第 '+(cursor%12+1)+' 列，'+(pixels[cursor]?'已涂色':'空白');
    };
    grid.onfocus=()=>{cells[cursor].classList.add('cursor');hint.textContent='方向键移动，空格绘制或擦除。'};
    function stroke(e){
      const box=grid.getBoundingClientRect();
      const x=Math.floor((e.clientX-box.left-grid.clientLeft)*12/grid.clientWidth);
      const y=Math.floor((e.clientY-box.top-grid.clientTop)*12/grid.clientHeight);
      if(x<0||x>=12||y<0||y>=12)return;
      const k=y*12+x;
      if(e.type==='pointerdown')brush=!pixels[k];
      pixels[k]=brush;
      cells[k].classList.toggle('ink',brush);
    }
    grid.onpointerdown=e=>{
      if(!e.isPrimary)return;
      if(e.buttons)grid.setPointerCapture(e.pointerId);
      stroke(e);
    };
    grid.onpointermove=e=>{if(grid.hasPointerCapture(e.pointerId))stroke(e)};
    const sample=button('代画',()=>{
      pixels.fill(false);
      for(const i of [38,39,44,45,50,51,56,57,86,93,99,100,101,102,103,104])pixels[i]=true;
      hint.textContent='司机说像极了，尤其是第七只眼睛。';
      render();
    });
    sample.id='sample';
    modal('空座  /  自助照相馆',note('椅子上有台照相机。镜头朝里，取景框朝外。'),grid,hint,
      sample,button('重画',()=>{pixels.fill(false);render();hint.textContent='橡皮擦说刚才那张很像。'}),
      button('交证件照',()=>{
        if(!pixels.some(Boolean)){hint.textContent='没拍到人。请画两笔，或者请司机代画。';return}
        photo=pixels;
        beep(910);dialog.close();
        aside('door','第 20 位  /  你','机器问你要几份。你说一份。它听成了“一车”。司机看了一眼后视镜，开始倒车。','copies');
        trace('portrait');
      },'primary'));
  }
  function next(){
    const waiting=people.filter(p=>votes[p.id]==null);
    const pool=waiting.length?waiting:people.filter(p=>p.id!==active);
    talk(pool[Math.floor(Math.random()*pool.length)].id);
  }
  function talk(id){
    const p=people[id];
    active=id;beep(430+id*13);
    row(Math.floor(id/size),'');
    say(p.art,'座位 '+num(id+1)+'  /  '+p.name,p.line,p.answers.map((a,i)=>
      button((votes[id]===i?'✓ ':'')+a.label,()=>answer(p,i),i?'option':'primary')));
    trace(p.art);
  }
  function answer(p,i){
    const a=p.answers[i];
    votes[p.id]=i;save();beep(a.fx==='boom'?86:750,.19,'triangle');
    paint(group,votes,p.id,a.fx);
    const first=checked(votes)===5||checked(votes)===total;
    const options=[button('换个回答',()=>talk(p.id),'option'),button('找下一位',next,'primary')];
    if(first)options.push(button('验票',ticket,'option'));
    say(p.art,p.name+'  /  已验票 ✓',a.text,options);
  }
  function aside(art,title,text,fx){
    active=-1;row(page,fx);
    say(art,title,text,[button('回到车上',intro,'option'),button('随机敲窗',next,'primary')]);
  }
  function intro(){
    active=-1;row(page,'');
    const n=checked(votes);
    const opening='车上只有 '+total+' 位乘客，售票机却打出了第 '+(total+1)+' 张票。\n你去敲敲车窗，看看谁多买了一张。';
    const resume=n===total?'都问过了。现在请把你手里那张票翻过来。':'认出你了。你上次查了 '+n+' 位乘客。\n'+(n<5?'再问 '+(5-n)+' 位，咱们就拆开那张多出来的票。':'那张多出来的票，现在可以拆开了。');
    say('driver','售票员  /  阿喵',n?resume:opening,[button(n>=5?'验第 '+(total+1)+' 张票':'随机敲窗  ▶',n>=5?ticket:next,'primary')]);
  }
  function move(delta){
    page=(page+delta+pages)%pages;
    active=-1;row(page,'');beep(280,.1);
    const quips=['猫说它不是猫。它说它是这个车窗的壁纸。','请各位坐好。尤其是那位占了两个座位、只买了一张票的。','请携带好随身物品。刚才有个国家差点落在座位上。','本排的门通往老行政楼。想下车的乘客请不要开门。'];
    say('driver','第 '+(page+1)+' 排  /  '+num(group[0].id+1)+' — '+num(group.at(-1).id+1),quips[page],[button('敲这排的窗',()=>talk((group.find(p=>votes[p.id]==null)||group[0]).id),'primary')]);
  }
  function modal(title,...parts){
    $('#exhibit-dialog-title').textContent=title;
    content.replaceChildren(...parts);
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    dialog.querySelector('form button').focus({preventScroll:true});
  }
  function showProfile(){
    const passenger=people[active];
    if(!passenger)return;
    const {kicker,verdict,blurb,links}=passenger.profile;
    const card=document.createElement('article');
    card.className='profile-card';
    const face=document.createElement('canvas');
    face.width=face.height=44;
    face.setAttribute('aria-hidden','true');
    portrait(face,passenger.art);
    const title=document.createElement('h3');
    title.textContent=passenger.name;
    const tag=document.createElement('small');
    tag.textContent=kicker;
    const headline=document.createElement('b');
    headline.textContent=verdict;
    card.append(face,title,tag,headline,note(blurb));
    if(links.length){
      const resources=document.createElement('div');
      resources.className='resources';
      for(const {label,url} of links){
        const link=document.createElement('a');
        link.href=url;
        link.target='_blank';
        link.rel='noopener noreferrer';
        link.textContent=label;
        resources.append(link);
      }
      card.append(resources);
    }
    modal('乘客档案 · '+num(active+1),card,button('回到车窗',()=>dialog.close()));
  }
  function roster(){
    const list=document.createElement('div');list.className='list';
    people.forEach(p=>{
      const seen=votes[p.id]!=null;
      const b=button(p.name,()=>{
        dialog.close();talk(p.id);windows.querySelector('.chosen').focus({preventScroll:true});
      },'passenger'+(seen?' done':''));
      const number=document.createElement('span');number.textContent=seen?'✓':num(p.id+1);b.prepend(number);
      list.append(b);
    });
    modal('乘客名单 · '+checked(votes)+' / '+total,note('点名字敲窗。回答一次盖一个章，查满五位就能验票。'),list,
      button('查看车票',ticket),button('重乘本班车',reset));
  }
  function reset(){
    modal('重新发车？',note('将清空本机这趟车的查票记录。车上的猫不保证忘记你。'),
      button('先不走',roster),button('清空并发车',()=>{
        votes=[];photo=null;page=0;history=[];save();dialog.close();intro();
      },'primary'));
  }
  function ticket(){
    const state=route(votes),n=checked(votes);
    const stub=document.createElement('div');stub.className='stub';
    const who=document.createElement('b');
    who.textContent='XSY 527   /   NO. '+num(total+1)+'   /   '+num(n)+' 枚章';
    const ends={
      locked:'这张票被折了五次。每查一位乘客，它就自己展开一层。\n还差 '+(5-n)+' 位。纸缝里，好像有一只眼睛。',
      home:'终点  ·  你家楼下\n\n多买票的是你的影子。它说你每次坐车都把它压在屁股底下，今天想单独坐一次。\n\n车门一开，它先跑上楼了。灯亮了。你还没掏钥匙。',
      away:'终点  ·  明天的闵行\n\n买票的是明天的你。他说昨晚落了一样东西，专程坐回来取。\n\n你问他落了什么。他把你从座位底下拎了出来。',
      loop:'隐藏终点  ·  老行政楼 527\n\n'+(photo?'你认出了票上的脸。照片是刚画的，背面却写着「上届司机」。':'你把十九张票拼到一起，背面是你坐在屏幕前的照片。')+'\n\n第 20 张票是给这辆车的。它想去看一眼 xsy 最喜欢的东西。\n\n你把屏幕凑到车窗上。十九张脸贴了过来。\n“哦。原来我们在里面。”'
    };
    stub.append(who,note(ends[state]));
    if(photo){
      const stamp=document.createElement('canvas');
      stamp.width=stamp.height=12;
      stamp.setAttribute('aria-label','空座照相馆的证件照');
      const ink=stamp.getContext('2d');
      ink.fillStyle='#562455';
      photo.forEach((on,k)=>{if(on)ink.fillRect(k%12,Math.floor(k/12),1,1)});
      who.after(stamp);
    }
    const controls=[button('回车上',()=>dialog.close())];
    if(state==='loop')controls.push(button('再坐一趟',reset,'primary'));
    else controls.push(button('继续查票',()=>{dialog.close();next()},'primary'));
    modal('第 '+(total+1)+' 张票',stub,...(state==='home'||state==='away'?[note('换几个回答，车会改道。集齐所有章，还有一站。')]:[]),...controls);
    if(state!=='locked')paint(group,votes,active,{loop:'fleet',home:'night',away:'summer'}[state]);
    beep(390,.25);
  }
  $('#lost b').textContent=found.size;
  $('#lost').onclick=locker;
  $('#driver').onclick=()=>{
    aside('driver','司机  /  驾龄 527 年','请不要和司机说话。我一分心，就会想起来猫是不能考驾照的。','rush');
    trace('driver');
  };
  $('#lamp').onclick=()=>{
    aside('beetle','远光灯  /  两颗近视眼','别闪了。好不容易才把前面那两只萤火虫当成一辆车，跟了十公里。','stars');
    trace('lamp');
  };
  $('#dial').onclick=()=>{
    aside('atom','时刻表  /  05:27','路在往前跑。司机说，左边那座钟楼只在倒车的时候开门。','rewind');
    trace('dial');
  };
  function unsent(){
    const letter=note('别把伞还给我了。\n回去那天，站台一点雨也没有。\n头顶那点水，是鲸游过去时掉的。\n\n那天我说车还没来，其实已经过去三辆了。');
    letter.className='letter';
    const last=people.filter(p=>votes[p.id]!=null).at(-1);
    modal('钟楼背面  /  未寄出的信',letter,
      button('回头',()=>{
        modal('背面还是背面',note('你回过头，玻璃里有个人也正回头。\n他把手放在嘴边，悄悄提醒你读每行的第一个字。'),button('再读一遍',unsent));
      }),button('继续往前走',()=>{
        dialog.close();
        aside('moon','05:28  /  第一次准点','你往前走了一步，钟终于跳了一分钟。'+(last?'「'+last.name+'」替你按了下车铃。':'身后传来下车铃。')+'这一次，车留在站台，路送你回家。','summer');
      },'primary'));
  }
  $('#tower').onclick=()=>{
    if($('#bus').dataset.effect==='rewind')return unsent();
    aside('door','钟楼  /  已打烊','门缝里露着信的一角。门上贴着营业时间，末班车倒着开的时候。旁边有人用铅笔描了三个金色数字。','night');
  };
  $('#whale').onclick=()=>{
    aside('bowl','鲸  /  只收硬币','它打了个喷嚏，喷出来三条小鲸鱼和一张湿漉漉的公交卡。余额写着“一整个暑假”。','whales');
    trace('whale');
  };
  $('#door').onclick=()=>{
    beep(880,.35);
    page=pages-1;
    aside('door','下车铃  /  有人要下车','门开了。外面还是车里。最后一排靠右的座位空着，坐垫上印着你的体温。','night');
    trace('bell');
  };
  $('#logo').onclick=()=>{
    beep(145,.32,'triangle');
    const horns=['叭。对面的山回了一声“在”。','叭叭。你后面那辆车用同样的声音叫了你的名字。','第三声没响。路边每一扇窗户都说了一声“喵”。'];
    aside('bus','方向盘下面',horns[horn++%3],'fleet');
    trace('horn');
  };
  $('#portrait').onclick=()=>active>=0?talk(active):aside('driver','售票员  /  阿喵','别看我，我没有腿，怎么会多买一张站票？','bugs');
  $('#ticket').onclick=ticket;
  $('#profile').onclick=showProfile;
  $('#roster').onclick=roster;
  dialog.addEventListener('click',e=>{
    const b=dialog.getBoundingClientRect();
    if(e.target===dialog&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))dialog.close();
  });
  $('.prev').onclick=()=>move(-1);
  $('.next').onclick=()=>move(1);
  for(let i=0;i<pages;i++){
    const b=button('',()=>move(i-page),'');
    b.setAttribute('aria-label','第 '+(i+1)+' 排');
    $('#pages').append(b);
  }
  document.addEventListener('keydown',e=>{
    if(dialog.open||e.altKey||e.ctrlKey||e.metaKey)return;
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
    if(/^[1-5]$/.test(e.key))windows.children[+e.key-1]?.click();
  });
  let from=null;
  coach.addEventListener('touchstart',e=>{from=e.touches[0]},{passive:true});
  coach.addEventListener('touchend',e=>{
    if(!from)return;
    const dx=e.changedTouches[0].clientX-from.clientX;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-from.clientY))move(dx<0?1:-1);
    from=null;
  });
  window.addEventListener('resize',update);
  intro();
}
