// Unit test for the job queue of the main pack.
// Run with: node test/unit.js jobQueue

import test from 'node:test';
import assert from 'node:assert/strict';

import { JobQueue, createJobQueue, processJobQueue } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/jobQueue.js';

test('pushJob adds jobs in order', () => {
   const queue = new JobQueue();
   queue.pushJob('a');
   queue.pushJob('b');
   assert.equal(queue.getJobQueueLength(), 2);
   assert.equal(queue.getJob(0), 'a');
   assert.equal(queue.getJob(1), 'b');
});

test('popJob fills the hole with the last job', () => {
   const queue = new JobQueue();
   queue.pushJob('a');
   queue.pushJob('b');
   queue.pushJob('c');

   queue.popJob(0);

   assert.equal(queue.getJobQueueLength(), 2);
   assert.equal(queue.getJob(0), 'c');
   assert.equal(queue.getJob(1), 'b');
});

test('popJob on the last slot only shrinks the queue', () => {
   const queue = new JobQueue();
   queue.pushJob('a');
   queue.popJob(0);
   assert.equal(queue.getJobQueueLength(), 0);
});

test('lastProcessedIndex can be read and moved', () => {
   const queue = new JobQueue();
   assert.equal(queue.getLastProcessedIndex(), 0);
   queue.setLastProcessedIndex(4);
   queue.incrementLastProcessedIndex();
   assert.equal(queue.getLastProcessedIndex(), 5);
});

test('each facade owns its pending set, counts and cooldowns', () => {
   const a = createJobQueue();
   const b = createJobQueue();

   a.addPending('job:1');
   assert.equal(a.isPending('job:1'), true);
   assert.equal(b.isPending('job:1'), false, 'facades do not share pending marks');

   a.incrementPlayerJobCount('p1');
   assert.equal(a.getPlayerJobCount('p1'), 1);
   assert.equal(b.getPlayerJobCount('p1'), 0, 'facades do not share player counts');

   a.setPlayerLastJobEnd('p1', 1234);
   assert.equal(b.getPlayerLastJobEnd('p1'), 0, 'facades do not share cooldowns');

   a.removePending('job:1');
   assert.equal(a.isPending('job:1'), false);
});

test('cleanupPlayerState drops count and last end time for that facade only', () => {
   const a = createJobQueue();
   const b = createJobQueue();
   const id = 'player-cleanup-test';
   a.incrementPlayerJobCount(id);
   a.setPlayerLastJobEnd(id, 1234);
   b.incrementPlayerJobCount(id);

   a.cleanupPlayerState(id);

   assert.equal(a.getPlayerJobCount(id), 0);
   assert.equal(a.getPlayerLastJobEnd(id), 0);
   assert.equal(b.getPlayerJobCount(id), 1, 'cleanup of one facade leaves the other alone');
});

test('player job count goes up and clears at one', () => {
   const facade = createJobQueue();
   const id = 'player-count-test';
   assert.equal(facade.getPlayerJobCount(id), 0);

   facade.incrementPlayerJobCount(id);
   facade.incrementPlayerJobCount(id);
   assert.equal(facade.getPlayerJobCount(id), 2);

   facade.decrementPlayerJobCount(id);
   assert.equal(facade.getPlayerJobCount(id), 1);

   facade.decrementPlayerJobCount(id);
   assert.equal(facade.getPlayerJobCount(id), 0);
});

test('processJobQueue drops a malformed job through the cleanup hook', () => {
   const facade = createJobQueue();
   facade.pushJob({ playerId: 'x', locations: null, index: 0 });
   let cleaned = 0;
   processJobQueue(facade, {
      tag: 'test',
      cfg: { blocksPerTickBase: 1, tickBudgetMs: 5, jobTimeoutTicks: 100 },
      getTool: () => ({}),
      breakBlock: () => true,
      isFinished: () => true,
      cleanup: () => cleaned++,
   });
   assert.equal(cleaned, 1);
   assert.equal(facade.getJobQueueLength(), 0);
});

test('processJobQueue isolates a throwing job and still processes the next one', () => {
   const facade = createJobQueue();
   const player = { isValid: true };
   facade.pushJob({ player, playerId: 'bad', locations: [{ x: 1, y: 2, z: 3 }], index: 0, startTick: 0 });
   facade.pushJob({ player, playerId: 'good', locations: [{ x: 4, y: 5, z: 6 }], index: 0, startTick: 0 });

   const broken = [];
   let cleanedBad = false;
   processJobQueue(facade, {
      tag: 'test',
      cfg: { blocksPerTickBase: 1, tickBudgetMs: 5, jobTimeoutTicks: 10000, maxJobsPerTick: 4 },
      getTool: () => ({}),
      breakBlock: (job, loc) => {
         if (job.playerId === 'bad') throw new Error('boom');
         broken.push(loc.x);
         return true;
      },
      isFinished: (job) => job.index >= job.locations.length,
      cleanup: (job) => {
         if (job.playerId === 'bad') cleanedBad = true;
      },
   });

   assert.equal(cleanedBad, true, 'throwing job is cleaned up');
   assert.deepEqual(broken, [4], 'next job still processed this round');
   assert.equal(facade.getJobQueueLength(), 0);
});
