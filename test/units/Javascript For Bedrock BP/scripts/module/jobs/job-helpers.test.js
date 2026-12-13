import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeItem, makePlayer } from '../../../../mock/minecraft-server.js';
import { jobs, ownerNotifyMap, playerJobMap, timerMap } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/core/state.js';
import { createJobData, deleteJobData, hasOwnerNotify, stopTimer } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/core/job.js';
import { buildInventoryMap, countItem, getPlayerById, totalDiamond } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/utils/inventory.js';
import { Registry } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
test('countItem/buildInventoryMap sum stacks; totalDiamond sums job items', () => {
  const p = makePlayer({ id: 'jb-h1', inventory: [makeItem('minecraft:stone', { amount: 3 }), makeItem('minecraft:stone', { amount: 4 }), makeItem('minecraft:apple', { amount: 1 })] });
  assert.equal(countItem(p._inventory, 'minecraft:stone'), 7);
  assert.equal(buildInventoryMap(p._inventory).get('minecraft:apple'), 1);
  assert.equal(totalDiamond({ items: [{ diamond: 3 }, { diamond: 4 }] }), 7);
});
test('createJobData assigns id and appends; deleteJobData removes; save scheduled does not throw', () => {
  const before = jobs.length;
  const job = { owner: 'jb-h1', ownerName: 'Steve', status: 'open', items: [] };
  createJobData(job);
  assert.equal(typeof job.id, 'number');
  assert.equal(jobs.length, before + 1);
  deleteJobData(job.id);
  assert.equal(jobs.length, before);
  deleteJobData(999999);
  __test.advanceTicks(2); // flush save run
});
test('getPlayerById via Registry; timers stop; owner notify flag', () => {
  const p = makePlayer({ id: 'jb-h2' });
  Registry.add(p);
  assert.equal(getPlayerById('jb-h2'), p);
  assert.equal(getPlayerById('nope'), null);
  Registry.remove('jb-h2');
  timerMap.set('jb-h2', { startTick: 0 });
  stopTimer('jb-h2');
  assert.equal(timerMap.has('jb-h2'), false);
  stopTimer('jb-h2');
  assert.equal(hasOwnerNotify('jb-h3'), false);
  ownerNotifyMap.set('jb-h3', new Set([1]));
  assert.equal(hasOwnerNotify('jb-h3'), true);
  ownerNotifyMap.delete('jb-h3');
  assert.equal(playerJobMap instanceof Map, true);
});
