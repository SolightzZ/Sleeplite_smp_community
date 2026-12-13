import test from 'node:test';
import assert from 'node:assert/strict';
import { JobQueue } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/jobQueue/job-queue.js';

test('pushJob appends and getJob reads by index', () => {
   const queue = new JobQueue();
   queue.pushJob('a');
   queue.pushJob('b');
   assert.equal(queue.getJobQueueLength(), 2);
   assert.equal(queue.getJob(0), 'a');
   assert.equal(queue.getJob(1), 'b');
   assert.equal(queue.getJob(9), undefined);
});

test('popJob fills the hole with the last job and shrinks the queue', () => {
   const queue = new JobQueue();
   queue.pushJob('a');
   queue.pushJob('b');
   queue.pushJob('c');

   queue.popJob(0);
   assert.equal(queue.getJobQueueLength(), 2);
   assert.equal(queue.getJob(0), 'c');
   assert.equal(queue.getJob(1), 'b');

   queue.popJob(1);
   assert.equal(queue.getJobQueueLength(), 1);
   assert.equal(queue.getJob(0), 'c');
});

test('popJob on an empty queue does not throw', () => {
   const queue = new JobQueue();
   assert.doesNotThrow(() => queue.popJob(0));
   assert.equal(queue.getJobQueueLength(), 0);
});

test('lastProcessedIndex defaults to 0 and can be set and incremented', () => {
   const queue = new JobQueue();
   assert.equal(queue.getLastProcessedIndex(), 0);
   queue.setLastProcessedIndex(4);
   assert.equal(queue.getLastProcessedIndex(), 4);
   queue.incrementLastProcessedIndex();
   assert.equal(queue.getLastProcessedIndex(), 5);
});
