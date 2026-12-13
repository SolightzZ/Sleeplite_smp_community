// Behavioral test for module/biometype/core/events.js. Run with: node test/unit.js events.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { handlePlayerDimensionChange } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/biometype/core/events.js';
import { makePlayer, __test } from '../../../../../mock/minecraft-server.js';

async function flush(n = 30) { for (let i = 0; i < n; i++) await Promise.resolve(); }
function biomePlayer(id, biomeId, dimId) {
   const p = makePlayer({ id, dimension: undefined });
   p.dimension._biomeId = biomeId;
   if (dimId) p.dimension = { ...p.dimension, id: dimId };
   return p;
}
test('dimension change shows gold dimension title + white biome subtitle after 60 ticks', async () => {
   __test.resetWorldState();
   const p = biomePlayer('bs1', 'minecraft:desert');
   handlePlayerDimensionChange({ player: p });
   __test.advanceTicks(1); await flush();
   assert.equal(p.onScreenDisplay.calls.length, 0, 'nothing before the timeout');
   __test.advanceTicks(59);
   assert.equal(p.onScreenDisplay.calls.length, 0);
   __test.advanceTicks(1);
   const call = p.onScreenDisplay.calls.find((c) => c.fn === 'setTitle');
   assert.ok(call, 'title set');
   assert.ok(call.title.includes('Overworld'));
   assert.ok(call.options.subtitle.includes('Desert'));
   assert.equal(call.options.stayDuration, 150);
});
test('the_end change shows the dimension title without a biome subtitle', async () => {
   __test.resetWorldState();
   const p = makePlayer({ id: 'bs2' });
   p.dimension = { ...p.dimension, id: 'minecraft:the_end', _biomeId: 'minecraft:the_end', getBiome() { return { id: 'minecraft:the_end' }; } };
   handlePlayerDimensionChange({ player: p });
   __test.advanceTicks(1); await flush();
   __test.advanceTicks(60);
   const call = p.onScreenDisplay.calls.find((c) => c.fn === 'setTitle');
   assert.ok(call);
   assert.ok(call.title.includes('The End'));
   assert.equal(call.options.subtitle, undefined);
});
test('non-player/invalid events are ignored', () => {
   __test.resetWorldState();
   assert.doesNotThrow(() => handlePlayerDimensionChange({ player: null }));
   assert.doesNotThrow(() => handlePlayerDimensionChange({ player: { isValid: false, typeId: 'minecraft:player' } }));
   const zombie = makePlayer({ id: 'bs3' });
   zombie.typeId = 'minecraft:zombie';
   handlePlayerDimensionChange({ player: zombie });
   __test.advanceTicks(60);
   assert.equal(zombie.onScreenDisplay.calls.length, 0);
});
