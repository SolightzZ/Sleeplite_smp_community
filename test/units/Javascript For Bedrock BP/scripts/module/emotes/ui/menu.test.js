// Behavioral test for module/emotes/ui/menu.js. Run with: node test/unit.js menu.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { showMenuEmote } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/emotes/ui/menu.js';
import { emoteList } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/emotes/data/emotes.js';
import { makePlayer, __test } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';

async function flush(n = 30) { for (let i = 0; i < n; i++) await Promise.resolve(); }
test('main menu lists all groups + STOP, plays open sound; group -> submenu -> playanimation command', async (_t) => {
   __test.resetWorldState(); uiMock.__test.reset();
   const p = makePlayer({ id: 'em1', name: 'Steve' });
   uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // first group
   uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // first item (Wave)
   showMenuEmote({ source: p });
   await flush();
   const main = uiMock.__test.shown[0];
   assert.equal(main.buttons.length, emoteList.length);
   assert.equal(main.buttons[0].text, emoteList[0].name);
   assert.ok(p.dimension.sounds.some((s) => s.sound === 'note.hat'));
   __test.advanceTicks(1);
   await flush();
   assert.equal(uiMock.__test.shown.length, 2, 'submenu opened');
   const first = emoteList[0].items[0];
   assert.equal(uiMock.__test.shown[1].buttons[0].text, first.name);
   __test.advanceTicks(1);
   await flush();
   __test.advanceTicks(1); // runs the system.run inside playEmote (cache.runCommand)
   await flush();
   assert.ok(p.dimension.commands.some((c) => String(c).includes('playanimation') && String(c).includes(first.anim)), JSON.stringify(p.dimension.commands));
   assert.ok(p.onScreenDisplay.calls.some((c) => c.fn === 'setActionBar'));
});
test('STOP button plays the stop animation and shows STOPPED', async (_t) => {
   __test.resetWorldState(); uiMock.__test.reset();
   const p = makePlayer({ id: 'em2', name: 'Alex' });
   const stopIdx = emoteList.findIndex((e) => e.type === 'BUTTON');
   uiMock.__test.queueResponse({ canceled: false, selection: stopIdx });
   showMenuEmote({ source: p });
   await flush();
   __test.advanceTicks(1);
   await flush();
   __test.advanceTicks(1); // runs the system.run inside stopEmote
   await flush();
   assert.ok(p.dimension.commands.some((c) => String(c).includes('animation.creaking.sway')), JSON.stringify(p.dimension.commands));
   assert.ok(p.onScreenDisplay.calls.some((c) => String(c.text ?? '').includes('STOPPED')));
});
test('canceled menu and missing source are no-ops', async (_t) => {
   __test.resetWorldState(); uiMock.__test.reset();
   const p = makePlayer({ id: 'em3' });
   uiMock.__test.queueResponse({ canceled: true });
   showMenuEmote({ source: p });
   await flush();
   assert.equal(p.dimension.commands.length, 0);
   assert.doesNotThrow(() => showMenuEmote({}));
   assert.doesNotThrow(() => showMenuEmote({ source: null }));
});
