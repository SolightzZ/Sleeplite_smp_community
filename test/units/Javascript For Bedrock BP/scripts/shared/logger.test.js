// Behavioral test for shared/logger.js. Run with: node test/unit.js logger

import test from 'node:test';
import assert from 'node:assert/strict';
import { logError, logWarn } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/logger.js';

// Unit under test: behavior_packs/Javascript For Bedrock BP/scripts/shared/logger.js
//   export function logError(tag, message, error) {
//      console.error(`[${tag}] ${message}:`, error instanceof Error ? error.message : String(error));
//   }
//   export function logWarn(tag, message) {
//      console.warn(`[${tag}] ${message}`);
//   }

function capture(t, method) {
   const seen = [];
   const orig = console[method];
   console[method] = (...args) => seen.push(args.map(String).join(' '));
   t.after(() => {
      console[method] = orig;
   });
   return seen;
}

test('logError writes [tag] message: error text to console.error', (t) => {
   const seen = capture(t, 'error');
   logError('Tag', 'broke', new Error('boom'));
   assert.equal(seen.length, 1);
   assert.match(seen[0], /\[Tag\] broke: boom/);
});

test('logError stringifies a non-Error value', (t) => {
   const seen = capture(t, 'error');
   logError('T', 'm', 42);
   assert.match(seen[0], /42/);
});

test('logError with a missing error prints "undefined"', (t) => {
   const seen = capture(t, 'error');
   logError('T', 'nothing passed');
   assert.equal(seen[0], '[T] nothing passed: undefined');
});

test('logError with an object error uses String(object), not .message', (t) => {
   const seen = capture(t, 'error');
   logError('T', 'obj', { message: 'hidden', code: 7 });
   // error is not an Error instance, so String(error) is used.
   assert.equal(seen[0], '[T] obj: [object Object]');
});

test('logError with an Error subclass still uses .message', (t) => {
   const seen = capture(t, 'error');
   logError('T', 'sub', new TypeError('wrong type'));
   assert.equal(seen[0], '[T] sub: wrong type');
});

test('logWarn writes [tag] message to console.warn', (t) => {
   const seen = capture(t, 'warn');
   logWarn('W', 'careful');
   assert.equal(seen.length, 1);
   assert.match(seen[0], /\[W\] careful/);
});

test('logWarn does not touch console.error', (t) => {
   const errors = capture(t, 'error');
   const warns = capture(t, 'warn');
   logWarn('W', 'only warn');
   assert.equal(errors.length, 0);
   assert.equal(warns.length, 1);
});
