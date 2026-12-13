import test from 'node:test';
import assert from 'node:assert/strict';
import { patchNotesData } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/report/data/patch-notes.js';
test('patch notes: non-empty sections each with category + string items', () => {
  assert.ok(Array.isArray(patchNotesData) && patchNotesData.length > 0);
  for (const s of patchNotesData) {
    assert.equal(typeof s.category, 'string');
    assert.ok(s.category.length > 0);
    assert.ok(Array.isArray(s.items) && s.items.length > 0);
    for (const it of s.items) assert.equal(typeof it, 'string');
  }
});
