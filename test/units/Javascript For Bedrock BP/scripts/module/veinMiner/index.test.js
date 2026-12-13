import test from 'node:test';
import assert from 'node:assert/strict';
import { VeinMiner } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/events.js';
import { JobQueue } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/queue.js';
import { processVeinJobs } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/processor.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/index.js';

test('index re-exports the vein miner event, queue and processor', () => {
   assert.equal(index.VeinMiner, VeinMiner);
   assert.equal(index.JobQueue, JobQueue);
   assert.equal(index.processVeinJobs, processVeinJobs);
});
