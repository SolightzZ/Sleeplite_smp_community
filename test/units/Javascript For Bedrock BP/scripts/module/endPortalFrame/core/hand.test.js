// Behavioral test for module/endPortalFrame/core/hand.js. Run with: node test/unit.js hand.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { see, eat, hit, say, sound } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/endPortalFrame/core/hand.js';
import { makePlayer, makeItem, __test } from '../../../../../mock/minecraft-server.js';

test('see reports inventory presence only', () => {
   const p = makePlayer({ id: 'hd1', inventory: [makeItem('minecraft:sniffer_egg', { amount: 2 })] });
   assert.equal(see(p, 'minecraft:sniffer_egg'), true);
   assert.equal(see(p, 'minecraft:mace'), false);
   assert.equal(see(null, 'minecraft:mace'), false);
});
test('eat consumes one item next tick: stack decrements, last item clears slot', () => {
   const p = makePlayer({ id: 'hd2', inventory: [makeItem('minecraft:sniffer_egg', { amount: 2 }), makeItem('minecraft:mace')] });
   eat(p, 'minecraft:sniffer_egg');
   assert.equal(p._inventory.getItem(0).amount, 2, 'deferred');
   __test.advanceTicks(1);
   assert.equal(p._inventory.getItem(0).amount, 1);
   eat(p, 'minecraft:mace');
   __test.advanceTicks(1);
   assert.equal(p._inventory.getItem(1), undefined);
   assert.doesNotThrow(() => eat(null, 'minecraft:mace'));
});
test('hit applies damage next tick only for positive pain; say sets action bar; sound plays', () => {
   const p = makePlayer({ id: 'hd3' });
   hit(p, 4);
   assert.equal(p.damageTaken ?? 0, 0);
   __test.advanceTicks(1);
   assert.equal(p.damageTaken, 4);
   hit(p, 0); hit(p, -3); hit(null, 5);
   __test.advanceTicks(1);
   assert.equal(p.damageTaken, 4);
   say(p, 'hello portal');
   __test.advanceTicks(1);
   assert.ok(p.onScreenDisplay.calls.some((c) => c.fn === 'setActionBar' && c.text === 'hello portal'));
   sound(p, 'random.click');
   __test.advanceTicks(1);
   assert.ok(p.dimension.sounds.some((s) => s.sound === 'random.click'));
});
