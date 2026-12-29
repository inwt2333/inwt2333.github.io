// Each sequence describes physical gestures, independent of the answers stamped on tickets.
function relic(id,art,sequence,name,hint,story,fx){
  return {id,art,sequence:sequence.split(' '),name,hint,story,fx};
}
export const lost=[
  relic('echo','bus','horn horn horn','第三声喇叭','左上角那辆小车，连按三次。','前两声是司机按的。第三声是山按的。\n山也堵在了回家的路上。','fleet'),
  relic('twin','cat','atom cat','第二只猫','先敲量子物理，再找爆炸猫。','实验组的猫和对照组的猫同时要求报销。财务只认一只。现在盒子里关的是财务。','twins'),
  relic('whale','bowl','whale','一小碗海','天上那头鲸的背上有一盏灯。','鲸说海太重，只能带一碗。它每天绕这里游一圈，给没见过海的人闻闻。','whales'),
  relic('tide','moon','dive','湿掉的月亮','把天上的月亮往海里拖。也可以选中它按 ↓。','月亮掉进海里，天空露出一只猫眼。你以为自己在看风景，其实你站在门外。','bubbles'),
  relic('post','moon','moon luna','撤回的标点','听过 yxy 的话，再敲天上的月亮。','她打了很久，删到只剩一个句号。你抬头看，它还亮着。','float'),
  relic('duet','deer','deer whale','右耳的海','先找戴耳机的鹿，再去摸鲸。','左耳是夏天，右耳是鲸落。把耳机摘下，发现刚才听到的海浪，是操场上最后一排人在翻试卷。','rain'),
  relic('salad','potato','potato bowl','小王的工牌','把土豆沙拉送回二餐。','工号 0001。入职时是土豆，离职时是沙拉。食堂开具了两份证明，另一份给了勺子。','potatoes'),
  relic('history','book','book door','一张请假条','听完近代史，去敲老行政楼的门。','事由写的是“回到昨天补课”。落款是明天。马老师批了四个字，注意时差。','mirror'),
  relic('stairs','door','knight beetle peach','不存在的楼层','按车身的数字，依次敲 05、02、07 号座位。','电梯停在了五楼和二楼之间。第七个出来的人拎着一楼，说楼下没人，他就带上来了。','flip'),
  relic('rent','bike','bike bus','两轮校巴','让追风者追上校园巴士。','扣费 1.5 元。你抬头一看，整辆车都长出了脚蹬。前排负责骑，后排负责说快到了。','rush'),
  relic('strict','doctor','doctor doctor doctor','三个签名','同一扇窗，严格、严格、再严格。','严格审核了严格对严格的审核。审核意见是“请回避与申请人的直系同名关系”。','ghost'),
  relic('outsider','cactus','cactus bell','反向入境章','在 Mexico 按车门下车。','边检从你口袋里搜出一把闵行的雨。属于活体，不能带出去。窗户只好替你下了。','summer'),
  relic('red','skewer','skewer stone','一串冰壶','老胖的微辣需要一块很重的冰。','老板问怎么烤。你说两面各三分钟。冰壶队说谢谢，这是他们第一次有主场。','ice'),
  relic('seat','peach','peach sofa','匿名坐垫','那个想匿名作证的座位，需要心理咨询。','沙发问它想成为什么。它说，站票。\n咨询结束后，两把椅子一起走回了宿舍。','float'),
  relic('tile','tile','tile knight','第九列棋盘','日麻缺一人。去找国际象棋借一匹马。','白马走了个日，刚好嵌进一张白板。三家盯着那张牌，谁也不敢先说它像一筒。','flip'),
  relic('blink','beetle','beetle lamp','半张太阳','金龟子会追光，车头有一盏。','虫子把车灯当月亮。司机把虫子当红灯。两个误会凑在一起，终于有个人过了马路。','bugs'),
  relic('portrait','driver','portrait','过期的明天','最后一排的空座缺张证件照。','相纸背面写着“如本人和照片不符，请以照片为准”。今天，照片替你去上了早八。','copies'),
  relic('recursive','bus','bus driver','一枚套票','校园巴士坐的那辆车，谁在开？','司机摘下帽子，里面还有一个司机。你向最小的那位出示车票，他说太大了，看不见尽头。','fleet'),
  relic('clock','atom','dial','五点二十七分','标题里的 527 和车上一样，也有开关。','时钟掉了一颗螺丝。现在每过一分钟，都会有个没赶上车的人回到站台，刚好来得及。','rewind')
];

export function discover(history){
  const match=lost.findLast(({sequence})=>sequence.every((s,i)=>history.at(i-sequence.length)===s));
  return match?[match.id]:[];
}
export function collection(raw){
  try{
    const saved=JSON.parse(raw);
    if(Array.isArray(saved))return new Set(saved.filter(id=>lost.some(item=>id===item.id)));
  }catch{}
  return new Set();
}
