const results = document.querySelector('#results');
results.textContent = '';
const preview=Number(new URLSearchParams(location.search).get('width'));
for (const width of preview ? [preview] : [320,390,640,768,960,1280,1640]) {
  const frame = document.createElement('iframe');
  frame.width = width;
  frame.height = width===320 ? 568 : width===390 ? 844 : 768;
  const loaded = new Promise(resolve=>frame.onload=resolve);
  frame.src='../xsy/?test-ride';
  document.body.append(frame);
  await loaded;
  const doc=frame.contentDocument;
  const $=s=>doc.querySelector(s);
  const click=s=>$(s).click();
  if(preview)break;
  function check(ok,message){ if(!ok)throw Error(message) }
  try {
    check(doc.title.includes('19样东西') && $('[data-favorite-count]').textContent==='19','count');
    check($('#profile').hidden,'profile without a passenger');
    check(doc.documentElement.scrollWidth===width,'page overflow');
    check($('h1').offsetHeight>20 && $('#coach').offsetWidth>300,'missing title or bus');
    check($('header').getBoundingClientRect().bottom < $('#coach').getBoundingClientRect().top,'title overlaps bus');
    click('#whale');
    check($('#find').textContent.includes('一小碗海'),'whale');
    click('#find');
    check($('dialog').open && $('.profile-card').textContent.includes('海太重'),'lost story');
    click('#content > button');
    check(doc.querySelectorAll('.slot').length===19 && doc.querySelectorAll('.found').length===1,'lost items');
    click('.slot:not(.found)');
    check($('#content').textContent.includes('最后目击记录'),'missing hint');
    click('dialog form button');
    function dive(){
      $('#moon').dispatchEvent(new frame.contentWindow.KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));
    }
    dive();
    check($('main.deep') && $('#find').textContent.includes('湿掉'),'dive');
    dive();
    check(!$('main.deep'),'surface');
    click('.prev');
    click('.window:nth-child(2)');
    click('.next');
    click('.window');
    check($('#bus').dataset.effect==='twins' && $('#count').textContent==='00/19','quantum cat');
    click('#dial');
    check($('#bus').dataset.effect==='rewind','clock');
    click('#tower');
    check($('.letter') && $('dialog').open,'hidden letter');
    click('#content .primary');
    check($('#speaker').textContent.includes('05:28'),'letter ending');
    click('.prev');
    check(doc.querySelectorAll('.window:not(.empty)').length===4,'wrap');
    click('.empty');
    check($('dialog').open && $('#photo'),'empty seat photo booth');
    click('#content .primary');
    check($('dialog').open && $('#count').textContent==='00/19','blank photo');
    const grid=$('#photo'), box=grid.getBoundingClientRect();
    const draw=()=>grid.dispatchEvent(new frame.contentWindow.PointerEvent('pointerdown',{
      clientX:box.left+12,clientY:box.top+12,isPrimary:true
    }));
    draw();
    check(grid.querySelectorAll('.ink').length===1,'draw');
    draw();
    check(!grid.querySelector('.ink'),'erase');
    const keypress=key=>grid.dispatchEvent(new frame.contentWindow.KeyboardEvent('keydown',{key,bubbles:true}));
    keypress('ArrowRight');keypress(' ');
    check(grid.querySelectorAll('.ink').length===1,'keyboard draw');
    click('#sample');
    click('#content .primary');
    check(!$('dialog').open && $('#bus').dataset.effect==='copies','self portrait');
    click('#choices button');
    check($('#bus').dataset.effect!=='copies','restore passengers');
    click('.next');
    click('#ticket');
    check($('dialog').open && $('#content').textContent.includes('还差 5 位'),'premature ending');
    click('dialog form button');
    let links=0;
    for(let i=0;i<19;i++){
      click('#roster');
      const seat=doc.querySelectorAll('.passenger')[i];
      const name=seat.lastChild.textContent;
      seat.click();
      check($('#speaker').textContent.includes(name),'wrong speaker');
      const question=$('#story').textContent;
      check($('#profile').offsetWidth>0,'missing profile button');
      click('#profile');
      check($('dialog').open && $('.profile-card h3').textContent===name,'wrong profile '+name);
      check($('dialog').scrollWidth===$('dialog').clientWidth,'profile overflow '+name);
      for(const link of doc.querySelectorAll('.resources a')){
        check(link.target==='_blank' && link.relList.contains('noopener'),'unsafe resource');
        links++;
      }
      click('#content > button');
      check(!$('dialog').open && $('#story').textContent===question,'lost dialogue');
      click('#choices button');
      const reply=$('#story').textContent;
      check(reply && reply!==question,'missing reply');
      check(!$('#profile').hidden,'profile hidden after answer');
      check($('#count').textContent===String(i+1).padStart(2,'0')+'/19','check count');
      click('#choices button');
      click('#choices button:nth-child(2)');
      check($('#story').textContent!==reply,'unchanged branch');
      if(i>=3){
        click('#choices button');
        click('#choices button');
      }
      if(i===4||i===6||i===18){
        click('#ticket');
        check($('.stub canvas'),'portrait missing from ticket');
        check($('.stub').textContent.includes(i===4?'明天的闵行':i===6?'你家楼下':'隐藏终点'),'wrong ending');
        click('dialog form button');
      }
      check(doc.documentElement.scrollWidth===width,'dialogue overflow '+name);
    }
    check(links===10,'missing profile links');
    if(width===390||width===1280){
      function knock(n){
        click('#pages button:nth-child('+Math.ceil(n/5)+')');
        click('.window:nth-child('+((n-1)%5+1)+')');
      }
      for(const path of [
        ['#logo','#logo','#logo'],[9,'#moon'],[3,'#whale'],[4,11],[8,16],
        [5,2,7],[14,10],[6,6,6],[15,'#door'],[18,19],[7,13],[12,5],
        [2,'#lamp'],[10,'#driver']
      ]){
        for(const step of path)typeof step==='string'?click(step):knock(step);
        check(!$('#find').hidden,'missing secret '+path);
      }
      click('#lost');
      check(doc.querySelectorAll('.found').length===19,'collection incomplete');
      click('#content .primary');
      check($('#content').textContent.includes('肖世屹'),'lost ending');
      click('#content .primary');
    }
    click('#roster');
    click('#content > button:last-child');
    click('#content .primary');
    check($('#count').textContent==='00/19','reset');
    click('#ticket');
    check(!$('.stub canvas'),'stale portrait');
    results.textContent+='PASS '+width+'px\n';
  }catch(error){results.textContent+='FAIL '+width+'px '+error.message+'\n'}
  frame.remove();
}
results.textContent+=preview?'Preview':'DONE';
