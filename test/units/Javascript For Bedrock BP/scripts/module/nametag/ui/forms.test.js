// Behavioral test for module/nametag/ui/forms.js. Run with: node test/unit.js forms.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { showMainMenu } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/nametag/ui/forms.js';
import { Registry } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { makePlayer } from '../../../../../../../test/units/mock/minecraft-server.js';
import * as uiMock from '../../../../../../../test/units/mock/minecraft-server-ui.js';

async function flush(n = 80) { for (let i = 0; i < n; i++) await Promise.resolve(); }
function setup() { uiMock.__test.reset(); }
test('main menu lists online players from Registry; invalid admin ignored', async (_t) => {
   setup();
   const admin = makePlayer({ id: 'nf-a', name: 'Admin1', tags: ['admin'] });
   const target = makePlayer({ id: 'nf-t', name: 'Target1', tags: ['rank:VIP', 'active:VIP'] });
   Registry.add(admin); Registry.add(target);
   uiMock.__test.queueResponse({ canceled: false, selection: 1 }); // target
   uiMock.__test.queueResponse({ canceled: true });                 // actions form closed
   showMainMenu(admin);
   await flush();
   assert.ok(uiMock.__test.shown[0].titleText.includes('Manager Ranks'));
   assert.ok(uiMock.__test.shown[0].buttons.some((b) => b.text === 'Admin1'));
   assert.ok(uiMock.__test.shown[0].buttons.some((b) => b.text === 'Target1'));
   assert.equal(uiMock.__test.shown.length, 2, 'actions form opened for target');
   assert.ok(uiMock.__test.shown[1].titleText.includes('Target1'));
   assert.ok(uiMock.__test.shown[1].bodyText.includes('VIP'));
   assert.doesNotThrow(() => showMainMenu(null));
   Registry.remove(admin.id); Registry.remove(target.id);
});
test('add-rank flow (predefined) grants + activates rank and refreshes target nametag', async (_t) => {
   setup();
   const admin = makePlayer({ id: 'nf-a2', name: 'Admin1', tags: ['admin'] });
   const target = makePlayer({ id: 'nf-t2', name: 'Target2' });
   Registry.add(admin); Registry.add(target);
   uiMock.__test.queueResponse({ canceled: false, selection: 1 }); // main -> target
   uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // actions -> add
   uiMock.__test.queueResponse({ canceled: false, formValues: [1, '', 0] }); // predefined #1 (JUNIOR icon)
   showMainMenu(admin);
   await flush();
   assert.equal(target.getTags().filter((x) => x.startsWith('rank:')).length, 1);
   assert.ok(target.nameTag !== 'Target2', 'nametag refreshed: ' + target.nameTag);
   assert.ok(admin.messages.some((m) => String(m).includes('RANK')));
   Registry.remove(admin.id); Registry.remove(target.id);
});
test('add-rank flow (custom text) uses typed rank; empty input adds nothing', async (_t) => {
   setup();
   const admin = makePlayer({ id: 'nf-a3', name: 'Admin1', tags: ['admin'] });
   const target = makePlayer({ id: 'nf-t3', name: 'Target3' });
   Registry.add(admin); Registry.add(target);
   uiMock.__test.queueResponse({ canceled: false, selection: 1 });
   uiMock.__test.queueResponse({ canceled: false, selection: 0 });
   uiMock.__test.queueResponse({ canceled: false, formValues: [0, 'MYCUSTOM', 0] });
   showMainMenu(admin);
   await flush();
   assert.ok(target.hasTag('rank:MYCUSTOM'));
   assert.equal(target.nameTag, 'MYCUSTOM Target3');
   // empty: nothing chosen
   const t2 = makePlayer({ id: 'nf-t4', name: 'Target4' });
   Registry.add(t2);
   uiMock.__test.queueResponse({ canceled: false, selection: 2 });
   uiMock.__test.queueResponse({ canceled: false, selection: 0 });
   uiMock.__test.queueResponse({ canceled: true }); // empty choice: cancel adds nothing
   showMainMenu(admin);
   await flush();
   assert.equal(t2.getTags().filter((x) => x.startsWith('rank:')).length, 0);
   Registry.remove(admin.id); Registry.remove(target.id); Registry.remove(t2.id);
});
test('remove flow: confirm deletes rank; cancel keeps it; edit flow renames rank', async (_t) => {
   setup();
   const admin = makePlayer({ id: 'nf-a4', name: 'Admin1', tags: ['admin'] });
   const target = makePlayer({ id: 'nf-t5', name: 'Target5', tags: ['rank:VIP', 'active:VIP'] });
   Registry.add(admin); Registry.add(target);
   // remove -> toggle on -> confirm cancel (selection 1)
   uiMock.__test.queueResponse({ canceled: false, selection: 1 });
   uiMock.__test.queueResponse({ canceled: false, selection: 2 });
   uiMock.__test.queueResponse({ canceled: false, formValues: [true] });
   uiMock.__test.queueResponse({ canceled: false, selection: 1 });
   showMainMenu(admin);
   await flush();
   assert.ok(target.hasTag('rank:VIP'), 'cancel keeps rank');
   // remove -> confirm (selection 0)
   uiMock.__test.queueResponse({ canceled: false, selection: 1 });
   uiMock.__test.queueResponse({ canceled: false, selection: 2 });
   uiMock.__test.queueResponse({ canceled: false, formValues: [true] });
   uiMock.__test.queueResponse({ canceled: false, selection: 0 });
   showMainMenu(admin);
   await flush();
   assert.equal(target.hasTag('rank:VIP'), false, 'confirmed delete removes rank');
   // edit flow on fresh rank
   const t2 = makePlayer({ id: 'nf-t6', name: 'Target6', tags: ['rank:OLD', 'active:OLD'] });
   Registry.add(t2);
   uiMock.__test.queueResponse({ canceled: false, selection: 2 });
   uiMock.__test.queueResponse({ canceled: false, selection: 1 });
   uiMock.__test.queueResponse({ canceled: false, formValues: [0] });
   uiMock.__test.queueResponse({ canceled: false, formValues: ['NEWNAME'] });
   showMainMenu(admin);
   await flush();
   assert.ok(t2.hasTag('rank:NEWNAME'));
   assert.equal(t2.hasTag('rank:OLD'), false);
   assert.equal(t2.nameTag, 'NEWNAME Target6');
   Registry.remove(admin.id); Registry.remove(target.id); Registry.remove(t2.id);
});
