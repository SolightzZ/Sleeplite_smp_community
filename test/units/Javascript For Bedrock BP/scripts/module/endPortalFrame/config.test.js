// Behavioral test for module/endPortalFrame/config.js. Run with: node test/unit.js config.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { memoryMax, door, key, boss, zone, team, shop } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/endPortalFrame/config.js';

test('config constants are exact; shop gifts have id+hp+icon and unique ids', () => {
   assert.equal(memoryMax, 500);
   assert.equal(door, 'minecraft:end_portal_frame');
   assert.equal(key, 'minecraft:ender_eye');
   assert.equal(boss, 'admin');
   assert.equal(zone, 10);
   assert.equal(team, 1);
   assert.ok(shop.length >= 10);
   assert.equal(new Set(shop.map((s) => s.id)).size, shop.length);
   assert.equal(shop[0].id, 'minecraft:sniffer_egg');
   for (const s of shop) {
      assert.ok(s.id.startsWith('minecraft:'));
      assert.ok(Number.isFinite(s.hp) && s.hp > 0);
      assert.ok(s.icon.startsWith('textures/'));
   }
});
