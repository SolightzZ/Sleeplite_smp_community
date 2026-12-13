import test from 'node:test';
import assert from 'node:assert/strict';
import { makeContainer, makeDimension, makeItem, makePlayer } from '../../../../../mock/minecraft-server.js';
import { spawnGravestone } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/graveStones/core/spawner.js';

function setupPlayer(items = []) {
   const dimension = makeDimension('minecraft:overworld');
   const container = makeContainer(27);
   const grave = {
      nameTag: '',
      getComponent: () => ({ container }),
   };
   dimension.getEntities = () => items;
   dimension.spawnEntity = (typeId, location) => {
      dimension.spawnedEntities.push({ typeId, location });
      return grave;
   };
   const player = makePlayer({
      id: 'gs1',
      name: 'Steve',
      location: { x: 10.4, y: 64.9, z: -3.2 },
      dimension,
   });
   return { dimension, container, grave, player };
}

test('a dead player with nearby drops gets a gravestone that holds them', () => {
   const removed = [];
   const diamond = makeItem('minecraft:diamond', { amount: 3 });
   const drop = {
      isValid: true,
      getComponent: () => ({ itemStack: diamond }),
      remove() { removed.push(diamond); },
   };
   const { dimension, container, grave, player } = setupPlayer([drop]);

   spawnGravestone(player);

   assert.equal(dimension.spawnedEntities.length, 1);
   assert.equal(dimension.spawnedEntities[0].typeId, 'addon:gravestone_storage');
   assert.deepEqual(dimension.spawnedEntities[0].location, { x: 9.5, y: 65, z: -4.5 });
   assert.ok(grave.nameTag.includes('Steve'));
   assert.equal(container.getItem(0).typeId, 'minecraft:diamond');
   assert.deepEqual(removed, [diamond]);
});

test('no nearby drop means no gravestone', () => {
   const { dimension, player } = setupPlayer([]);
   spawnGravestone(player);
   assert.equal(dimension.spawnedEntities.length, 0);
});

test('a non-player or invalid dead entity is ignored', () => {
   const { dimension, player } = setupPlayer([{ isValid: true }]);
   player.isValid = false;
   spawnGravestone(player);
   assert.equal(dimension.spawnedEntities.length, 0);

   spawnGravestone({ typeId: 'minecraft:zombie', isValid: true });
   assert.equal(dimension.spawnedEntities.length, 0);
});

test('an invalid drop is skipped and a grave without inventory is safe', () => {
   const { dimension, player, grave } = setupPlayer([{ isValid: false }]);
   spawnGravestone(player);
   assert.equal(dimension.spawnedEntities.length, 1);

   grave.getComponent = () => undefined;
   const diamond = makeItem('minecraft:diamond');
   const goodDrop = { isValid: true, getComponent: () => ({ itemStack: diamond }), remove() {} };
   dimension.getEntities = () => [goodDrop];
   assert.doesNotThrow(() => spawnGravestone(player));
});
