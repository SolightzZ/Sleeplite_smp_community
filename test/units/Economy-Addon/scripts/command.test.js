import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../mock/minecraft-server.js';
import * as uiMock from '../../mock/minecraft-server-ui.js';
async function flush(n = 40) { for (let i = 0; i < n; i++) await Promise.resolve(); }
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.resetWorldState(); __test.advanceTicks(1); uiMock.__test.reset(); }

import { onAdminCommand, onCommand } from '../../../../behavior_packs/Economy-Addon/scripts/command.js';
function capture(registerFn, name) {
  const cmds = [];
  registerFn({ customCommandRegistry: { registerCommand(def, handler) { cmds.push({ def, handler }); } } });
  const found = cmds.find((c) => c.def.name === name);
  assert.ok(found, name);
  return found;
}
test('addon:shop / addon:shopadmin register; player succeeds and menu opens next tick, non-player fails', async () => {
  setup({ mock: { method: () => {} } });
  const shop = capture(onCommand, 'addon:shop');
  const admin = capture(onAdminCommand, 'addon:shopadmin');
  const p = makePlayer({ id: 'c1', name: 'CmdP' });
  assert.equal(shop.handler({ sourceEntity: p }).status, 0);
  __test.advanceTicks(2); await flush();
  assert.ok(uiMock.__test.shown.length >= 1);
  uiMock.__test.reset();
  const a = makePlayer({ id: 'c2', name: 'CmdA', tags: ['admin'] });
  assert.equal(admin.handler({ sourceEntity: a }).status, 0);
  __test.advanceTicks(2); await flush();
  assert.ok(uiMock.__test.shown.length >= 1);
  assert.notEqual(shop.handler({ sourceEntity: null }).status, 0);
  assert.notEqual(admin.handler({ sourceEntity: undefined }).status, 0);
});
