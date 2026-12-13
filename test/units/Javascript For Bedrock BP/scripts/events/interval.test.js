// Unit test for the tick interval registry of the main pack.
// Run with: node test/unit.js interval

import test from 'node:test';
import assert from 'node:assert/strict';

import { Interval } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/interval.js';

function quiet(run) {
   const original = console.error;
   console.error = () => {};
   try {
      run();
   } finally {
      console.error = original;
   }
}

test('an interval runs only after its tick count', () => {
   let calls = 0;
   Interval.register(() => calls++, 2);

   Interval.tick();
   assert.equal(calls, 0);

   Interval.tick();
   assert.equal(calls, 1);

   Interval.tick();
   assert.equal(calls, 1);

   Interval.tick();
   assert.equal(calls, 2);
});

test('an interval that throws does not stop the next one', () => {
   const calls = [];
   const bad = () => {
      throw new Error('boom');
   };
   bad.toString = () => 'bad';
   Interval.register(bad, 1);
   Interval.register(() => calls.push('next'), 1);

   quiet(() => Interval.tick());

   assert.deepEqual(calls, ['next']);
});

test('an offset shifts the first run without changing the rate', () => {
   const fires = [];
   let tickNo = 0;
   Interval.register(() => fires.push(['a', tickNo]), 4, 1);
   Interval.register(() => fires.push(['b', tickNo]), 4, 3);

   for (let i = 0; i < 8; i++) {
      tickNo++;
      Interval.tick();
   }

   const ticksOf = (name) => fires.filter(([n]) => n === name).map(([, t]) => t);
   assert.deepEqual(ticksOf('a'), [3, 7]);
   assert.deepEqual(ticksOf('b'), [1, 5]);
});
