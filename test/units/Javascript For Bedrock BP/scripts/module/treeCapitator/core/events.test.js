import test from 'node:test';
import assert from 'node:assert/strict';
import { BlockPermutation, EquipmentSlot, makeDimension, makeItem, makePlayer } from '../../../../../mock/minecraft-server.js';
import { TreeCapitatorBreakBlock } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/core/events.js';
import { processJobs } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/core/processor.js';
import { JobQueue } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/core/state.js';
function setupTree(dim) {
  for (let y = 64; y <= 66; y++) dim.setBlock({ x: 0, y, z: 0 }, 'minecraft:oak_log');
  dim.setBlock({ x: 1, y: 66, z: 0 }, 'minecraft:oak_leaves');
}
function mkPlayer(id, dim, sneaking = true) {
  const p = makePlayer({ id, name: id, dimension: dim, isSneaking: sneaking, equipment: { [EquipmentSlot.Mainhand]: makeItem('minecraft:iron_axe') } });
  JobQueue.setPlayerLastJobEnd(id, 0);
  return p;
}
function evt(player, dim) {
  return { player, block: dim.getBlock({ x: 0, y: 64, z: 0 }), brokenBlockPermutation: BlockPermutation.resolve('minecraft:oak_log') };
}
test('sneak+axe+real tree queues a job; duplicate/pending and second-job-per-player rejected', () => {
  const dim = makeDimension('minecraft:overworld');
  setupTree(dim);
  const p = mkPlayer('te1', dim);
  TreeCapitatorBreakBlock(evt(p, dim));
  assert.equal(JobQueue.getJobQueueLength(), 1);
  TreeCapitatorBreakBlock(evt(p, dim));
  assert.equal(JobQueue.getJobQueueLength(), 1);
  while (JobQueue.getJobQueueLength()) JobQueue.popJob(0);
  JobQueue.cleanupPlayerState('te1');
});
test('guards: not sneaking / no axe / non-log / isolated log create no job', () => {
  const dim = makeDimension('minecraft:overworld');
  setupTree(dim);
  const quiet = mkPlayer('te2', dim, false);
  TreeCapitatorBreakBlock(evt(quiet, dim));
  const bare = makePlayer({ id: 'te3', name: 'te3', dimension: dim, isSneaking: true });
  JobQueue.setPlayerLastJobEnd('te3', 0);
  TreeCapitatorBreakBlock(evt(bare, dim));
  const stone = mkPlayer('te4', dim);
  const evStone = { player: stone, block: dim.getBlock({ x: 2, y: 64, z: 2 }), brokenBlockPermutation: BlockPermutation.resolve('minecraft:stone') };
  TreeCapitatorBreakBlock(evStone);
  const lone = mkPlayer('te5', dim);
  dim.setBlock({ x: 20, y: 64, z: 20 }, 'minecraft:oak_log');
  TreeCapitatorBreakBlock({ player: lone, block: dim.getBlock({ x: 20, y: 64, z: 20 }), brokenBlockPermutation: BlockPermutation.resolve('minecraft:oak_log') });
  assert.equal(JobQueue.getJobQueueLength(), 0);
  for (const id of ['te2','te3','te4','te5']) JobQueue.cleanupPlayerState(id);
});
test('full flow: queued job processed -> logs cleared to air, items spawned, queue empty', () => {
  const dim = makeDimension('minecraft:overworld');
  setupTree(dim);
  const p = mkPlayer('te6', dim);
  JobQueue.removePending('tree:minecraft:overworld:0,64,0');
  TreeCapitatorBreakBlock(evt(p, dim));
  assert.equal(JobQueue.getJobQueueLength(), 1);
  for (let i = 0; i < 5 && JobQueue.getJobQueueLength(); i++) processJobs();
  assert.equal(JobQueue.getJobQueueLength(), 0);
  assert.equal(dim.getBlock({ x: 0, y: 65, z: 0 }).typeId, 'minecraft:air');
  assert.equal(dim.getBlock({ x: 0, y: 64, z: 0 }).typeId, 'minecraft:air');
  assert.ok(dim.spawnedItems.length >= 2);
  assert.equal(JobQueue.getPlayerJobCount('te6'), 0);
  assert.ok(JobQueue.getPlayerLastJobEnd('te6') > 0);
});
