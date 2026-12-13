import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { showMenu } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/fullBright/ui/menu.js';
import { hasBright } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/fullBright/core/state.js';
async function flush(n=20) { for (let i=0;i<n;i++) await Promise.resolve(); }
test('menu shows Turn On when off; pressing it turns bright on with action bar', async () => {
  uiMock.__test.reset();
  const p = makePlayer({ id: 'fbu1', name: 'Steve' });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  showMenu(p);
  await flush();
  const f = uiMock.__test.shown[0];
  assert.equal(f.buttons[0].text, 'Turn On');
  assert.equal(hasBright(p), true);
  assert.ok(p.onScreenDisplay.calls.some((c) => String(c.text).includes('Bright ON')));
});
test('menu shows Turn Off when on; pressing turns off; cancel does nothing', async () => {
  uiMock.__test.reset();
  const p = makePlayer({ id: 'fbu2', name: 'Alex' });
  p.addTag('bright');
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  showMenu(p);
  await flush();
  assert.equal(uiMock.__test.shown[0].buttons[0].text, 'Turn Off');
  assert.equal(hasBright(p), false);
  uiMock.__test.queueResponse({ canceled: true });
  showMenu(p);
  await flush();
  assert.equal(hasBright(p), false);
  showMenu(null);
});
