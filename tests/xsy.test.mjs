import test from 'node:test';
import assert from 'node:assert/strict';
import * as game from '../xsy/app.mjs';

test('the manifest has all 19 named passengers with two different paths each', () => {
  assert.deepEqual(game.favorites.map(p => p.name).sort(), [
    '严格','金龟子','石头壶','韩岳成的屁股','马楠','yxy','校园巴士','二餐教工餐厅',
    'ヨルシカ','日麻','国际象棋','心理咨询','追风者','土豆沙拉','Mexico','老行政楼527',
    '量子物理','老胖烧烤','爆炸猫'
  ].sort());
  for (const p of game.favorites) {
    assert.ok(p.line && p.art);
    assert.equal(new Set(p.answers.map(a=>a.label)).size, 2);
    assert.equal(new Set(p.answers.map(a=>a.text)).size, 2);
  }
});

test('passenger files preserve the original bios and reference links', () => {
  const files = Object.fromEntries(game.favorites.map(p => [p.name,p.profile]));
  assert.match(files['严格']?.blurb ?? '', /新国立博士后/);
  assert.match(files['马楠'].blurb, /交大马克思主义学院长聘副教授，研究中国近现代史/);
  assert.match(files.yxy.verdict, /白月光/);
  for (const file of Object.values(files)) {
    assert.ok(file.kicker && file.verdict && file.blurb);
    for (const link of file.links) assert.ok(link.label && (link.url==='/' || link.url.startsWith('https://')));
  }
  assert.equal(Object.values(files).flatMap(f=>f.links).length,10);
  assert.equal(files['严格'].links[0].url,'https://grahamyan.github.io/');
  assert.deepEqual(files['马楠'].links,[{label:'马楠交大主页',url:'https://ma.sjtu.edu.cn/info/1196/3174.htm'}]);
  assert.deepEqual(files['韩岳成的屁股'].links,[{label:'韩岳成主页',url:'/'}]);
  assert.equal(files['日麻'].links[0].url,'https://shiyixiao05.github.io/pairi-riichi-mahjong/#resources');
});

test('distinct checks unlock the ticket, revisiting changes its outcome without adding stamps', () => {
  const data = [0,0,0,0];
  assert.equal(game.route(data), 'locked');
  data[0]=1;
  assert.equal(game.route(data), 'locked');
  data[4]=0;
  assert.equal(game.route(data), 'home');
  data[2]=data[3]=1;
  assert.equal(game.route(data), 'away');
  assert.equal(game.route(game.favorites.map(()=>1)), 'loop');
});

test('old or corrupt tickets cannot grant progress', () => {
  assert.deepEqual(game.restore('oops'), []);
  assert.deepEqual(game.restore('{"x":5}'), []);
  assert.deepEqual(game.restore('[0,"1",null,1,3]'), [0,null,null,1,null]);
  assert.equal(game.route(game.restore('[0,"1",null,1,3]')), 'locked');
});
