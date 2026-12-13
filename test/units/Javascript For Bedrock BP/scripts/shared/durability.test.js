// Behavioral test for shared/durability.js. Run with: node test/unit.js durability.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { Durability } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/durability.js';
import { makeItem, makePlayer, EquipmentSlot } from '../../../../../test/units/mock/minecraft-server.js';

function tool(damage, maxDurability) {
   return makeItem('minecraft:diamond_pickaxe', { maxDurability, damage });
}

test('amount 0 or no item does nothing', () => {
   const p = makePlayer({ id: 'dur0' });
   const it = tool(0, 100);
   p._equippable.setEquipment(EquipmentSlot.Mainhand, it);
   Durability.applyDurabilityDamage(p, it, 0);
   Durability.applyDurabilityDamage(p, null, 5);
   assert.equal(it.getComponent('minecraft:durability').damage, 0);
});

test('unbreaking 0 always damages', () => {
   const p = makePlayer({ id: 'dur1' });
   const it = tool(0, 100);
   p._equippable.setEquipment(EquipmentSlot.Mainhand, it);
   Durability.applyDurabilityDamage(p, it, 5, 0);
   assert.equal(it.getComponent('minecraft:durability').damage, 5);
   assert.equal(p._equipmentSlots.get(EquipmentSlot.Mainhand), it);
});

test('broken tool is removed from mainhand and a break sound plays', () => {
   const p = makePlayer({ id: 'dur2' });
   const it = tool(99, 100);
   p._equippable.setEquipment(EquipmentSlot.Mainhand, it);
   Durability.applyDurabilityDamage(p, it, 5, 0);
   assert.equal(it.getComponent('minecraft:durability').damage, 100);
   assert.equal(p._equippable.getEquipment(EquipmentSlot.Mainhand), undefined);
   assert.ok(p.dimension.sounds.some((s) => s.sound === 'random.break'));
});

test('item without a durability component is ignored', () => {
   const p = makePlayer({ id: 'dur3' });
   const it = makeItem('minecraft:apple');
   assert.doesNotThrow(() => Durability.applyDurabilityDamage(p, it, 3));
});
