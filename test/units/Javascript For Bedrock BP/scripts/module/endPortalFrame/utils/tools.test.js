// Behavioral test for module/endPortalFrame/utils/tools.js. Run with: node test/unit.js tools.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { count, fix } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/endPortalFrame/utils/tools.js';
import { Registry } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { makePlayer, makeBlock } from '../../../../../mock/minecraft-server.js';

test('fix title-cases the id after the namespace', () => {
   assert.equal(fix('minecraft:enchanted_golden_apple'), 'Enchanted Golden Apple');
   assert.equal(fix('minecraft:mace'), 'Mace');
   assert.equal(fix('plain_id'), 'Plain Id');
   assert.equal(fix('minecraft:netherite_upgrade_smithing_template'), 'Netherite Upgrade Smithing Template');
});
test('count counts only same-dimension players within the zone (10 blocks)', () => {
   const blk = makeBlock({ location: {x:0,y:64,z:0} });
   const near = makePlayer({ id: 'ct1', location: {x:3,y:64,z:4} });           // dist 5
   const far = makePlayer({ id: 'ct2', location: {x:50,y:64,z:0} });            // dist 50
   const edge = makePlayer({ id: 'ct3', location: {x:10,y:64,z:0} });           // dist exactly 10 -> inside
   const otherDim = makePlayer({ id: 'ct4', location: {x:0,y:64,z:0} });
   otherDim.dimension = { id: 'minecraft:nether' };
   for (const p of [near, far, edge, otherDim]) Registry.add(p);
   assert.equal(count(blk), 2);
   const dead = makePlayer({ id: 'ct5', location: {x:0,y:64,z:0} });
   dead.isValid = false;
   Registry.add(dead);
   assert.equal(count(blk), 2, 'invalid players skipped by Registry');
   assert.equal(count(null), 0);
   assert.equal(count({ isValid: false }), 0);
   for (const p of [near, far, edge, otherDim, dead]) Registry.remove(p.id);
});
