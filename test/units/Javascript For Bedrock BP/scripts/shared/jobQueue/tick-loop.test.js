import test from 'node:test';
import assert from 'node:assert/strict';
import { system } from '../../../../mock/minecraft-server.js';
import { createJobQueue } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/jobQueue/facade.js';
import { processJobQueue } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/jobQueue/tick-loop.js';

const CFG = { blocksPerTickBase: 2, tickBudgetMs: 1000, jobTimeoutTicks: 1000, maxJobsPerTick: 4 };

function hooks(overrides = {}) {
   return {
      tag: 'test',
      cfg: CFG,
      getTool: () => ({ typeId: 'minecraft:iron_pickaxe' }),
      breakBlock: () => true,
      isFinished: (job) => job.index >= job.locations.length,
      cleanup: () => {},
      ...overrides,
   };
}

function job(overrides = {}) {
   return {
      player: { isValid: true },
      playerId: 'p1',
      locations: [{ x: 0, y: 64, z: 0 }],
      index: 0,
      startTick: system.currentTick,
      ...overrides,
   };
}

test('empty queue resets the rotating index', () => {
   const facade = createJobQueue();
   facade.setLastProcessedIndex(3);
   processJobQueue(facade, hooks());
   assert.equal(facade.getLastProcessedIndex(), 0);
});

test('malformed job is logged, cleaned and dropped', (t) => {
   const orig = console.error;
   console.error = () => {};
   t.after(() => { console.error = orig; });

   const facade = createJobQueue();
   facade.pushJob(job({ locations: null }));
   let cleaned = 0;
   processJobQueue(facade, hooks({ cleanup: () => cleaned++ }));

   assert.equal(cleaned, 1);
   assert.equal(facade.getJobQueueLength(), 0);
});

test('job with an invalid player or an old start tick is dropped', () => {
   const facade = createJobQueue();
   let cleaned = 0;
   facade.pushJob(job({ player: { isValid: false } }));
   processJobQueue(facade, hooks({ cleanup: () => cleaned++ }));

   facade.pushJob(job({ startTick: system.currentTick - 10000 }));
   processJobQueue(facade, hooks({ cleanup: () => cleaned++ }));

   assert.equal(cleaned, 2);
   assert.equal(facade.getJobQueueLength(), 0);
});

test('job without a tool is dropped without breaking blocks', () => {
   const facade = createJobQueue();
   let broken = 0;
   facade.pushJob(job());
   processJobQueue(facade, hooks({ getTool: () => undefined, breakBlock: () => { broken++; return true; } }));

   assert.equal(broken, 0);
   assert.equal(facade.getJobQueueLength(), 0);
});

test('job breaks up to blocksPerTickBase blocks, damages the tool and moves the index', () => {
   const facade = createJobQueue();
   const locations = [{ x: 0, y: 64, z: 0 }, { x: 1, y: 64, z: 0 }, { x: 2, y: 64, z: 0 }];
   facade.pushJob(job({ locations }));

   const brokenAt = [];
   const damages = [];
   processJobQueue(facade, hooks({
      breakBlock: (_job, loc) => { brokenAt.push(loc.x); return true; },
      damageTool: (_job, tool, count) => damages.push(count),
   }));

   assert.deepEqual(brokenAt, [0, 1]);
   assert.deepEqual(damages, [2]);
   assert.equal(facade.getJobQueueLength(), 1, 'one block is still left');
   assert.equal(facade.getJob(0).index, 2);
});

test('finished job is cleaned and removed; skipped bad locations do not count', () => {
   const facade = createJobQueue();
   let cleanupJob = null;
   facade.pushJob(job({ locations: [null, { x: 5, y: 64, z: 0 }] }));

   processJobQueue(facade, hooks({ cleanup: (j) => { cleanupJob = j; } }));

   assert.ok(cleanupJob);
   assert.equal(facade.getJobQueueLength(), 0);
});

test('advanceScan runs before breaking and gets the tick budget', () => {
   const facade = createJobQueue();
   facade.pushJob(job());
   let seen = null;

   processJobQueue(facade, hooks({ advanceScan: (_job, ctx) => { seen = ctx; } }));

   assert.equal(typeof seen.startTime, 'number');
   assert.equal(seen.tickBudgetMs, 1000);
});

test('a throwing job is isolated and the next job still runs', () => {
   const facade = createJobQueue();
   const player = { isValid: true };
   facade.pushJob(job({ player, playerId: 'bad' }));
   facade.pushJob(job({ player, playerId: 'good' }));

   const broken = [];
   const cleaned = [];
   processJobQueue(facade, hooks({
      breakBlock: (j, _loc) => {
         if (j.playerId === 'bad') throw new Error('boom');
         broken.push(j.playerId);
         return true;
      },
      cleanup: (j) => { cleaned.push(j.playerId); },
   }));

   assert.deepEqual(broken, ['good']);
   assert.ok(cleaned.includes('bad'), 'throwing job is cleaned up');
   assert.equal(facade.getJobQueueLength(), 0);
});
