// Behavioral test for module/emotes/data/emotes.js + core/state.js. Run with: node test/unit.js emotes

import test from 'node:test';
import assert from 'node:assert/strict';
import { setting } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/emotes/core/state.js';
import { emoteList } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/emotes/data/emotes.js';

test('setting holds the exact stop command/sounds/icons', () => {
   assert.equal(setting.stopCmd, 'creaking.sway');
   assert.equal(setting.soundOpen, 'note.hat');
   assert.equal(setting.soundClick, 'random.pop');
   assert.ok(setting.iconDefault.startsWith('textures/'));
});
test('emoteList: 6 groups with items + final STOP button using stopCmd', () => {
   const groups = emoteList.filter((e) => e.type === 'GROUP');
   const btns = emoteList.filter((e) => e.type === 'BUTTON');
   assert.equal(groups.length, 6);
   assert.equal(btns.length, 1);
   assert.equal(btns[0].name, '[STOP]');
   assert.equal(btns[0].cmd, setting.stopCmd);
   let total = 0;
   for (const g of groups) {
      assert.ok(g.name && g.title && g.icon, g.name);
      assert.ok(Array.isArray(g.items) && g.items.length > 0, g.name);
      total += g.items.length;
      for (const it of g.items) {
         assert.ok(it.name && it.anim && it.icon, JSON.stringify(it));
      }
   }
   assert.ok(total > 50, 'total items ' + total);
   const anims = groups.flatMap((g) => g.items.map((i) => i.anim));
   assert.equal(new Set(anims).size, anims.length, 'anim names unique');
});
