import test from 'node:test';
import assert from 'node:assert/strict';
import { boardA, boardB, dimEnd, dimNames, endSpawnY, loreDimension, loreKiller, loreLocation, msgDied, msgDropError, namespace, playerType } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/dropheads/config.js';
test('exact dropheads config + message templates contain placeholders', () => {
  assert.equal(namespace, 'bluefirefroggy');
  assert.equal(boardA, 'Deaths');
  assert.equal(boardB, 'DeathsPlus');
  assert.equal(playerType, 'minecraft:player');
  assert.equal(dimEnd, 'minecraft:the_end');
  assert.equal(endSpawnY, 64);
  assert.ok(msgDied.includes('{name}') && msgDied.includes('{dim}'));
  assert.ok(msgDropError.includes('{name}'));
  assert.ok(loreKiller.includes('{killer}'));
  assert.ok(loreLocation.includes('{x}'));
  assert.ok(loreDimension.includes('{dim}'));
  assert.equal(dimNames['minecraft:overworld'] !== undefined || dimNames.overworld !== undefined, true);
});
