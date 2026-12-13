// Behavioral test for module/biometype/core/biome.js. Run with: node test/unit.js biome.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { getBiomeIdAtLocation, getBiomeName, getDimensionName } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/biometype/core/biome.js';
import { biomeIdList, EXCLUDED_BIOMES } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/biometype/data/biomes.js';
import { makePlayer } from '../../../../../mock/minecraft-server.js';

test('getBiomeIdAtLocation reads the dimension biome; invalid player -> null', () => {
   const p = makePlayer({ id: 'bf1' });
   p.dimension._biomeId = 'minecraft:desert';
   assert.equal(getBiomeIdAtLocation(p), 'minecraft:desert');
   assert.equal(getBiomeIdAtLocation(null), null);
   assert.equal(getBiomeIdAtLocation({ isValid: false, dimension: p.dimension, location: p.location }), null);
});
test('getBiomeIdAtLocation returns null when getBiome throws', () => {
   const p = makePlayer({ id: 'bf2' });
   p.dimension.getBiome = () => { throw new Error('boom'); };
   assert.equal(getBiomeIdAtLocation(p), null);
});
test('getBiomeName: known, unknown-formatted, excluded, empty', () => {
   assert.equal(getBiomeName('minecraft:plains', biomeIdList, EXCLUDED_BIOMES), 'Plains');
   assert.equal(getBiomeName('minecraft:custom_biome_x', biomeIdList, EXCLUDED_BIOMES), 'Custom Biome X');
   assert.equal(getBiomeName('minecraft:the_end', biomeIdList, EXCLUDED_BIOMES), null);
   assert.equal(getBiomeName('', biomeIdList, EXCLUDED_BIOMES), null);
   assert.equal(getBiomeName(null, biomeIdList, EXCLUDED_BIOMES), null);
   assert.equal(getBiomeName(undefined, biomeIdList, EXCLUDED_BIOMES), null);
});
test('getDimensionName uses the table or formats the id', () => {
   assert.equal(getDimensionName('minecraft:overworld', biomeIdList), '§aOverworld');
   assert.equal(getDimensionName('minecraft:the_end', biomeIdList), '§dThe End');
   assert.equal(getDimensionName('minecraft:some_place', biomeIdList), 'Some Place');
   assert.equal(getDimensionName('', biomeIdList), 'Unknown');
   assert.equal(getDimensionName(null, biomeIdList), 'Unknown');
});
