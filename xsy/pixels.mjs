const ink='#171433', cream='#fff1c6', gold='#ffbd50', red='#ed6254', aqua='#62f3ca', blue='#5491da', white='#fffbed', pink='#ff92ae', skin='#ffb17e', plum='#694b81';
export function pen(c){
  const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
  function oval(x,y,a,b,color){
    for(let j=-b;j<=b;j++){
      const k=Math.round(a*Math.sqrt(1-j*j/b/b));
      r(x-k,y+j,2*k+1,1,color);
    }
  }
  function line(x,y,u,v,color,w=1){
    const n=Math.max(Math.abs(u-x),Math.abs(v-y),1);
    for(let i=0;i<=n;i++)r(x+(u-x)*i/n,y+(v-y)*i/n,w,w,color);
  }
  function star(x,y,col,s=2){
    r(x-s,y,2*s+1,1,col);r(x,y-s,1,2*s+1,col);r(x,y,1,1,white);
  }
  return {r,oval,line,star};
}
export function character(c, art, blink=false){
  const {r,oval:o,line:l,star}=pen(c);
  function eyes(x=22,y=24,d=6,col=ink){
    for(const i of [-1,1]){
      r(x+d*i-1,y,3,blink?1:5,col);
      if(!blink)r(x+d*i-1,y,1,1,white);
    }
  }
  function head(color,shade){
    o(22,26,16,14,ink);o(22,26,14,12,shade);o(22,24,14,11,color);
  }
  function ears(color){
    for(let i=0;i<2;i++){
      const x=i?29:7;
      r(x,8,9,13,ink);r(x+2,10,5,10,color);r(x+3,13,4,6,pink);
    }
  }
  switch(art){
    case 'driver':case 'cat':case 'deer':{
      const color=art==='cat'?gold:art==='deer'?skin:cream;
      ears(color);head(color,'#cf724e');
      o(22,31,8,5,cream);eyes(22,23,7);
      r(20,28,5,2,ink);r(22,30,1,3,ink);r(19,32,7,1,ink);
      r(9,29,4,2,pink);r(32,29,4,2,pink);
      if(art==='driver'){
        r(7,8,30,8,ink);r(11,5,22,5,ink);r(9,10,26,5,blue);r(13,7,18,6,blue);
        r(8,14,28,2,gold);r(12,16,27,3,ink);star(22,11,gold,3);
      } else if(art==='cat'){
        r(16,14,3,5,red);r(22,14,3,7,red);r(28,14,3,4,red);
        l(20,13,24,5,ink,2);star(26,5,red,4);
      } else {
        for (let i of [-1,1]){
          const x=21+i*7;
          l(x,14,x+i*5,2,cream,3);l(x+i*2,8,x+i*10,5,cream,2);
          r(19+i*15,21,7,10,ink);r(21+i*15,23,3,6,blue);
        }
      }break;
    }
    case 'doctor':case 'book':
      head(skin,'#c9685c');o(22,15,15,8,ink);r(7,15,5,12,ink);r(33,15,5,12,ink);
      r(15,10,10,2,plum);r(14,20,7,3,skin);eyes(22,24,7);
      for(let x of [9,23]){r(x,21,13,2,ink);r(x,29,13,2,ink);r(x,22,2,8,ink);r(x+11,22,2,8,ink)}
      r(21,24,4,2,ink);r(20,33,5,1,ink);
      if(art==='book'){r(9,34,27,9,red);r(21,34,2,9,gold);r(12,36,6,2,cream)}
      else {r(32,27,6,11,white);o(35,38,6,5,aqua);r(31,27,8,2,aqua)}break;
    case 'beetle':
      l(17,13,11,5,ink,2);l(26,13,32,5,ink,2);
      for(let y=18;y<36;y+=7){l(12,y,4,y+3,ink,2);l(31,y,38,y+3,ink,2)}
      o(22,24,14,17,ink);o(22,28,12,11,'#0c9577');o(22,26,11,8,'#61d955');r(21,21,2,18,ink);
      o(22,15,10,7,'#164355');eyes(22,13,5,cream);star(15,26,white,3);star(35,10,gold);break;
    case 'potato':
      o(22,24,15,16,ink);o(22,24,13,14,'#c77445');o(20,22,11,12,'#ffcd69');
      r(12,20,3,2,'#c57949');r(21,13,4,2,cream);r(28,30,2,2,'#a35540');
      eyes(21,22);r(18,30,6,2,ink);r(5,33,34,3,white);r(9,36,26,4,blue);r(14,40,16,2,cream);break;
    case 'knight':
      for(let y=0;y<4;y++)for(let x=0;x<4;x++)r(4+x*9,5+y*9,9,9,(x+y)%2?plum:cream);
      r(10,35,26,4,ink);r(13,32,20,3,ink);r(19,14,12,18,ink);r(15,11,12,10,ink);r(14,7,4,10,ink);
      l(18,15,8,21,ink,7);l(26,13,29,27,ink,5);r(16,16,3,3,white);r(9,24,2,1,cream);l(28,16,30,24,blue,2);break;
    case 'peach':
      o(16,24,12,13,red);o(28,24,12,13,red);o(15,22,11,12,pink);o(29,22,10,12,pink);
      o(22,35,6,4,red);o(15,7,8,4,'#6dc865');r(21,7,3,7,ink);r(10,16,5,3,cream);eyes();break;
    case 'moon':
      o(22,23,16,16,gold);o(20,21,14,14,cream);o(28,17,12,12,'#463772');
      star(31,14,white,4);star(12,6,white);r(9,22,3,3,gold);r(17,31,4,2,gold);break;
    case 'bus':
      r(5,9,34,30,ink);r(7,11,30,24,gold);r(9,13,26,4,ink);r(14,14,16,2,red);r(9,18,26,11,ink);
      r(21,18,2,11,gold);r(9,31,6,3,white);r(29,31,6,3,white);
      r(9,38,6,3,ink);r(29,38,6,3,ink);eyes(22,21,7,aqua);break;
    case 'bowl':
      for(let i=0;i<3;i++){l(14+i*7,16,11+i*7,10,cream,2);l(11+i*7,10,14+i*7,5,cream,2)}
      o(22,24,15,8,white);o(22,28,16,11,blue);r(4,22,37,4,cream);r(15,38,15,3,cream);eyes(22,28);break;
    case 'tile':
      r(8,6,29,35,ink);r(10,8,25,31,aqua);r(10,8,23,28,cream);
      for(let [x,y] of [[16,14],[27,14],[16,29],[27,29],[22,22]]){o(x,y,4,4,y===22?red:ink);o(x,y,1,1,cream)}break;
    case 'sofa':
      r(7,13,31,22,ink);r(9,15,27,16,pink);r(11,33,23,8,ink);r(6,29,33,9,red);r(11,29,23,4,pink);
      for(let x of [3,32]){r(x,23,9,14,ink);r(x+2,25,5,10,pink)}eyes(22,19);break;
    case 'bike':
      for(let x of [11,34]){o(x,30,9,9,ink);o(x,30,7,7,cream);o(x,30,6,6,plum)}
      for(const [a,b,u,v] of [[10,29,17,18],[17,18,22,29],[10,29,22,29],[22,29,30,17],[13,18,30,17],[34,29,29,11]])l(a,b,u,v,aqua,2);
      r(12,15,9,3,ink);r(26,10,9,2,ink);star(10,8,gold);break;
    case 'cactus':
      r(16,7,13,30,'#167866');r(18,6,9,28,'#6fe484');
      for(let i=0;i<2;i++){r(5+i*28,16-i*5,7,14,'#30b37b');r(7+i*19,25-i*5,12,6,'#30b37b')}
      r(13,34,19,7,red);r(11,32,23,3,gold);eyes(22,15,3);star(26,6,pink,4);break;
    case 'door':
      r(8,4,29,38,ink);r(10,6,25,35,'#ab5642');r(12,8,21,31,'#d98451');r(14,12,17,8,cream);
      numbers(c,'527',17,13,ink,1);r(27,27,5,4,gold);r(29,27,2,2,white);r(12,39,21,1,gold);break;
    case 'atom':
      for(let j=0;j<3;j++)for(let i=0;i<120;i++){
        const x=Math.cos(i/19)*19,y=Math.sin(i/19)*7,t=j*Math.PI/3;
        r(21+x*Math.cos(t)-y*Math.sin(t),21+x*Math.sin(t)+y*Math.cos(t),2,2,[aqua,pink,cream][j]);
      }
      o(22,22,5,5,gold);star(14,7,white);star(39,26,white);break;
    case 'skewer':
      for(let x of [8,21]){l(x,41,x+12,6,cream,2);for(let i=0;i<3;i++){r(x+i*3,26-i*8,11,7,'#ae4833');r(x+i*3,26-i*8,10,4,i===1?gold:red);r(x+i*3+3,27-i*8,2,1,cream)}}
      star(8,11,white);break;
    case 'stone':
      r(12,12,20,5,red);r(13,12,4,10,red);o(22,27,18,11,ink);o(22,25,16,8,'#878aa6');o(22,21,14,4,red);
      r(12,20,12,2,cream);eyes(22,26);break;
  }
}
const digits=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'];
export function numbers(c,s,x,y,col,z){
  const {r}=pen(c);
  [...s].forEach((n,i)=>[...digits[n]].forEach((v,j)=>{
    for(let k=0;k<3;k++)if(v&(4>>k))r(x+(4*i+k)*z,y+j*z,z,z,col);
  }));
}
