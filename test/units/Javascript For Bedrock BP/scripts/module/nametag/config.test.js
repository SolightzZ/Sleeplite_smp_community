// Behavioral test for module/nametag/config.js. Run with: node test/unit.js config.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { PREFIX_RANK, PREFIX_ACTIVE, DEFAULT_RANK, ADMIN, PREDEFINED_RANKS, RANK_PREFIX_LENGTH, ACTIVE_PREFIX_LENGTH } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/nametag/config.js';

test('prefixes, default rank and lengths are exact', () => {
   assert.equal(PREFIX_RANK, 'rank:');
   assert.equal(PREFIX_ACTIVE, 'active:');
   assert.equal(ADMIN, 'admin');
   assert.equal(RANK_PREFIX_LENGTH, 5);
   assert.equal(ACTIVE_PREFIX_LENGTH, 7);
   assert.equal(typeof DEFAULT_RANK, 'string');
   assert.ok(DEFAULT_RANK.length > 0);
});
test('PREDEFINED_RANKS is frozen with unique non-empty icons incl. every key', () => {
   assert.ok(Object.isFrozen(PREDEFINED_RANKS));
   for (const k of ['JUNIOR','ADMIN','SMP','VIP','STAFF','GOLD','DIAMOND']) {
      assert.ok(PREDEFINED_RANKS[k], k);
   }
   const vals = Object.values(PREDEFINED_RANKS);
   assert.equal(new Set(vals).size, vals.length);
   assert.ok(vals.every((v) => typeof v === 'string' && v.length > 0));
});
