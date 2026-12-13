import test from 'node:test';
import assert from 'node:assert/strict';
import { EquipmentSlot, makeItem, makePlayer } from '../../../../mock/minecraft-server.js';
import { dy } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/help/help_Durability.js';
function loreText(item) { return (item?.getLore?.() ?? []).join('\n'); }
test('dy stamps §8@player lore on inventory sword with durability line', () => {
  const sword = makeItem('minecraft:iron_sword', { maxDurability: 250, damage: 50 });
  const p = makePlayer({ id: 'dy1', name: 'Hero', inventory: [sword] });
  dy(p);
  const t = loreText(sword);
  assert.ok(t.includes('§8@Hero§r'), 'lore has player tag');
  assert.ok(t.includes('Durability'), `lore names durability:\n${t}`);
  assert.ok(t.includes('200'), `remaining durability 200 shown:\n${t}`);
});
test('dy stamps armor lore on equipped chestplate', () => {
  const chest = makeItem('minecraft:iron_chestplate', { maxDurability: 240, damage: 40 });
  const p = makePlayer({ id: 'dy2', name: 'Tank' });
  p._equippable.setEquipment(EquipmentSlot.Chest, chest);
  dy(p);
  const t = loreText(chest);
  assert.ok(t.includes('§8@Tank§r'));
  assert.ok(t.length > 20, `armor lore written:\n${t}`);
});
test('dy second call does not duplicate the match lore line', () => {
  const sword = makeItem('minecraft:iron_sword', { maxDurability: 250, damage: 0 });
  const p = makePlayer({ id: 'dy3', name: 'Hero3', inventory: [sword] });
  dy(p); const first = loreText(sword);
  dy(p); const second = loreText(sword);
  assert.equal(second, first);
});
test('dy invalid player writes nothing and does not throw observably', () => {
  const before = makePlayer({ id: 'dy4', inventory: [makeItem('minecraft:iron_sword', { maxDurability: 10 })] });
  dy(null); dy(undefined);
  dy(before);
  // valid player with empty inventory: no crash, its own (empty) inventory stays empty
  const empty = makePlayer({ id: 'dy5' });
  dy(empty);
  assert.equal(empty._inventory.getItem(0), undefined);
});
