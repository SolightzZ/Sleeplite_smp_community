// Unit test for the shared player helpers of the main pack.
// Run with: node test/unit.js player.test

import test from 'node:test';
import assert from 'node:assert/strict';

import { pcheck, pisPlayer, getHeldItem, isAdmin } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/player.js';
import { EntityComponentTypes, EquipmentSlot } from '../../../mock/minecraft-server.js';

test('pcheck accepts a valid entity and rejects the rest', () => {
   assert.equal(pcheck({ isValid: true }), true);
   assert.equal(pcheck({ isValid: false }), false);
   assert.equal(pcheck(undefined), false);
   assert.equal(pcheck(null), false);
});

test('pisPlayer needs the player type and a valid entity', () => {
   assert.equal(pisPlayer({ typeId: 'minecraft:player', isValid: true }), true);
   assert.equal(pisPlayer({ typeId: 'minecraft:zombie', isValid: true }), false);
   assert.equal(pisPlayer({ typeId: 'minecraft:player', isValid: false }), false);
});

test('getHeldItem reads the main hand slot', () => {
   const held = { typeId: 'minecraft:diamond_sword', amount: 1 };
   let slot = null;
   const player = {
      isValid: true,
      getComponent(typeId) {
         if (typeId !== EntityComponentTypes.Equippable) return undefined;
         return {
            getEquipment(requestedSlot) {
               slot = requestedSlot;
               return held;
            },
         };
      },
   };

   assert.equal(getHeldItem(player), held);
   assert.equal(slot, EquipmentSlot.Mainhand);
});

test('getHeldItem returns undefined without a player or equipment', () => {
   assert.equal(getHeldItem({ isValid: false }), undefined);
   assert.equal(getHeldItem({ isValid: true, getComponent: () => undefined }), undefined);
});

test('isAdmin accepts the admin or owner tag', () => {
   assert.equal(isAdmin({ hasTag: (t) => t === 'admin' }), true);
   assert.equal(isAdmin({ hasTag: (t) => t === 'owner' }), true);
   assert.equal(isAdmin({ hasTag: () => false }), false);
   assert.equal(isAdmin(null), false);
   assert.equal(isAdmin({}), false);
});
