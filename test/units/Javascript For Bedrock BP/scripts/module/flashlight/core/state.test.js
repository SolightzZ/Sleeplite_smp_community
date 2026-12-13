import test from 'node:test';
import assert from 'node:assert/strict';
import { activeHolders, playerLastPos, playerLights } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/state.js';
test('shared maps/set start empty and are mutable singletons', () => {
  assert.ok(playerLights instanceof Map); assert.equal(playerLights.size, 0);
  assert.ok(playerLastPos instanceof Map);
  assert.ok(activeHolders instanceof Set);
  playerLights.set('x', {x:1,y:2,z:3,dimId:'d'});
  assert.equal(playerLights.get('x').x, 1);
  playerLights.delete('x');
});
