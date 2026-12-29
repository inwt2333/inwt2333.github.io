import test from 'node:test';
import assert from 'node:assert/strict';
import { lost, discover, collection } from '../xsy/lost.mjs';

test('secrets follow knocks in order and a chain can overlap',()=>{
  assert.deepEqual(discover(['cat','atom']),[]);
  assert.deepEqual(discover(['atom','cat']),['twin']);
  assert.deepEqual(discover(['honK','horn','horn']),[]);
  assert.deepEqual(discover(['other','horn','horn','horn']),['echo']);
  assert.deepEqual(discover(['knight','beetle','peach']),['stairs']);
  assert.deepEqual(discover(['deer','whale']),['duet']);
});
test('19 discoverable items and an intact found-property record',()=>{
  assert.equal(lost.length,19);
  for(const item of lost){
    assert.ok(item.hint && item.story && item.name && item.art);
    assert.deepEqual(discover(item.sequence),[item.id]);
  }
  assert.deepEqual([...collection('["echo","echo","no"]')],['echo']);
  assert.equal(collection('broken').size,0);
  assert.equal(collection('null').size,0);
});
