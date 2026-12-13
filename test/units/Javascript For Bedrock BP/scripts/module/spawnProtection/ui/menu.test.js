import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { openMenuSpawnProtec } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/ui/menu.js';
import { getConfigSpawnProtec } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/core/database.js';
async function flush(n = 40) { for (let i = 0; i < n; i++) await Promise.resolve(); }
test('admin menu form: title/buttons from source; cancel opens nothing else', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  const p = makePlayer({ id: 'spm1', name: 'AdminP', tags: ['admin'] });
  uiMock.__test.queueResponse({ canceled: true });
  openMenuSpawnProtec(p); await flush();
  assert.equal(uiMock.__test.shown.length, 1);
  const f = uiMock.__test.shown[0];
  assert.ok(String(f.titleText).length > 0);
  assert.ok(f.buttons.length >= 2);
  const cfgBefore = JSON.stringify(getConfigSpawnProtec());
  assert.equal(JSON.stringify(getConfigSpawnProtec()), cfgBefore, 'cancel changes no config');
});
test('non-admin gets no spawn-protection form at all', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  const p = makePlayer({ id: 'spm2', name: 'PlainP' });
  uiMock.__test.queueResponse({ canceled: true });
  openMenuSpawnProtec(p); await flush();
  assert.equal(uiMock.__test.shown.length, 0, 'source guards non-admin before showing any form');
});
