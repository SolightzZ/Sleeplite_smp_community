import test from 'node:test';
import assert from 'node:assert/strict';
import { EquipmentSlot, __test, makeBlock, makeItem, makePlayer, world } from '../../../../../mock/minecraft-server.js';
import { Registry } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { FlashlightRunInterval } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/runner.js';
import { activeHolders, playerLights } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/state.js';
import { TICK_RECONCILE } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/config.js';
function setup() {
  __test.resetWorldState();
  const dim = world.getDimension('minecraft:overworld');
  const blocks = new Map();
  dim._blocks = blocks;
  dim.getBlock = (p) => {
    const k = `${p.x},${p.y},${p.z}`;
    if (!blocks.has(k)) blocks.set(k, makeBlock({ typeId: 'minecraft:air', location: p, dimension: dim }));
    return blocks.get(k);
  };
  return dim;
}
function lightBlocks(dim) {
  return [...dim._blocks.values()].filter((b) => b.permutation?.type?.id === 'minecraft:light_block' || b.typeId === 'minecraft:light_block');
}
test('interval places a light block for an active holder', () => {
  const dim = setup();
  const p = makePlayer({ id: 'run1', name: 'Holder', location: { x: 2, y: 64, z: 2 }, dimension: dim });
  p._equippable.setEquipment(EquipmentSlot.Mainhand, makeItem('gao:flashlight'));
  Registry.add(p); activeHolders.add('run1');
  FlashlightRunInterval(); FlashlightRunInterval(); FlashlightRunInterval();
  assert.equal(playerLights.has('run1'), true);
  assert.ok(lightBlocks(dim).length >= 1, 'light block placed');
  Registry.remove('run1'); activeHolders.delete('run1');
});
test('holder who drops the flashlight loses the light after TTL + reconcile', () => {
  const dim = setup();
  const p = makePlayer({ id: 'run2', name: 'Dropper', location: { x: 2, y: 64, z: 2 }, dimension: dim });
  p._equippable.setEquipment(EquipmentSlot.Mainhand, makeItem('gao:flashlight'));
  Registry.add(p); activeHolders.add('run2');
  for (let i = 0; i < 3; i++) FlashlightRunInterval();
  assert.equal(playerLights.has('run2'), true);
  // drop flashlight, advance mock tick past held TTL (8), then run until reconcile tick
  p._equippable.setEquipment(EquipmentSlot.Mainhand, undefined);
  __test.advanceTicks(12);
  let guard = 0;
  while (playerLights.has('run2') && guard < TICK_RECONCILE + 10) { FlashlightRunInterval(); guard++; }
  assert.equal(playerLights.has('run2'), false, 'stale light cleaned');
  assert.equal(lightBlocks(dim).length, 0, 'light blocks removed');
  Registry.remove('run2'); activeHolders.delete('run2');
});
test('interval with no holders places nothing', () => {
  const dim = setup();
  activeHolders.clear();
  FlashlightRunInterval();
  assert.equal(lightBlocks(dim).length, 0);
});
