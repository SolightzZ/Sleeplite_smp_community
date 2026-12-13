// Behavioral test for module/nametag/core/nametag.js. Run with: node test/unit.js nametag.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { refreshNameTag, refreshNameTagOnJoin } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/nametag/core/nametag.js';
import { DEFAULT_RANK } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/nametag/config.js';
import { makePlayer } from '../../../../../../../test/units/mock/minecraft-server.js';

test('no ranks -> default rank prefix; active rank wins; invalid -> false', () => {
   const plain = makePlayer({ id: 'nt1', name: 'Steve' });
   assert.equal(refreshNameTag(plain), true);
   assert.equal(plain.nameTag, `${DEFAULT_RANK} Steve`);
   const ranked = makePlayer({ id: 'nt2', name: 'Alex', tags: ['rank:VIP', 'active:VIP'] });
   assert.equal(refreshNameTag(ranked), true);
   assert.equal(ranked.nameTag, 'VIP Alex');
   const ownedNoActive = makePlayer({ id: 'nt3', name: 'Bob', tags: ['rank:GOLD'] });
   assert.equal(refreshNameTag(ownedNoActive), true);
   assert.equal(ownedNoActive.nameTag, 'Bob', 'owned but none active shows plain name');
   const stray = makePlayer({ id: 'nt4', name: 'Eve', tags: ['active:HL'] });
   assert.equal(refreshNameTag(stray), true);
   assert.equal(stray.nameTag, 'HL Eve');
   assert.equal(refreshNameTag(null), false);
   assert.equal(refreshNameTagOnJoin, refreshNameTag);
});
