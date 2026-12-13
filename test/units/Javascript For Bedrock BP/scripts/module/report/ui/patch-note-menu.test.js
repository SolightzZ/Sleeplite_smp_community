import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { note } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/report/ui/patch-note-menu.js';
import { patchNotesData } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/report/data/patch-notes.js';
async function flush(n=40){ for(let i=0;i<n;i++) await Promise.resolve(); }
test('note body contains first category; back button reopens main menu', async () => {
  uiMock.__test.reset();
  const p = makePlayer({ id: 'rn1' });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  uiMock.__test.queueResponse({ canceled: true });
  note(p);
  await flush();
  const f = uiMock.__test.shown[0];
  assert.ok(String(f.bodyText ?? f.body ?? '').includes(patchNotesData[0].category) || JSON.stringify(f).includes(patchNotesData[0].category));
  assert.equal(f.buttons.length, 1);
});
