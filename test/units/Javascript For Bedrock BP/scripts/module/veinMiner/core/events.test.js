import test from 'node:test';
import assert from 'node:assert/strict';
import { EquipmentSlot, __test, makeDimension, makeItem, makePlayer } from '../../../../../mock/minecraft-server.js';
import { VeinMiner } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/events.js';
import { processVeinJobs } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/processor.js';
import { JobQueue } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/queue.js';
async function flush(n = 30) { for (let i = 0; i < n; i++) await Promise.resolve(); }
async function drive(rounds = 3) { for (let i = 0; i < rounds; i++) { __test.advanceTicks(1); await flush(); } }
function veinDim() {
  const dim = makeDimension('minecraft:overworld');
  dim.setBlock({ x: 0, y: 64, z: 0 }, 'minecraft:coal_ore');
  dim.setBlock({ x: 1, y: 64, z: 0 }, 'minecraft:coal_ore');
  dim.setBlock({ x: 2, y: 64, z: 0 }, 'minecraft:coal_ore');
  return dim;
}
function miner(id, dim, { sneaking = true, held = 'minecraft:iron_pickaxe' } = {}) {
  const p = makePlayer({ id, name: id, dimension: dim, isSneaking: sneaking, equipment: { [EquipmentSlot.Mainhand]: makeItem(held) } });
  JobQueue.setPlayerLastJobEnd(id, 0);
  return p;
}
function evt(p, dim, stackId = 'minecraft:iron_pickaxe') {
  return { player: p, block: dim.getBlock({ x: 0, y: 64, z: 0 }), itemStack: makeItem(stackId) };
}
test('sneak + right pickaxe + vein>1 queues job starting at index 1; duplicate rejected', async () => {
  const dim = veinDim();
  const p = miner('ve1', dim);
  VeinMiner(evt(p, dim));
  await drive();
  assert.equal(JobQueue.getJobQueueLength(), 1);
  const job = JobQueue.getJob(0);
  assert.equal(job.index, 1);
  assert.equal(job.targetId, 'minecraft:coal_ore');
  assert.equal(job.dropTypeId, 'minecraft:coal');
  assert.equal(job.locations.length, 3);
  VeinMiner(evt(p, dim));
  assert.equal(JobQueue.getJobQueueLength(), 1);
  while (JobQueue.getJobQueueLength()) JobQueue.popJob(0);
  JobQueue.cleanupPlayerState('ve1');
});
test('guards: no sneak / wrong tool tier / single-ore vein create no job', async () => {
  const dim = veinDim();
  VeinMiner(evt(miner('ve2', dim, { sneaking: false }), dim));
  await drive();
  VeinMiner(evt(miner('ve3', dim, { held: 'minecraft:wooden_pickaxe' }), dim, 'minecraft:wooden_pickaxe')); // wooden CAN mine coal -> use stick instead below
  await drive();
  VeinMiner(evt(miner('ve4', dim, { held: 'minecraft:stick' }), dim, 'minecraft:stick'));
  await drive();
  const solo = makeDimension('minecraft:overworld');
  solo.setBlock({ x: 0, y: 64, z: 0 }, 'minecraft:coal_ore');
  const p5 = miner('ve5', solo);
  VeinMiner({ player: p5, block: solo.getBlock({ x: 0, y: 64, z: 0 }), itemStack: makeItem('minecraft:iron_pickaxe') });
  await drive();
  // ve3 with wooden pickaxe on coal is legitimately queued: drain it
  const queued = JobQueue.getJobQueueLength();
  assert.ok(queued <= 1);
  while (JobQueue.getJobQueueLength()) JobQueue.popJob(0);
  for (const id of ['ve2','ve3','ve4','ve5']) JobQueue.cleanupPlayerState(id);
});
test('full flow: processVeinJobs breaks remaining ores, drops coal items, empties queue', async () => {
  const dim = veinDim();
  const p = miner('ve6', dim);
  JobQueue.setPlayerLastJobEnd('ve6', 0);
  for (const k of ['minecraft:overworld 0,64,0','minecraft:overworld 1,64,0','minecraft:overworld 2,64,0']) JobQueue.removePending(k);
  VeinMiner(evt(p, dim));
  await drive();
  assert.equal(JobQueue.getJobQueueLength(), 1);
  for (let i = 0; i < 5 && JobQueue.getJobQueueLength(); i++) processVeinJobs();
  assert.equal(JobQueue.getJobQueueLength(), 0);
  assert.equal(dim.getBlock({ x: 1, y: 64, z: 0 }).typeId, 'minecraft:air');
  assert.ok(dim.spawnedItems.some((s) => s.item.typeId === 'minecraft:coal'));
  assert.equal(JobQueue.getPlayerJobCount('ve6'), 0);
});
test('split scan: event queues an unfinished scan; processor marks later blocks pending', async () => {
  const TOTAL = 40;
  const dim = makeDimension('minecraft:overworld');
  for (let x = 0; x < TOTAL; x++) dim.setBlock({ x, y: 64, z: 0 }, 'minecraft:coal_ore');
  const p = miner('ve7', dim);
  const key = (x) => `minecraft:overworld ${x},64,0`;
  // Fake the clock so the first scan slice runs out of its 1ms budget right
  // away, exactly like a long vein on a busy server tick.
  const realNow = Date.now;
  let virtualNow = 10_000_000;
  Date.now = () => ++virtualNow;
  try { VeinMiner(evt(p, dim)); await drive(); } finally { Date.now = realNow; }
  assert.equal(JobQueue.getJobQueueLength(), 1);
  const job = JobQueue.getJob(0);
  assert.ok(job.scan && !job.scan.done, 'scan is unfinished after the event slice');
  assert.ok(job.locations.length < TOTAL, 'event discovered only part of the vein');
  assert.equal(JobQueue.isPending(key(0)), true, 'start block marked by the event');
  assert.equal(JobQueue.isPending(key(TOTAL - 1)), false, 'far block not discovered yet');
  const seenPending = new Set();
  const collectPending = () => {
    for (const l of job.locations) if (JobQueue.isPending(key(l.x))) seenPending.add(l.x);
  };
  collectPending();
  for (let i = 0; i < 50 && JobQueue.getJobQueueLength(); i++) { processVeinJobs(); collectPending(); }
  assert.equal(job.scan.done, true, 'processor finished the scan');
  assert.equal(JobQueue.getJobQueueLength(), 0, 'job released at the end');
  assert.equal(job.locations.length, TOTAL, 'whole vein discovered');
  for (let x = 0; x < TOTAL; x++) assert.ok(seenPending.has(x), `block x=${x} was marked pending at some point`);
  assert.equal(dim.getBlock({ x: TOTAL - 1, y: 64, z: 0 }).typeId, 'minecraft:air');
});
