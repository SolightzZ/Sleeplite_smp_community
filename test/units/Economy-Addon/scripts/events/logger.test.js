import test from 'node:test';
import assert from 'node:assert/strict';
import { logError } from '../../../../../behavior_packs/Economy-Addon/scripts/events/logger.js';

// Unit under test: behavior_packs/Economy-Addon/scripts/events/logger.js
//   export function logError(tag, message, error) {
//      console.warn(`[Economy][${tag}] ${message}: ${error?.message ?? error}`);
//   }
// It only formats one line and calls console.warn. No @minecraft import,
// so no mock setup is needed here.

function captureWarn(t) {
   const seen = [];
   const orig = console.warn;
   console.warn = (...args) => seen.push(args.map(String).join(' '));
   t.after(() => {
      console.warn = orig;
   });
   return seen;
}

test('logger (Economy): Error object uses its message, tag and text are prefixed', (t) => {
   const seen = captureWarn(t);
   logError('Shop', 'boom', new Error('bad thing'));
   assert.equal(seen.length, 1);
   assert.equal(seen[0], '[Economy][Shop] boom: bad thing');
});

test('logger (Economy): a plain string error is printed as-is', (t) => {
   const seen = captureWarn(t);
   logError('Shop', 'plain', 'oops');
   assert.equal(seen[0], '[Economy][Shop] plain: oops');
});

test('logger (Economy): a missing error prints "undefined" (error?.message ?? error)', (t) => {
   const seen = captureWarn(t);
   logError('Shop', 'no error passed');
   assert.equal(seen[0], '[Economy][Shop] no error passed: undefined');
});

test('logger (Economy): an object without message falls back to String(object)', (t) => {
   const seen = captureWarn(t);
   const err = { code: 7 };
   logError('Shop', 'obj', err);
   // err.message is undefined, so ?? falls back to the object itself.
   assert.equal(seen[0], '[Economy][Shop] obj: [object Object]');
});

test('logger (Economy): an Error with an empty message prints nothing after the colon', (t) => {
   const seen = captureWarn(t);
   logError('Shop', 'empty', new Error(''));
   assert.equal(seen[0], '[Economy][Shop] empty: ');
});
