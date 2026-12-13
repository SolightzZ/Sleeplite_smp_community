// Behavioral test for shared/errorHandler.js. Run with: node test/unit.js errorHandler

import test from 'node:test';
import assert from 'node:assert/strict';
import { guard } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/errorHandler.js';
import { captureConsole } from '../../../../../test/units/Javascript For Bedrock BP/support.js';

test('guard returns the value of fn', (t) => {
   captureConsole(t);
   assert.equal(guard('T', 'label', () => 42), 42);
});

test('guard logs the error and returns undefined', (t) => {
   const c = captureConsole(t);
   const value = guard('TagY', 'boom', () => {
      throw new Error('nope');
   });
   assert.equal(value, undefined);
   assert.ok(c.errors.some((l) => l.includes('[TagY] boom')));
   assert.ok(c.errors.some((l) => l.includes('nope')));
});

test('guard does not log on success', (t) => {
   const c = captureConsole(t);
   guard('T', 'label', () => 1);
   assert.equal(c.errors.length, 0);
   assert.equal(c.warns.length, 0);
});
