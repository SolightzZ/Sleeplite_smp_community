import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBlock, makePlayer } from '../../../../mock/minecraft-server.js';
import { MAX_DISTANCE } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/spongeAbsorption/config.js';
import { getTargetWaterBlock } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/spongeAbsorption/target.js';

test('returns the aimed water block', () => {
   const water = makeBlock({ typeId: 'minecraft:water' });
   const player = makePlayer({ id: 'tg1', blockFromView: { block: water } });

   assert.equal(getTargetWaterBlock(player), water);
});

test('asks the API for liquids and passable blocks within reach', () => {
   let options;
   const water = makeBlock({ typeId: 'minecraft:water' });
   const player = makePlayer({ id: 'tg2' });
   player.getBlockFromViewDirection = (opts) => {
      options = opts;
      return { block: water };
   };

   getTargetWaterBlock(player);

   assert.equal(options.maxDistance, MAX_DISTANCE);
   assert.equal(options.includeLiquidBlocks, true);
   assert.equal(options.includePassableBlocks, true);
});

test('returns undefined for no hit, invalid block or a block that is not water', () => {
   const none = makePlayer({ id: 'tg3' });
   none.getBlockFromViewDirection = () => undefined;
   assert.equal(getTargetWaterBlock(none), undefined);

   const invalid = makePlayer({ id: 'tg4', blockFromView: { block: makeBlock({ typeId: 'minecraft:water', isValid: false }) } });
   assert.equal(getTargetWaterBlock(invalid), undefined);

   const stone = makePlayer({ id: 'tg5', blockFromView: { block: makeBlock({ typeId: 'minecraft:stone' }) } });
   assert.equal(getTargetWaterBlock(stone), undefined);
});
