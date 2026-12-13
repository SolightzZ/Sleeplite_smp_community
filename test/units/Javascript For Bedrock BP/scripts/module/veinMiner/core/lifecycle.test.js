import test from 'node:test';
import assert from 'node:assert/strict';
import { finalizeAndCleanupState } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/lifecycle.js';
import { JobQueue } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/queue.js';
import { makeDimension } from '../../../../../mock/minecraft-server.js';
test('finalize removes pending for every location, decrements count, stamps end', () => {
  const dim = makeDimension('minecraft:overworld');
  const locations = [{ x: 0, y: 64, z: 0 }, { x: 1, y: 64, z: 0 }];
  for (const l of locations) JobQueue.addPending(`minecraft:overworld ${l.x},${l.y},${l.z}`);
  JobQueue.incrementPlayerJobCount('vl-player');
  const before = Date.now();
  finalizeAndCleanupState({ playerId: 'vl-player', dimension: dim, locations, brokenCount: 0, xpAccumulated: 0, targetId: 'minecraft:coal_ore', dropTypeId: 'minecraft:coal' });
  for (const l of locations) assert.equal(JobQueue.isPending(`minecraft:overworld ${l.x},${l.y},${l.z}`), false);
  assert.equal(JobQueue.getPlayerJobCount('vl-player'), 0);
  assert.ok(JobQueue.getPlayerLastJobEnd('vl-player') >= before);
});
