import test from 'node:test';
import assert from 'node:assert/strict';
import { TreeCapitatorBreakBlock } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/core/events.js';
import { JobQueue } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/core/state.js';
import { processJobs } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/core/processor.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/index.js';

test('index re-exports the tree capitator event, queue and processor', () => {
   assert.equal(index.TreeCapitatorBreakBlock, TreeCapitatorBreakBlock);
   assert.equal(index.JobQueue, JobQueue);
   assert.equal(index.processJobs, processJobs);
});
