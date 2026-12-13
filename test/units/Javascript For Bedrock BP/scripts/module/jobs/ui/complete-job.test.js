import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeItem, makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { completeJob, giveDiamond } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/ui/complete-job.js';
import { jobs, pendingDelivery, playerJobMap } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/core/state.js';
async function flush(n = 50) { for (let i = 0; i < n; i++) await Promise.resolve(); }
function totalDiamonds(p) { return p._inventory._slots.reduce((s, i) => s + (i?.typeId === 'minecraft:diamond' ? i.amount : 0), 0); }
test('giveDiamond fills existing diamond stack then empty slots; full inventory rejects', () => {
  const p = makePlayer({ id: 'jb-g1', inventory: [makeItem('minecraft:diamond', { amount: 60 })] });
  assert.equal(giveDiamond(p, 10), true);
  assert.equal(totalDiamonds(p), 70);
  assert.equal(giveDiamond(null, 1), false);
  const full = makePlayer({ id: 'jb-g2', inventorySize: 1, inventory: [makeItem('minecraft:stone', { amount: 64 })] });
  assert.equal(giveDiamond(full, 64), false);
  assert.ok(full.messages.length >= 1);
});
test('completeJob with no active job warns and opens main menu', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  const p = makePlayer({ id: 'jb-g3', name: 'NoJob' });
  playerJobMap.delete('jb-g3');
  uiMock.__test.queueResponse({ canceled: true });
  completeJob(p);
  __test.advanceTicks(1); await flush();
  assert.ok(p.messages.some((m) => String(m).includes('ไม่มีงาน')));
  assert.ok(uiMock.__test.shown.some((f) => String(f.titleText).includes('Job')), 'main menu opened');
});
test('delivery pays diamonds, removes items, stores pending delivery, clears rider', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  jobs.length = 0; pendingDelivery.clear(); playerJobMap.clear();
  const job = { id: 4242, owner: 'owner1', ownerName: 'Owner', status: 'taken', takenBy: 'jb-del', items: [{ id: 'minecraft:stone', amount: 5, diamond: 3 }] };
  jobs.push(job);
  const p = makePlayer({ id: 'jb-del', name: 'Rider', inventory: [makeItem('minecraft:stone', { amount: 10 })] });
  playerJobMap.set('jb-del', 4242);
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  completeJob(p);
  __test.advanceTicks(1); await flush();
  assert.equal(totalDiamonds(p), 3);
  const stones = p._inventory._slots.reduce((s, i) => s + (i?.typeId === 'minecraft:stone' ? i.amount : 0), 0);
  assert.equal(stones, 5);
  assert.equal(playerJobMap.has('jb-del'), false);
  assert.equal(job.status, 'done');
  assert.deepEqual(pendingDelivery.get(4242), { ownerName: 'Owner', items: [{ id: 'minecraft:stone', amount: 5 }] });
  jobs.length = 0; pendingDelivery.clear(); playerJobMap.clear();
});
