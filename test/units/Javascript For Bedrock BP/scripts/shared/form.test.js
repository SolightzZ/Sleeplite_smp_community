// Behavioral test for shared/form.js. Run with: node test/unit.js form

import test from 'node:test';
import assert from 'node:assert/strict';
import { showForm } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/form.js';
import { captureConsole } from '../../../../../test/units/Javascript For Bedrock BP/support.js';

const fakeForm = (result) => ({ show: () => result });

test('showForm passes a selection to onResult', async (t) => {
   captureConsole(t);
   const seen = [];
   await showForm(fakeForm(Promise.resolve({ canceled: false, selection: 2 })), {}, 'T', 'lbl', (res) => seen.push(res.selection));
   assert.deepEqual(seen, [2]);
});

test('showForm calls onCancel when the form is closed', async (t) => {
   captureConsole(t);
   const seen = [];
   await showForm(fakeForm(Promise.resolve({ canceled: true })), {}, 'T', 'lbl', () => 0, (res) => seen.push(res.canceled));
   assert.deepEqual(seen, [true]);
});

test('showForm logs a rejected form and calls onCancel with no response', async (t) => {
   const c = captureConsole(t);
   let cancelArgs = 'not called';
   await showForm(
      fakeForm(Promise.reject(new Error('form broke'))),
      {},
      'TagZ',
      'open error',
      () => 0,
      (...args) => {
         cancelArgs = args;
      },
   );
   assert.ok(c.errors.some((l) => l.includes('[TagZ] open error')));
   assert.ok(c.errors.some((l) => l.includes('form broke')));
   assert.deepEqual(cancelArgs, []);
});

test('showForm works without callbacks', async (t) => {
   captureConsole(t);
   const res = await showForm(fakeForm(Promise.resolve({ canceled: false, selection: 0 })), {}, 'T', 'lbl');
   assert.equal(res.selection, 0);
});
