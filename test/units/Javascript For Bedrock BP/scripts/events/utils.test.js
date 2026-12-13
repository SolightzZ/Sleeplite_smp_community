// Behavioral test for events/utils.js. Run with: node test/unit.js utils.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { runEventHandlers, runEventHandlersWithCancel } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/utils.js';
import { captureConsole } from '../../../../../test/units/Javascript For Bedrock BP/support.js';

test('runEventHandlers calls every handler with the event', (t) => {
   captureConsole(t);
   const ev = { x: 1 };
   const seen = [];
   runEventHandlers('T', [(e) => seen.push(e), (e) => seen.push(e)], ev);
   assert.equal(seen.length, 2);
   assert.equal(seen[0], ev);
});

test('runEventHandlers keeps going after a throwing handler', (t) => {
   const c = captureConsole(t);
   let ran = false;
   function bad() { throw new Error('nope'); }
   runEventHandlers('TagX', [bad, () => { ran = true; }], {});
   assert.equal(ran, true);
   assert.ok(c.errors.some((l) => l.includes('[TagX] bad error')));
});

test('runEventHandlersWithCancel stops once event.cancel is true', (t) => {
   captureConsole(t);
   const ev = {};
   let second = false;
   runEventHandlersWithCancel('T', [(e) => { e.cancel = true; }, () => { second = true; }], ev);
   assert.equal(second, false);
});

test('runEventHandlersWithCancel runs all when nobody cancels', (t) => {
   captureConsole(t);
   const ev = {};
   let n = 0;
   runEventHandlersWithCancel('T', [() => { n++; }, () => { n++; }], ev);
   assert.equal(n, 2);
   assert.equal(ev.cancel, undefined);
});
