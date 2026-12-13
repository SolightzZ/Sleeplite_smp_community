// Unit test for the sort mode names of the inventory sorter.
// Run with: node test/unit.js sorter-mode

import test from 'node:test';
import assert from 'node:assert/strict';

import { normalizeMode } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/utils/mode.js';

test('normalizeMode maps a mode name to its value', () => {
   assert.equal(normalizeMode('type'), 'type');
   assert.equal(normalizeMode('low'), 'asc');
   assert.equal(normalizeMode('max'), 'desc');
   assert.equal(normalizeMode('LOW'), 'asc');
});

test('normalizeMode maps a number to the mode at that index', () => {
   assert.equal(normalizeMode(1), 'asc');
});

test('normalizeMode falls back to type for an unknown value', () => {
   assert.equal(normalizeMode('unknown-mode'), 'type');
   assert.equal(normalizeMode(undefined), 'type');
   assert.equal(normalizeMode(99), 'type');
});
