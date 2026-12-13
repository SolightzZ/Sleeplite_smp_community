import test from 'node:test';
import assert from 'node:assert/strict';
import { EquipmentSlot, makeDimension, makeItem, makePlayer, system } from '../../../../../mock/minecraft-server.js';
import { processJobs } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/core/processor.js';
import { JobQueue } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/core/state.js';
function pushJob(overrides = {}) {
  const dim = overrides.dimension ?? makeDimension('minecraft:overworld');
  const player = overrides.player ?? makePlayer({ id: 'tp-proc', name: 'tp-proc', dimension: dim, equipment: { [EquipmentSlot.Mainhand]: makeItem('minecraft:iron_axe') } });
  const job = { player, playerId: player.id, dimension: dim, typeId: 'minecraft:oak_log', locations: [{ x: 0, y: 64, z: 0 }, { x: 0, y: 65, z: 0 }], index: 0, startTick: system.currentTick, treeKey: 'tree:proc', brokenCount: 0, ...overrides };
  JobQueue.pushJob(job);
  JobQueue.addPending(job.treeKey);
  JobQueue.incrementPlayerJobCount(player.id);
  dim.setBlock({ x: 0, y: 64, z: 0 }, 'minecraft:oak_log');
  dim.setBlock({ x: 0, y: 65, z: 0 }, 'minecraft:oak_log');
  return { job, dim, player };
}
test('empty queue no-op resets index', () => {
  JobQueue.setLastProcessedIndex(3);
  processJobs();
  assert.equal(JobQueue.getLastProcessedIndex(), 0);
});
test('job breaks logs to air, spawns log items, cleans pending/count', () => {
  const { dim, player } = pushJob();
  processJobs();
  assert.equal(JobQueue.getJobQueueLength(), 0);
  assert.equal(dim.getBlock({ x: 0, y: 64, z: 0 }).typeId, 'minecraft:air');
  assert.equal(dim.spawnedItems.length, 2);
  assert.ok(dim.spawnedItems.every((s) => s.item.typeId === 'minecraft:oak_log'));
  assert.equal(JobQueue.isPending('tree:proc'), false);
  assert.equal(JobQueue.getPlayerJobCount(player.id), 0);
});
test('job without axe (switched tool) is dropped without breaking', () => {
  const bare = makePlayer({ id: 'tp-bare', name: 'tp-bare', equipment: { [EquipmentSlot.Mainhand]: makeItem('minecraft:stick') } });
  pushJob({ player: bare, treeKey: 'tree:proc-bare' });
  processJobs();
  assert.equal(JobQueue.getJobQueueLength(), 0);
});
test('malformed job dropped through the shared guard (same as veinMiner)', () => {
  pushJob({ locations: null, index: 0, treeKey: 'tree:proc-malformed' });
  processJobs();
  assert.equal(JobQueue.getJobQueueLength(), 0);
})
test('timed-out job (startTick far past) dropped', () => {
  pushJob({ startTick: system.currentTick - 10000, treeKey: 'tree:proc-old' });
  processJobs();
  assert.equal(JobQueue.getJobQueueLength(), 0);
});
