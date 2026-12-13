import test from 'node:test';
import assert from 'node:assert/strict';
import { createJobQueue } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/jobQueue/facade.js';

test('facade forwards the queue API to its own queue', () => {
   const facade = createJobQueue();
   facade.pushJob({ id: 'j1' });
   facade.pushJob({ id: 'j2' });

   assert.equal(facade.getJobQueueLength(), 2);
   assert.equal(facade.getJob(1).id, 'j2');

   facade.setLastProcessedIndex(1);
   facade.incrementLastProcessedIndex();
   assert.equal(facade.getLastProcessedIndex(), 2);

   facade.popJob(0);
   assert.equal(facade.getJobQueueLength(), 1);
   assert.equal(facade.getJob(0).id, 'j2');
});

test('pending marks are per facade', () => {
   const a = createJobQueue();
   const b = createJobQueue();

   assert.equal(a.isPending('k'), false);
   a.addPending('k');
   assert.equal(a.isPending('k'), true);
   assert.equal(b.isPending('k'), false);

   a.removePending('k');
   assert.equal(a.isPending('k'), false);
});

test('player job counts increment, decrement and clear at zero', () => {
   const facade = createJobQueue();
   const id = 'p1';

   assert.equal(facade.getPlayerJobCount(id), 0);
   facade.incrementPlayerJobCount(id);
   facade.incrementPlayerJobCount(id);
   assert.equal(facade.getPlayerJobCount(id), 2);
   facade.decrementPlayerJobCount(id);
   assert.equal(facade.getPlayerJobCount(id), 1);
   facade.decrementPlayerJobCount(id);
   assert.equal(facade.getPlayerJobCount(id), 0);
});

test('cooldown timestamps default to 0 and cleanup clears that facade only', () => {
   const a = createJobQueue();
   const b = createJobQueue();
   const id = 'p2';

   assert.equal(a.getPlayerLastJobEnd(id), 0);
   a.setPlayerLastJobEnd(id, 1234);
   assert.equal(a.getPlayerLastJobEnd(id), 1234);

   a.incrementPlayerJobCount(id);
   b.incrementPlayerJobCount(id);
   b.setPlayerLastJobEnd(id, 99);

   a.cleanupPlayerState(id);

   assert.equal(a.getPlayerJobCount(id), 0);
   assert.equal(a.getPlayerLastJobEnd(id), 0);
   assert.equal(b.getPlayerJobCount(id), 1);
   assert.equal(b.getPlayerLastJobEnd(id), 99);
});
