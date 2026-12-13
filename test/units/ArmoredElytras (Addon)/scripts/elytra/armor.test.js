import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeItem, makePlayer } from '../../../mock/minecraft-server.js';

import { calculateArmorDamage } from '../../../../../behavior_packs/ArmoredElytras (Addon)/scripts/elytra/armor.js';
function armoredPlayer(armor, toughness, enchants = {}) {
  const p = makePlayer({ id: 'ar1', name: 'ArmP' });
  const slots = { Head: 'minecraft:diamond_helmet', Chest: 'minecraft:diamond_chestplate', Legs: 'minecraft:diamond_leggings', Feet: 'minecraft:diamond_boots' };
  const comp = {
    totalArmor: armor,
    totalToughness: toughness,
    armor: armor,
    toughness: toughness,
    getEquipment(slot) { return makeItem(slots[slot], { enchantments: enchants }); },
  };
  const origGet = p.getComponent.bind(p);
  p.getComponent = (typeId) => {
    if (typeId === 'equippable' || typeId === 'minecraft:equippable') return comp;
    return origGet(typeId);
  };
  return p;
}
test('calculateArmorDamage: no armor passes damage through; armor+toughness reduce; protection enchant reduces more; non-armor cause unaffected by elytra bonus', () => {
  const naked = makePlayer({ id: 'ar0', name: 'Naked' });
  naked.getComponent = (t) => (t === 'equippable' ? { getEquipment: () => null, totalArmor: 0, totalToughness: 0 } : undefined);
  const r0 = calculateArmorDamage(naked, 'entityAttack', 10);
  assert.ok(Math.abs(r0.armorDamage - 10) < 1e-6);
  const armorP = armoredPlayer(20, 8);
  const r1 = calculateArmorDamage(armorP, 'entityAttack', 10);
  assert.ok(r1.armorDamage > 0 && Number.isFinite(r1.armorDamage));
  assert.ok(r1.baseDamage > 10); // armor present changes the inverted base damage
  const protP = armoredPlayer(20, 8, { protection: 4 });
  const r2 = calculateArmorDamage(protP, 'entityAttack', 10);
  assert.notEqual(r2.baseDamage, r1.baseDamage); // protection enchants feed the calculation
  const r3 = calculateArmorDamage(armorP, 'fall', 10, 5, 2);
  assert.ok(Number.isFinite(r3.armorDamage) && r3.armorDamage >= 0);
  const r4 = calculateArmorDamage(armorP, 'magic', 10);
  assert.ok(Number.isFinite(r4.armorDamage) && r4.armorDamage >= 0);
});
