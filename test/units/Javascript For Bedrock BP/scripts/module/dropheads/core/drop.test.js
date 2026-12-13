// Behavioral test for module/dropheads/core/drop.js. Run with: node test/unit.js drop.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { dropHead } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/dropheads/core/drop.js';
import { makePlayer, EntityDamageCause } from '../../../../../mock/minecraft-server.js';

function victim(id, name, dimId) {
   const p = makePlayer({ id, name, location: {x:10.7,y:64.9,z:-3.2} });
   if (dimId) p.dimension = { ...p.dimension, id: dimId };
   p.dimension.spawnedItems = [];
   return p;
}
test('listed player death: message with floored pos + head item with killer/location/dimension lore', () => {
   const killer = makePlayer({ id: 'dk1', name: 'Slayer' });
   const p = victim('dd1', 'Bank5273');
   dropHead(p, { damagingEntity: killer });
   assert.ok(p.messages.some((m) => String(m).includes('Bank5273') && String(m).includes('10') && String(m).includes('Overworld')));
   assert.equal(p.dimension.spawnedItems.length, 1);
   const { item, location } = p.dimension.spawnedItems[0];
   assert.equal(item.typeId, 'bluefirefroggy:player_head_1');
   assert.deepEqual(location, {x:10,y:64,z:-4});
   const lore = item.getLore().join(' ');
   assert.ok(lore.includes('Slayer'));
   assert.ok(lore.includes('10 64 -4'));
   assert.ok(lore.includes('Overworld'));
});
test('unlisted player still gets the death message but no head drops', () => {
   const p = victim('dd2', 'RandomGuy');
   dropHead(p, { cause: EntityDamageCause.fall });
   assert.ok(p.messages.some((m) => String(m).includes('RandomGuy')));
   assert.equal(p.dimension.spawnedItems.length, 0);
});
test('void death in the End spawns the head at y=64; void in overworld clamps above min height', () => {
   const endP = victim('dd3', 'Bank5273', 'minecraft:the_end');
   dropHead(endP, { cause: EntityDamageCause.void });
   assert.equal(endP.dimension.spawnedItems[0].location.y, 64);
   assert.ok(endP.dimension.spawnedItems[0].item.getLore().join(' ').includes('The Void'));
   const owP = victim('dd4', 'Bank5273');
   owP.location = {x:0,y:-100,z:0};
   dropHead(owP, { cause: EntityDamageCause.void });
   assert.equal(owP.dimension.spawnedItems[0].location.y, -63);
});
test('invalid player is ignored', () => {
   const p = victim('dd5', 'Bank5273');
   p.isValid = false;
   dropHead(p, null);
   assert.equal(p.dimension.spawnedItems.length, 0);
});
