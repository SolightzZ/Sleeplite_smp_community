import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeItem, makePlayer, world } from '../../mock/minecraft-server.js';
import * as uiMock from '../../mock/minecraft-server-ui.js';
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.advanceTicks(2); __test.resetWorldState(); uiMock.__test.reset(); }
function fireStartup() {
  const comps = {};
  __test.emitStartup({
    itemComponentRegistry: { registerCustomComponent(id, comp) { comps[id] = comp; } },
    blockComponentRegistry: { registerCustomComponent(id, comp) { comps[id] = comp; } },
    customCommandRegistry: { registerCommand() {} },
  });
  return comps;
}

import '../../../../behavior_packs/SilentHill (Addon)/scripts/durability_manager.js';
function toolItem(typeId, { tags = [], maxDurability = 100, damage = 0, enchants = {}, components = ['item:has_durability'] } = {}) {
  const item = makeItem(typeId, { maxDurability, damage, enchantments: enchants });
  item.getTags = () => [...tags];
  item.hasTag = (t) => tags.includes(t);
  item.hasComponent = (c) => components.includes(c);
  return item;
}
function blockAt(dim, x, y, z, typeId, { above = 'minecraft:air', tags = [] } = {}) {
  const b = dim.setBlock({ x, y, z }, typeId);
  b.tags = tags;
  b.getTags = () => tags;
  b.above = () => ({ typeId: above });
  b.center = () => ({ x: x + 0.5, y: y + 0.5, z: z + 0.5 });
  return b;
}
test('durability_manager: registers component; mine damage (double for tools), unbreaking save, break at max, creative immune', () => {
  setup({ mock: { method: () => {} } });
  const comps = fireStartup();
  __test.advanceTicks(2); // system.run subscriptions (interact/hurt)
  const comp = comps['item:has_durability'];
  assert.ok(comp);
  const dim = world.getDimension('minecraft:overworld');
  const sword = toolItem('minecraft:iron_sword', { tags: ['minecraft:is_sword'], maxDurability: 10 });
  const p = makePlayer({ id: 'dm1', name: 'Miner', equipment: { Mainhand: sword }, dimension: dim });
  p._gameMode = 'survival';
  comp.onMineBlock({ source: p, itemStack: sword });
  assert.equal(sword.getComponent('minecraft:durability').damage, 2); // tool => double
  const stick = toolItem('minecraft:stick', { tags: [], maxDurability: 10 });
  const p2 = makePlayer({ id: 'dm2', name: 'Miner2', equipment: { Mainhand: stick }, dimension: dim });
  comp.onMineBlock({ source: p2, itemStack: stick });
  assert.equal(stick.getComponent('minecraft:durability').damage, 1);
  // unbreaking III: chance 1/4 to damage; force save with random > 0.25
  const ub = toolItem('minecraft:iron_pickaxe', { tags: ['minecraft:is_pickaxe'], maxDurability: 10, enchants: { unbreaking: 3 } });
  const p3 = makePlayer({ id: 'dm3', name: 'Miner3', equipment: { Mainhand: ub }, dimension: dim });
  const orig = Math.random; Math.random = () => 0.99;
  try { comp.onMineBlock({ source: p3, itemStack: ub }); } finally { Math.random = orig; }
  assert.equal(ub.getComponent('minecraft:durability').damage, 0);
  // break at max
  const fragile = toolItem('minecraft:iron_sword', { tags: ['minecraft:is_sword'], maxDurability: 2, damage: 0 });
  const p4 = makePlayer({ id: 'dm4', name: 'Miner4', equipment: { Mainhand: fragile }, dimension: dim });
  comp.onMineBlock({ source: p4, itemStack: fragile });
  assert.equal(p4._equippable.getEquipment('Mainhand'), undefined);
  assert.ok(dim.sounds.some((s) => s.sound === 'random.break'));
  // creative immune
  const kept = toolItem('minecraft:iron_sword', { tags: ['minecraft:is_sword'], maxDurability: 10 });
  const pc = makePlayer({ id: 'dm5', name: 'Creative', equipment: { Mainhand: kept }, dimension: dim, gameMode: 'Creative' });
  comp.onMineBlock({ source: pc, itemStack: kept });
  assert.equal(kept.getComponent('minecraft:durability').damage, 0);
});
test('durability_manager: sword durability bonus, shovel path, armor hurt wear, ignorable causes skip', () => {
  setup({ mock: { method: () => {} } });
  const comps = fireStartup();
  __test.advanceTicks(2);
  const comp = comps['item:has_durability'];
  const dim = world.getDimension('minecraft:overworld');
  const swordEv = { itemStack: { hasTag: (t) => t === 'minecraft:is_sword' }, durabilityDamage: 2 };
  comp.onBeforeDurabilityDamage(swordEv);
  assert.equal(swordEv.durabilityDamage, 1);
  const shovel = toolItem('minecraft:iron_shovel', { tags: ['minecraft:is_shovel'] });
  const dirt = blockAt(dim, 0, 64, 0, 'minecraft:dirt');
  comp.onUseOn({ itemStack: shovel, block: dirt });
  assert.equal(dirt.typeId, 'minecraft:grass_path');
  const stone = blockAt(dim, 1, 64, 0, 'minecraft:stone');
  comp.onUseOn({ itemStack: shovel, block: stone });
  assert.equal(stone.typeId, 'minecraft:stone');
  // armor wear on entityHurt (registered via system.run -> afterEvents.entityHurt)
  const chest = toolItem('minecraft:iron_chestplate', { maxDurability: 5, damage: 4, components: ['item:has_durability'] });
  const armorP = makePlayer({ id: 'dm6', name: 'ArmoredHit', equipment: { Chest: chest }, dimension: dim });
  __test.emit('afterEvents', 'entityHurt', { hurtEntity: armorP, damageSource: { cause: 'entityAttack' } });
  assert.equal(armorP._equippable.getEquipment('Chest'), undefined); // broke at max
  const chest2 = toolItem('minecraft:iron_chestplate', { maxDurability: 10, damage: 0, components: ['item:has_durability'] });
  const armorP2 = makePlayer({ id: 'dm7', name: 'ArmoredHit2', equipment: { Chest: chest2 }, dimension: dim });
  const orig = Math.random; Math.random = () => 0;
  try { __test.emit('afterEvents', 'entityHurt', { hurtEntity: armorP2, damageSource: { cause: 'fall' } }); } finally { Math.random = orig; }
  assert.equal(chest2.getComponent('minecraft:durability').damage, 0); // fall is ignorable
});
