import test from 'node:test';
import assert from 'node:assert/strict';
import { EquipmentSlot, makeDimension, makeItem, makePlayer, system } from '../../../../../mock/minecraft-server.js';
import { processVeinJobs } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/processor.js';
import { JobQueue } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/queue.js';
import { createVeinScan, stepVeinScan } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/scanner.js';
function pushJob(overrides = {}) {
  const dim = overrides.dimension ?? makeDimension('minecraft:overworld');
  const player = overrides.player ?? makePlayer({ id: 'vp-proc', name: 'vp-proc', dimension: dim, equipment: { [EquipmentSlot.Mainhand]: makeItem('minecraft:iron_pickaxe') } });
  dim.setBlock({ x: 0, y: 64, z: 0 }, 'minecraft:coal_ore');
  dim.setBlock({ x: 1, y: 64, z: 0 }, 'minecraft:coal_ore');
  const job = { player, playerId: player.id, dimension: dim, targetId: 'minecraft:coal_ore', dropTypeId: 'minecraft:coal', pickaxeTypeId: 'minecraft:iron_pickaxe', locations: [{ x: 0, y: 64, z: 0 }, { x: 1, y: 64, z: 0 }], index: 0, startTick: system.currentTick, fortuneLevel: 0, unbreakingLevel: 0, brokenCount: 0, xpAccumulated: 0, ...overrides };
  JobQueue.pushJob(job);
  JobQueue.addPending(`minecraft:overworld 0,64,0`);
  JobQueue.incrementPlayerJobCount(player.id);
  return { job, dim, player };
}
test('empty queue no-op resets index', () => {
  JobQueue.setLastProcessedIndex(2);
  processVeinJobs();
  assert.equal(JobQueue.getLastProcessedIndex(), 0);
});
test('job breaks ores to air and spawns drops', () => {
  const { dim, player } = pushJob();
  processVeinJobs();
  assert.equal(JobQueue.getJobQueueLength(), 0);
  assert.equal(dim.getBlock({ x: 0, y: 64, z: 0 }).typeId, 'minecraft:air');
  assert.ok(dim.spawnedItems.some((s) => s.item.typeId === 'minecraft:coal'));
  assert.equal(JobQueue.getPlayerJobCount(player.id), 0);
});
test('malformed job dropped; wrong-tool job dropped without breaking', () => {
  pushJob({ locations: null, index: 0 });
  processVeinJobs();
  assert.equal(JobQueue.getJobQueueLength(), 0);
  const bare = makePlayer({ id: 'vp-bare', name: 'vp-bare', equipment: { [EquipmentSlot.Mainhand]: makeItem('minecraft:stick') } });
  pushJob({ player: bare });
  processVeinJobs();
  assert.equal(JobQueue.getJobQueueLength(), 0);
});
test('a job that is still scanning finishes the scan inside the processor', () => {
  const dim = makeDimension('minecraft:overworld');
  dim.setBlock({ x: 0, y: 64, z: 0 }, 'minecraft:coal_ore');
  dim.setBlock({ x: 1, y: 64, z: 0 }, 'minecraft:coal_ore');
  const player = makePlayer({ id: 'vp-scan', name: 'vp-scan', dimension: dim, equipment: { [EquipmentSlot.Mainhand]: makeItem('minecraft:iron_pickaxe') } });

  const scan = createVeinScan(dim.getBlock({ x: 0, y: 64, z: 0 }), 'minecraft:coal_ore');
  stepVeinScan(scan, 0); // no time given: the scan is still unfinished, like after a caught event
  assert.equal(scan.done, false);

  JobQueue.pushJob({ player, playerId: player.id, dimension: dim, targetId: 'minecraft:coal_ore', dropTypeId: 'minecraft:coal', pickaxeTypeId: 'minecraft:iron_pickaxe', locations: scan.locations, scan, pendingMarked: scan.locations.length, index: 0, startTick: system.currentTick, fortuneLevel: 0, unbreakingLevel: 0, brokenCount: 0, xpAccumulated: 0 });
  JobQueue.incrementPlayerJobCount(player.id);

  processVeinJobs();

  assert.equal(scan.done, true, 'processor finished the scan');
  assert.equal(JobQueue.getJobQueueLength(), 0, 'job released after the scan ended');
  assert.equal(dim.getBlock({ x: 1, y: 64, z: 0 }).typeId, 'minecraft:air');
  JobQueue.cleanupPlayerState(player.id);
});

test('timed-out job dropped', () => {
  pushJob({ startTick: system.currentTick - 100000 });
  processVeinJobs();
  assert.equal(JobQueue.getJobQueueLength(), 0);
});
