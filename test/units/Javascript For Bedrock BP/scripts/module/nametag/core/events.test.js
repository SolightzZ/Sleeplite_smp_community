// Behavioral test for module/nametag/core/events.js. Run with: node test/unit.js events.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { chatRankPlayerJoin, chatRankItemUse } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/nametag/core/events.js';
import { DEFAULT_RANK } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/nametag/config.js';
import { __test, makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';

async function flush(n = 6) { for (let i = 0; i < n; i++) await Promise.resolve(); }
async function drive(rounds = 3) { for (let i = 0; i < rounds; i++) { __test.advanceTicks(1); for (let j = 0; j < 30; j++) await Promise.resolve(); } }
test('join refreshes the nametag; invalid joiner ignored', () => {
   const p = makePlayer({ id: 'ne1', name: 'Steve', tags: ['rank:VIP', 'active:VIP'] });
   chatRankPlayerJoin({ player: p });
   assert.equal(p.nameTag, 'VIP Steve');
   const plain = makePlayer({ id: 'ne2', name: 'Alex' });
   chatRankPlayerJoin({ player: plain });
   assert.equal(plain.nameTag, `${DEFAULT_RANK} Alex`);
   assert.doesNotThrow(() => chatRankPlayerJoin({ player: null }));
});
test('item use by admin opens rank manager; non-admin/missing source ignored', async (_t) => {
   uiMock.__test.reset();
   const user = makePlayer({ id: 'ne3', name: 'User1', tags: [] });
   chatRankItemUse({ source: user });
   await flush();
   assert.equal(uiMock.__test.shown.length, 0);
   const admin = makePlayer({ id: 'ne4', name: 'Admin1', tags: ['admin'] });
   uiMock.__test.queueResponse({ canceled: true });
   chatRankItemUse({ source: admin });
   await drive();
   assert.equal(uiMock.__test.shown.length, 1);
   assert.ok(uiMock.__test.shown[0].titleText.includes('Manager Ranks'));
   assert.doesNotThrow(() => chatRankItemUse({}));
   assert.doesNotThrow(() => chatRankItemUse({ source: null }));
});
