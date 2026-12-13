// Behavioral test for module/biometype/data/biomes.js. Run with: node test/unit.js biomes.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { biomeIdList, EXCLUDED_BIOMES, Colors } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/biometype/data/biomes.js';

test('biomeIdList covers dimensions and common biomes with display names', () => {
   assert.ok(biomeIdList['minecraft:overworld']);
   assert.ok(biomeIdList['minecraft:nether']);
   assert.ok(biomeIdList['minecraft:the_end']);
   assert.equal(biomeIdList['minecraft:plains'], 'Plains');
   assert.equal(biomeIdList['minecraft:desert'], 'Desert');
   assert.equal(biomeIdList['minecraft:hell'], 'Nether Wastes');
   assert.equal(Object.keys(biomeIdList).length > 80, true);
   for (const [id, name] of Object.entries(biomeIdList)) {
      assert.ok(id.startsWith('minecraft:'), id);
      assert.equal(typeof name, 'string');
      assert.ok(name.length > 0, id);
   }
});
test('EXCLUDED_BIOMES excludes only the_end; Colors are exact codes', () => {
   assert.ok(EXCLUDED_BIOMES instanceof Set);
   assert.equal(EXCLUDED_BIOMES.has('minecraft:the_end'), true);
   assert.equal(EXCLUDED_BIOMES.has('minecraft:plains'), false);
   assert.equal(Colors.gold, '§6');
   assert.equal(Colors.white, '§f');
});
