import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeItem, makePlayer } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
import { calculateArmorDamage } from '../../../../../behavior_packs/ArmoredElytras (Addon)/scripts/elytra/armor.js';
function setup(t) { t.mock.method(console, 'warn', () => {}); t.mock.method(console, 'error', () => {}); __test.resetWorldState(); uiMock.__test.reset(); }
function fireStartup() {
  const comps = {};
  __test.emitStartup({
    itemComponentRegistry: { registerCustomComponent(id, comp) { comps[id] = comp; } },
    blockComponentRegistry: { registerCustomComponent(id, comp) { comps[id] = comp; } },
    customCommandRegistry: { registerCommand() {} },
  });
  return comps;
}

import '../../../../../behavior_packs/ArmoredElytras (Addon)/scripts/elytra/system.js';
test('system registers rme:custom_elytra custom component at startup', () => {
  setup({ mock: { method: () => {} } });
  const comps = fireStartup();
  assert.ok('rme:custom_elytra' in comps);
  assert.equal(__test.listeners('afterEvents', 'entityHurt') >= 1, true);
});

function armoredPlayer(id, armorBonus, maxDurability) {
  // Handler skips vanilla elytra (type === 'vanilla'); a custom id + params takes the armor path.
  const p = makePlayer({ id, name: 'Flyer', equipment: { Chest: makeItem('rme:custom_elytra_armor', { damage: 0, maxDurability }) } });
  const origGet = p.getComponent.bind(p);
  p.getComponent = (t) => {
    if (t === 'minecraft:health' || t === 'health') return { currentValue: 20 };
    return origGet(t);
  };
  // HandleArmor in system.js reads armorData/enchantments/maxDurability (camelCase). getColytraData reads the stored JSON.
  p._params = { type: 'custom', armorData: { armor: armorBonus, toughness: 0 }, enchantments: [], maxDurability };
  return p;
}
function withParams(item, params) {
  const comp = { customComponentParameters: { params, armorData: params?.armorData ?? params } };
  const orig = item.getComponent.bind(item);
  item.getComponent = (t) => {
    if (t === 'equippable' || t === 'minecraft:equippable' || t === 'rme:custom_elytra') return comp;
    return orig(t);
  };
  item.getDynamicProperty = () => JSON.stringify(params);
  return item;
}

test('beforeEvents entityHurt lowers damage when elytra armor applies', () => {
  setup({ mock: { method: () => {} } });
  fireStartup();
  const p = armoredPlayer('el-hurt1', 10, 432);
  withParams(p._equipmentSlots.get('Chest'), p._params);
  const ev = { hurtEntity: p, damage: 10, damageSource: { cause: 'entityAttack' } };
  __test.emit('beforeEvents', 'entityHurt', ev);
  const expect = calculateArmorDamage(p, 'entityAttack', 10, 10, 0, []);
  assert.ok(ev.damage < 10, 'damage reduced: ' + ev.damage);
  assert.ok(Math.abs(ev.damage - expect.armorDamage) < 1e-6, `armorDamage ${expect.armorDamage} got ${ev.damage}`);
});

test('beforeEvents entityHurt leaves damage when params carry no armor and no enchantments', () => {
  setup({ mock: { method: () => {} } });
  fireStartup();
  const p = armoredPlayer('el-hurt2', 0, 432);
  withParams(p._equipmentSlots.get('Chest'), { armorData: {}, enchantments: [], maxDurability: 432 });
  const ev = { hurtEntity: p, damage: 10, damageSource: { cause: 'entityAttack' } };
  __test.emit('beforeEvents', 'entityHurt', ev);
  assert.equal(ev.damage, 10);
});

test('beforeEvents entityHurt ignores non-player hurtEntity', () => {
  setup({ mock: { method: () => {} } });
  fireStartup();
  const zombie = makePlayer({ id: 'el-hurt3', name: 'Zed' });
  zombie.typeId = 'minecraft:zombie';
  zombie.getComponent = () => undefined;
  const ev = { hurtEntity: zombie, damage: 10, damageSource: { cause: 'entityAttack' } };
  __test.emit('beforeEvents', 'entityHurt', ev);
  assert.equal(ev.damage, 10);
});

test('beforeEvents entityHurt wears elytra durability after damage', () => {
  setup({ mock: { method: () => {} } });
  fireStartup();
  const p = armoredPlayer('el-hurt4', 10, 432);
  const item = p._equipmentSlots.get('Chest');
  withParams(item, p._params);
  const ev = { hurtEntity: p, damage: 10, damageSource: { cause: 'entityAttack' } };
  __test.emit('beforeEvents', 'entityHurt', ev);
  __test.advanceTicks(2);
  const dur = item.getComponent('durability') ?? item.getComponent('minecraft:durability');
  assert.ok(dur, 'durability component present');
  assert.ok(dur.damage > 0, 'elytra took wear: damage=' + dur.damage);
});

test('afterEvents entityHurt drains stored absorption by damage, never below zero', () => {
  setup({ mock: { method: () => {} } });
  fireStartup();
  const p = makePlayer({ id: 'el-abs1', name: 'Abs' });
  p.setDynamicProperty('rme:absorption', 5);
  __test.emit('afterEvents', 'entityHurt', { hurtEntity: p, damage: 3 });
  assert.equal(p.getDynamicProperty('rme:absorption'), 2);
  __test.emit('afterEvents', 'entityHurt', { hurtEntity: p, damage: 99 });
  assert.equal(p.getDynamicProperty('rme:absorption'), 0);
});
