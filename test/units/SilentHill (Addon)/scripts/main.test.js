import test from 'node:test';
import assert from 'node:assert/strict';
import { __test } from '../../mock/minecraft-server.js';
import * as uiMock from '../../mock/minecraft-server-ui.js';
function setup(t) { t.mock.method(console, 'warn', () => {}); t.mock.method(console, 'error', () => {}); __test.resetWorldState(); uiMock.__test.reset(); }
function fireStartup() {
  const comps = {};
  __test.emitStartup({
    itemComponentRegistry: { registerCustomComponent(id, comp) { comps[id] = comp; } },
    blockComponentRegistry: { registerCustomComponent(id, comp) { comps[id] = comp; } },
    customCommandRegistry: { registerCommand() {} },
  });
  return comps;
}

import '../../../../behavior_packs/SilentHill (Addon)/scripts/main.js';
test('main registers both item trigger and durability components', () => {
  setup({ mock: { method: () => {} } });
  const comps = fireStartup();
  assert.ok('jsart_arare:trigger' in comps);
  assert.ok('item:has_durability' in comps);
});
