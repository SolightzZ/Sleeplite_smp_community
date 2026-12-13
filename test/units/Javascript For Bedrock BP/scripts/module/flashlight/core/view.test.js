import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDimension } from '../../../../../mock/minecraft-server.js';
import { calcLightPos, hasPlayerMoved } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/view.js';
import { playerLastPos } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/state.js';
import { THRESHOLD_MOVE } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/config.js';
function fresh(id) { playerLastPos.delete(id); }
test('calcLightPos floors and adds +2 y', () => {
  const dim = makeDimension('minecraft:overworld');
  assert.deepEqual(calcLightPos({x:1.9,y:64.2,z:-2.1}, dim), {x:1,y:66,z:-3});
});
test('calcLightPos null outside height range', () => {
  const dim = makeDimension('minecraft:overworld');
  assert.equal(calcLightPos({x:0,y:319,z:0}, dim), null);
  assert.equal(calcLightPos({x:0,y:-67,z:0}, dim), null);
  assert.deepEqual(calcLightPos({x:0,y:318,z:0}, dim), {x:0,y:320,z:0});
});
test('hasPlayerMoved: first true, tiny move false, larger move true and updates', () => {
  fresh('vm1');
  const tiny = THRESHOLD_MOVE / 2;
  const big = THRESHOLD_MOVE + 0.1;
  assert.equal(hasPlayerMoved('vm1', {x:0,y:0,z:0}), true);
  assert.equal(hasPlayerMoved('vm1', {x:tiny,y:tiny,z:tiny}), false);
  assert.equal(hasPlayerMoved('vm1', {x:big,y:0,z:0}), true);
  assert.deepEqual(playerLastPos.get('vm1'), {x:big,y:0,z:0});
});
