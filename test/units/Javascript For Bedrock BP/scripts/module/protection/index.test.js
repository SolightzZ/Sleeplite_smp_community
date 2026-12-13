import test from 'node:test';
import assert from 'node:assert/strict';
import { zoneDatabase } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/database.js';
import {
   onBlockEdit,
   onChat,
   onEntityHurt,
   onEntityInteract,
   onExplosion,
   onItemUse,
   onPlayerLeave,
} from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/events.js';
import { renderBorderParticles } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/borders.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/index.js';

test('index re-exports the protection database, handlers and border renderer', () => {
   assert.equal(index.zoneDatabase, zoneDatabase);
   assert.equal(index.onChat, onChat);
   assert.equal(index.onEntityHurt, onEntityHurt);
   assert.equal(index.onExplosion, onExplosion);
   assert.equal(index.onItemUse, onItemUse);
   assert.equal(index.onBlockEdit, onBlockEdit);
   assert.equal(index.onEntityInteract, onEntityInteract);
   assert.equal(index.onPlayerLeave, onPlayerLeave);
   assert.equal(index.renderBorderParticles, renderBorderParticles);
});
